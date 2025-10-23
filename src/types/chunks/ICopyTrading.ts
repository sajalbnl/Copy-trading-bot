export interface ICopyTradingConfig {
  leaderAddress: string;
  followerAddress: string;
  followerPrivateKey: string;  // Private key for executing trades
  sizeMultiplier: number;      // Multiply position size by this factor (e.g., 0.5 for half size)
  maxPositionSize?: number;    // Optional maximum position size limit
  enabled: boolean;
}

export interface ICopyTradingState {
  configs: Map<string, ICopyTradingConfig[]>;  // Map leader address to array of follower configs
  activePositions: Map<string, Map<string, string>>;  // Map follower address to their copied positions
}