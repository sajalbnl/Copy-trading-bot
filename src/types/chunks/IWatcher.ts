import { IHyperliquidPerpAccountPosition } from "./IHyperliquidApi";

export interface IWatcherPosition {
  user: string;
  coin: string;
  size: string;
  positionValue: string;
  liquidationPrice: string | null;
  lastPnl: string;
  leverage: number;
  entryPrice: string;
  cat: number;
  rawPosition: IHyperliquidPerpAccountPosition;
}
