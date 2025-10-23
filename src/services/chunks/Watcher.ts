import { ethers } from "ethers";
import { telegramHelper } from "../../lib";
import {
  IHyperliquidAssetCtx,
  IHyperliquidFill,
  IHyperliquidMetaUniverse,
  IHyperliquidPerpAccountPosition,
  IHyperliquidPerpAccountSummary,
  IHyperliquidSpotStateBalance,
} from "../../types";
import { copyTradingService } from "./CopyTradingService";
import { telegramSubscriptionService } from "./TelegramSubscriptionService";

interface UserAccountSummary {
  perpSummary: IHyperliquidPerpAccountSummary | null;
  spotSummary: {
    balances: IHyperliquidSpotStateBalance[];
    totalValue: number;
  } | null;
  lastUpdateTime: number;
}

class Watcher {
  private assetCtxsByCoin: Map<string, { markPx: string; midPx: string }>;
  private userToPositions: Map<string, IHyperliquidPerpAccountPosition[]>;
  private userAccountSummaries: Map<string, UserAccountSummary>;
  private warnedPositions: Set<string>;
  private lastUpdateTime: number;
  private static readonly LIQUIDATION_RISK_THRESHOLD_PERCENT = 90;

  public async init() {
    this.assetCtxsByCoin = new Map<string, { markPx: string; midPx: string }>();
    this.userToPositions = new Map<string, IHyperliquidPerpAccountPosition[]>();
    this.userAccountSummaries = new Map<string, UserAccountSummary>();
    this.warnedPositions = new Set<string>();
    this.lastUpdateTime = 0;
    await copyTradingService.init();
  }

  public async updateAssetCtxs(
    assetCtxs: IHyperliquidAssetCtx[],
    metaUniverse: IHyperliquidMetaUniverse[],
    serverTime: number
  ) {
    if (serverTime <= this.lastUpdateTime) return;

    this.lastUpdateTime = serverTime;
    for (let i = 0; i < assetCtxs.length; i++) {
      const assetCtx = assetCtxs[i];
      const meta = metaUniverse[i];

      this.assetCtxsByCoin.set(meta.name, {
        markPx: assetCtx.markPx,
        midPx: assetCtx.midPx,
      });
    }

    await this.checkAllPositionsForLiquidation();
  }

  public getPositions(user: string): IHyperliquidPerpAccountPosition[] {
    return this.userToPositions.get(user) || [];
  }

  public getAccountSummary(user: string): UserAccountSummary | null {
    return this.userAccountSummaries.get(ethers.getAddress(user)) || null;
  }

  public async updateUserAccountSummary(
    user: string,
    perpSummary: IHyperliquidPerpAccountSummary | null,
    spotBalances: IHyperliquidSpotStateBalance[] | null
  ) {
    const currentTime = Date.now();

    // Calculate spot total value if balances are provided
    let spotTotalValue = 0;
    if (spotBalances) {
      spotTotalValue = spotBalances.reduce((total, balance) => {
        const balanceValue = parseFloat(balance.total);
        return total + balanceValue;
      }, 0);
    }

    this.userAccountSummaries.set(user, {
      perpSummary,
      spotSummary: spotBalances
        ? {
            balances: spotBalances,
            totalValue: spotTotalValue,
          }
        : null,
      lastUpdateTime: currentTime,
    });
  }

  public async refreshUserData(user: string): Promise<void> {
    // No need to fetch from API - data is already in memory
    // This method exists for consistency but doesn't need to do anything
    // The data will be refreshed when the next WebSocket update comes in
    console.log(`Refresh requested for user: ${user} (data already in memory)`);
  }

  public async updateUserPositions(
    user: string,
    positions: IHyperliquidPerpAccountPosition[]
  ) {
    // Update current positions without processing changes
    // Position changes will be handled by fills channel instead
    this.userToPositions.set(user, positions);

    // Check for liquidation risks
    await this.checkUserPositionsForLiquidation(user);
  }

  public async processUserFills(
    user: string,
    fills: IHyperliquidFill[]
  ): Promise<void> {
    if (!fills || fills.length === 0) return;

    // Group fills by coin to process them together
    const fillsByCoin = new Map<string, IHyperliquidFill[]>();

    for (const fill of fills) {
      if (!fillsByCoin.has(fill.coin)) {
        fillsByCoin.set(fill.coin, []);
      }
      fillsByCoin.get(fill.coin)!.push(fill);
    }

    // Process each coin's fills
    for (const [coin, coinFills] of fillsByCoin) {
      await this.processCoinFills(user, coin, coinFills);
    }
  }

  private async processCoinFills(
    user: string,
    coin: string,
    fills: IHyperliquidFill[]
  ): Promise<void> {
    // Process each fill individually
    for (const fill of fills) {
      const size = parseFloat(fill.sz);
      const price = parseFloat(fill.px);
      const closedPnl = parseFloat(fill.closedPnl);

      // Get current position for copy trading
      const positions = this.userToPositions.get(user) || [];
      const position = positions.find((p) => p.position.coin === coin);

      console.log(`Processing fill for ${user} - ${coin}:`);
      console.log(`  Action: ${fill.dir}`);
      console.log(`  Side: ${fill.side}`);
      console.log(`  Size: ${size}`);
      console.log(`  Price: ${price}`);
      console.log(`  Closed PnL: ${closedPnl}`);

      // Create position data from this fill
      const positionData = {
        coin: coin,
        size: size.toString(),
        entryPrice: price.toString(),
      };

      switch (fill.dir) {
        case "Open Long":
          await this.onPositionOpen(user, positionData);
          if (position)
            await copyTradingService.handleLeaderPositionChange(
              user,
              position,
              fill
            );
          break;
        case "Open Short":
          positionData.size = (parseFloat(positionData.size) * -1).toString();
          await this.onPositionOpen(user, positionData);
          if (position)
            await copyTradingService.handleLeaderPositionChange(
              user,
              position,
              fill
            );
          break;

        case "Close Long":
          await this.onPositionClose(user, positionData, closedPnl);
          break;
        case "Close Short":
          positionData.size = (parseFloat(positionData.size) * -1).toString();
          await this.onPositionClose(user, positionData, closedPnl);
          break;

        default:
          console.log(`  Other action detected: ${fill.dir}`);
          await this.onPositionUpdate(user, positionData, {
            sizeChange: size.toString(),
            entryPriceChange: "0",
            closedPnl: closedPnl,
            action: fill.dir,
          });
          break;
      }
    }
  }

  private async onPositionOpen(
    user: string,
    position: {
      coin: string;
      size: string;
      entryPrice: string;
    }
  ): Promise<void> {
    console.log("onPositionOpen", user, position);

    try {
      const subscribedChatIds =
        await telegramSubscriptionService.getSubscriptionsByAddress(user);

      if (subscribedChatIds.length > 0) {
        let successCount = 0;
        for (const chatId of subscribedChatIds) {
          const success = await telegramHelper.sendPositionOpenAlert(
            chatId,
            user,
            position
          );

          if (success) {
            successCount++;
            console.log(
              `Position open alert sent to chat ${chatId} for user ${user}`
            );
          } else {
            console.error(
              `Failed to send position open alert to chat ${chatId} for user ${user}`
            );
          }
        }

        console.log(
          `Sent position open alerts to ${successCount}/${subscribedChatIds.length} subscribers for user ${user}`
        );
      } else {
        console.log(`No Telegram subscribers found for user ${user}`);
      }
    } catch (error) {
      console.error(
        `Error sending position open alerts for user ${user}:`,
        error
      );
    }
  }

  private async onPositionUpdate(
    user: string,
    position: {
      coin: string;
      size: string;
      entryPrice: string;
    },
    changes: {
      sizeChange: string;
      entryPriceChange: string;
      closedPnl?: number;
      action?: string;
    }
  ): Promise<void> {
    console.log("onPositionUpdate", user, position, changes);

    try {
      const subscribedChatIds =
        await telegramSubscriptionService.getSubscriptionsByAddress(user);

      if (subscribedChatIds.length > 0) {
        let successCount = 0;
        for (const chatId of subscribedChatIds) {
          const success = await telegramHelper.sendPositionUpdateAlert(
            chatId,
            user,
            position,
            changes
          );

          if (success) {
            successCount++;
            console.log(
              `Position update alert sent to chat ${chatId} for user ${user}`
            );
          } else {
            console.error(
              `Failed to send position update alert to chat ${chatId} for user ${user}`
            );
          }
        }

        console.log(
          `Sent position update alerts to ${successCount}/${subscribedChatIds.length} subscribers for user ${user}`
        );
      } else {
        console.log(`No Telegram subscribers found for user ${user}`);
      }
    } catch (error) {
      console.error(
        `Error sending position update alerts for user ${user}:`,
        error
      );
    }
  }

  private async onPositionClose(
    user: string,
    position: {
      coin: string;
      size: string;
      entryPrice: string;
    },
    closedPnl?: number
  ): Promise<void> {
    console.log("onPositionClose", user, position);

    try {
      const subscribedChatIds =
        await telegramSubscriptionService.getSubscriptionsByAddress(user);

      if (subscribedChatIds.length > 0) {
        let successCount = 0;
        for (const chatId of subscribedChatIds) {
          const success = await telegramHelper.sendPositionCloseAlert(
            chatId,
            user,
            position,
            closedPnl
          );

          if (success) {
            successCount++;
            console.log(
              `Position close alert sent to chat ${chatId} for user ${user}`
            );
          } else {
            console.error(
              `Failed to send position close alert to chat ${chatId} for user ${user}`
            );
          }
        }

        console.log(
          `Sent position close alerts to ${successCount}/${subscribedChatIds.length} subscribers for user ${user}`
        );
      } else {
        console.log(`No Telegram subscribers found for user ${user}`);
      }
    } catch (error) {
      console.error(
        `Error sending position close alerts for user ${user}:`,
        error
      );
    }
  }

  private async checkAllPositionsForLiquidation() {
    const entries = this.userToPositions.entries();
    for (const [user, positions] of entries) {
      await this.checkPositionsForLiquidation(user, positions);
    }
  }

  private async checkUserPositionsForLiquidation(user: string) {
    const positions = this.userToPositions.get(user) || [];
    await this.checkPositionsForLiquidation(user, positions);
  }

  private async checkPositionsForLiquidation(
    user: string,
    positions: IHyperliquidPerpAccountPosition[]
  ) {
    for (const position of positions) {
      await this.checkPositionForLiquidation(user, position);
    }
  }

  private async checkPositionForLiquidation(
    user: string,
    position: IHyperliquidPerpAccountPosition
  ) {
    const coin = position.position.coin;
    const assetCtx = this.assetCtxsByCoin.get(coin);
    const liquidationPriceStr = position.position.liquidationPx;
    const sizeStr = position.position.szi;
    const entryPriceStr = position.position.entryPx;

    if (!assetCtx || !liquidationPriceStr) return;

    const currentPrice = parseFloat(assetCtx.markPx);
    const liquidationPrice = parseFloat(liquidationPriceStr);
    const positionSize = parseFloat(sizeStr);
    const entryPrice = parseFloat(entryPriceStr);

    if (
      !isFinite(currentPrice) ||
      !isFinite(liquidationPrice) ||
      !isFinite(positionSize) ||
      !isFinite(entryPrice) ||
      positionSize === 0
    ) {
      return;
    }

    const isLong = positionSize > 0;
    const key = `${user}-${coin}`;

    let bufferConsumedPercent = 0;
    let priceBuffer = 0;

    if (isLong) {
      priceBuffer = entryPrice - liquidationPrice;
      if (priceBuffer > 0) {
        const bufferConsumed = entryPrice - currentPrice;
        bufferConsumedPercent = (bufferConsumed / priceBuffer) * 100;
      }
    } else {
      priceBuffer = liquidationPrice - entryPrice;
      if (priceBuffer > 0) {
        const bufferConsumed = currentPrice - entryPrice;
        bufferConsumedPercent = (bufferConsumed / priceBuffer) * 100;
      }
    }

    if (bufferConsumedPercent >= Watcher.LIQUIDATION_RISK_THRESHOLD_PERCENT) {
      if (!this.warnedPositions.has(key)) {
        await this.onAboutToLiquidate(user, position, {
          currentPrice,
          liquidationPrice,
          entryPrice,
          bufferConsumedPercent,
          priceBuffer,
          isLong,
        });
        this.warnedPositions.add(key);
      }
    } else if (
      bufferConsumedPercent < Watcher.LIQUIDATION_RISK_THRESHOLD_PERCENT
    ) {
      this.warnedPositions.delete(key);
    }
  }

  public async onAboutToLiquidate(
    user: string,
    position: IHyperliquidPerpAccountPosition,
    context: {
      currentPrice: number;
      liquidationPrice: number;
      entryPrice: number;
      bufferConsumedPercent: number;
      priceBuffer: number;
      isLong: boolean;
    }
  ): Promise<void> {
    console.log("onAboutToLiquidate", user, position, context);

    try {
      const subscribedChatIds =
        await telegramSubscriptionService.getSubscriptionsByAddress(user);

      if (subscribedChatIds.length > 0) {
        let successCount = 0;
        for (const chatId of subscribedChatIds) {
          const success = await telegramHelper.sendLiquidationAlert(
            chatId,
            user,
            {
              coin: position.position.coin,
              size: position.position.szi,
              entryPrice: position.position.entryPx,
            },
            context
          );

          if (success) {
            successCount++;
            console.log(
              `Telegram liquidation alert sent to chat ${chatId} for user ${user}`
            );
          } else {
            console.error(
              `Failed to send Telegram liquidation alert to chat ${chatId} for user ${user}`
            );
          }
        }

        console.log(
          `Sent liquidation alerts to ${successCount}/${subscribedChatIds.length} subscribers for user ${user}`
        );
      } else {
        console.log(`No Telegram subscribers found for user ${user}`);
      }
    } catch (error) {
      console.error(
        `Error sending Telegram liquidation alerts for user ${user}:`,
        error
      );
    }
  }
}

export const watcher = new Watcher();
