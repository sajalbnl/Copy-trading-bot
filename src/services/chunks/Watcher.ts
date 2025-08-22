import { ethers } from "ethers";
import { telegramHelper } from "../../lib";
import {
  IHyperliquidAssetCtx,
  IHyperliquidMetaUniverse,
  IHyperliquidPerpAccountPosition,
  IHyperliquidPerpAccountSummary,
  IHyperliquidSpotStateBalance,
} from "../../types";
import { telegramSubscriptionService } from "./TelegramSubscriptionService";

interface PositionState {
  position: IHyperliquidPerpAccountPosition;
  lastUpdateTime: number;
}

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
  private previousPositions: Map<string, PositionState>; // key: `${user}-${coin}`
  private warnedPositions: Set<string>;
  private lastUpdateTime: number;
  private static readonly LIQUIDATION_RISK_THRESHOLD_PERCENT = 90;

  public async init() {
    this.assetCtxsByCoin = new Map<string, { markPx: string; midPx: string }>();
    this.userToPositions = new Map<string, IHyperliquidPerpAccountPosition[]>();
    this.userAccountSummaries = new Map<string, UserAccountSummary>();
    this.previousPositions = new Map<string, PositionState>();
    this.warnedPositions = new Set<string>();
    this.lastUpdateTime = 0;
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
    const previousPositions = this.userToPositions.get(user) || [];

    // Process position changes
    await this.processPositionChanges(user, previousPositions, positions);

    // Update current positions
    this.userToPositions.set(user, positions);

    // Check for liquidation risks
    await this.checkUserPositionsForLiquidation(user);
  }

  private async processPositionChanges(
    user: string,
    previousPositions: IHyperliquidPerpAccountPosition[],
    currentPositions: IHyperliquidPerpAccountPosition[]
  ) {
    const currentTime = Date.now();

    // Create maps for easy lookup
    const previousPositionsMap = new Map<
      string,
      IHyperliquidPerpAccountPosition
    >();
    const currentPositionsMap = new Map<
      string,
      IHyperliquidPerpAccountPosition
    >();

    previousPositions.forEach((pos) => {
      previousPositionsMap.set(pos.position.coin, pos);
    });

    currentPositions.forEach((pos) => {
      currentPositionsMap.set(pos.position.coin, pos);
    });

    // Check for new positions (position opens)
    for (const currentPos of currentPositions) {
      const coin = currentPos.position.coin;
      const previousPos = previousPositionsMap.get(coin);

      if (!previousPos) {
        // New position opened
        await this.onPositionOpen(user, currentPos);
      } else {
        // Position exists, check for updates
        await this.checkPositionUpdate(user, previousPos, currentPos);
      }

      // Update previous position state
      this.previousPositions.set(`${user}-${coin}`, {
        position: currentPos,
        lastUpdateTime: currentTime,
      });
    }

    // Check for closed positions
    for (const previousPos of previousPositions) {
      const coin = previousPos.position.coin;
      const currentPos = currentPositionsMap.get(coin);

      if (!currentPos) {
        // Position closed
        await this.onPositionClose(user, previousPos);
        this.previousPositions.delete(`${user}-${coin}`);
      }
    }
  }

  private async checkPositionUpdate(
    user: string,
    previousPos: IHyperliquidPerpAccountPosition,
    currentPos: IHyperliquidPerpAccountPosition
  ) {
    const prevSize = parseFloat(previousPos.position.szi);
    const currentSize = parseFloat(currentPos.position.szi);
    const prevEntryPrice = parseFloat(previousPos.position.entryPx);
    const currentEntryPrice = parseFloat(currentPos.position.entryPx);

    // Check if position size or entry price changed significantly
    const sizeChange = currentSize - prevSize;
    const entryPriceChange = currentEntryPrice - prevEntryPrice;

    // Only send update if there's a meaningful change (e.g., > 1% change in size or > 0.1% change in entry price)
    const sizeChangePercent = Math.abs(sizeChange / Math.abs(prevSize)) * 100;
    const entryPriceChangePercent =
      Math.abs(entryPriceChange / prevEntryPrice) * 100;

    if (sizeChangePercent > 1 || entryPriceChangePercent > 0.1) {
      await this.onPositionUpdate(user, currentPos, {
        sizeChange: sizeChange.toString(),
        entryPriceChange: entryPriceChange.toString(),
      });
    }
  }

  private async onPositionOpen(
    user: string,
    position: IHyperliquidPerpAccountPosition
  ): Promise<void> {
    try {
      const subscribedChatIds =
        await telegramSubscriptionService.getSubscriptionsByAddress(user);

      if (subscribedChatIds.length > 0) {
        let successCount = 0;
        for (const chatId of subscribedChatIds) {
          const success = await telegramHelper.sendPositionOpenAlert(
            chatId,
            user,
            {
              coin: position.position.coin,
              size: position.position.szi,
              entryPrice: position.position.entryPx,
            }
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
    position: IHyperliquidPerpAccountPosition,
    changes: {
      sizeChange: string;
      entryPriceChange: string;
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
            {
              coin: position.position.coin,
              size: position.position.szi,
              entryPrice: position.position.entryPx,
            },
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
    position: IHyperliquidPerpAccountPosition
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
            {
              coin: position.position.coin,
              size: position.position.szi,
              entryPrice: position.position.entryPx,
            }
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
