export interface IHyperliquidWebData2 {
  clearinghouseState: IHyperliquidPerpAccountSummary;
  leadingVaults: any[];
  totalVaultEquity: string;
  openOrders: any[];
  agentAddress: string;
  agentValidUntil: number;
  cumLedger: string;
  meta: {
    universe: IHyperliquidMetaUniverse[];
    marginTables: any[];
  };
  assetCtxs: IHyperliquidAssetCtx[];
  serverTime: number;
  isVault: boolean;
  user: string;
  twapStates: [];
  spotState: {
    balances: IHyperliquidSpotStateBalance[];
  };
  spotAssetCtxs: IHyperliquidSpotAssetCtx[];
  perpsAtOpenInterestCap: string[];
}

export interface IHyperliquidUserFills {
  isSnapshot?: boolean;
  user: string;
  fills: Array<IHyperliquidFill>;
}

export interface IHyperliquidFill {
  coin: string;
  px: string; // price
  sz: string; // size
  side: string;
  time: number;
  startPosition: string;
  dir: string; // used for frontend display
  closedPnl: string;
  hash: string; // L1 transaction hash
  oid: number; // order id
  crossed: boolean; // whether order crossed the spread (was taker)
  fee: string; // negative means rebate
  tid: number; // unique trade id
  liquidation?: IHyperliquidFillLiquidation;
  feeToken: string; // the token the fee was paid in
  builderFee?: string; // amount paid to builder, also included in fee
}

export interface IHyperliquidFillLiquidation {
  liquidatedUser?: string;
  markPx: number;
  method: "market" | "backstop";
}

export interface IHyperliquidAllMids {
  mids: Record<string, string>;
}

export interface IHyperliquidPerpAccountSummary {
  assetPositions: IHyperliquidPerpAccountPosition[];
  crossMaintenanceMarginUsed: string;
  crossMarginSummary: {
    accountValue: string;
    totalMarginUsed: string;
    totalNtlPos: string;
    totalRawUsd: string;
  };
  marginSummary: {
    accountValue: string;
    totalMarginUsed: string;
    totalNtlPos: string;
    totalRawUsd: string;
  };
  time: number;
  withdrawable: string;
}

export interface IHyperliquidPerpAccountPosition {
  position: {
    coin: string;
    cumFunding: {
      allTime: string;
      sinceChange: string;
      sinceOpen: string;
    };
    entryPx: string;
    leverage: {
      rawUsd?: string;
      type: "cross" | "isolated";
      value: number;
    };
    liquidationPx: string | null;
    marginUsed: string;
    maxLeverage: number;
    positionValue: string;
    returnOnEquity: string;
    szi: string;
    unrealizedPnl: string;
  };
  type: string;
}

export interface IHyperliquidSpotAssetCtx {
  prevDayPx: string;
  dayNtlVlm: string;
  markPx: string;
  midPx: string;
  circulatingSupply: string;
  coin: string;
  totalSupply: string;
  dayBaseVlm: string;
}

export interface IHyperliquidAssetCtx {
  funding: string;
  openInterest: string;
  prevDayPx: string;
  dayNtlVlm: string;
  premium: string;
  oraclePx: string;
  markPx: string;
  midPx: string;
  impactPxs: string[];
  dayBaseVlm: string;
}

export interface IHyperliquidSpotStateBalance {
  coin: string;
  total: string;
  hold: string;
  entryNtl: string;
}

export interface IHyperliquidMetaUniverse {
  szDecimals: number;
  name: string;
  maxLeverage: number;
  marginTableId: number;
}
