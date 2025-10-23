import { ethers } from "ethers";
import { hyperliquidConnection } from "../../lib/Hyperliquid";
import { ICopyTradingConfig, ICopyTradingState } from "../../types/chunks/ICopyTrading";
import { IHyperliquidFill, IHyperliquidPerpAccountPosition } from "../../types/chunks/IHyperliquidApi";

class CopyTradingService {
  private state: ICopyTradingState;

  constructor() {
    this.state = {
      configs: new Map(),
      activePositions: new Map()
    };
  }

  public async init() {
    // Initialize from database if needed
    console.log("Initializing CopyTradingService");
  }

  public addCopyConfig(config: ICopyTradingConfig) {
    const existingConfigs = this.state.configs.get(config.leaderAddress) || [];
    existingConfigs.push(config);
    this.state.configs.set(config.leaderAddress, existingConfigs);
    
    // Initialize activePositions map for follower
    if (!this.state.activePositions.has(config.followerAddress)) {
      this.state.activePositions.set(config.followerAddress, new Map());
    }
  }

  public async handleLeaderPositionChange(
    leaderAddress: string,
    position: IHyperliquidPerpAccountPosition,
    fill: IHyperliquidFill
  ) {
    const configs = this.state.configs.get(leaderAddress);
    if (!configs) return;

    for (const config of configs) {
      if (!config.enabled) continue;

      try {
        await this.copyTradeForFollower(config, position, fill);
      } catch (error) {
        console.error(
          `Error copying trade from ${leaderAddress} to ${config.followerAddress}:`,
          error
        );
      }
    }
  }

  private async copyTradeForFollower(
    config: ICopyTradingConfig,
    position: IHyperliquidPerpAccountPosition,
    fill: IHyperliquidFill
  ) {
    const { followerAddress, followerPrivateKey, sizeMultiplier, maxPositionSize } = config;
    
    // Calculate position size for follower
    const leaderSize = parseFloat(fill.sz);
    let followerSize = leaderSize * sizeMultiplier;
    
    // Check maximum position size limit
    if (maxPositionSize && Math.abs(followerSize) > maxPositionSize) {
      followerSize = maxPositionSize * Math.sign(followerSize);
    }

    // Get current follower positions
    const followerPositions = this.state.activePositions.get(followerAddress);
    const existingPosition = followerPositions?.get(position.position.coin);

    // Prepare trade parameters
    const tradeParams = {
      coin: position.position.coin,
      size: followerSize.toString(),
      price: fill.px, // Use the same price as leader's fill
      isLong: fill.side === "B"
    };

    try {
      // Create wallet for follower
      const wallet = new ethers.Wallet(followerPrivateKey);
      
      // Execute trade via HyperLiquid API
      const result = await hyperliquidConnection.placeTrade(
        wallet,
        tradeParams.coin,
        tradeParams.size,
        tradeParams.price,
        tradeParams.isLong
      );

      // Update active positions tracking
      if (followerPositions) {
        if (followerSize === 0) {
          followerPositions.delete(position.position.coin);
        } else {
          followerPositions.set(position.position.coin, followerSize.toString());
        }
      }

      console.log(
        `Successfully copied trade for ${followerAddress}:`,
        tradeParams,
        result
      );
    } catch (error) {
      console.error(
        `Failed to copy trade for ${followerAddress}:`,
        tradeParams,
        error
      );
      throw error;
    }
  }

  public getFollowerPositions(followerAddress: string): Map<string, string> {
    return this.state.activePositions.get(followerAddress) || new Map();
  }

  public getCopyConfigs(leaderAddress: string): ICopyTradingConfig[] {
    return this.state.configs.get(leaderAddress) || [];
  }
}

export const copyTradingService = new CopyTradingService();