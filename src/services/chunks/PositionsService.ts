import { db } from "..";
import {
  IHyperliquidPerpAccountPosition,
  IWatcherPosition,
  QueryType,
} from "../../types";
import { positions as queries } from "../queries";

class PositionsService {
  public async updateWatcherPositionsForUser(
    user: string,
    positions: IHyperliquidPerpAccountPosition[]
  ) {
    const transaction = await db.createTransaction();

    try {
      await transaction.begin();
      await transaction.query(queries.deleteWatcherPositionsForUser(user));

      if (positions.length) {
        const { text, values } = queries.insertWatcherPositionsForUser(
          user,
          await this.convertToWatcherPositions(positions)
        );
        await transaction.query(text, values);
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  public async insertWatcherPositionsForUser(
    user: string,
    positions: IHyperliquidPerpAccountPosition[]
  ) {
    const { text, values } = queries.insertWatcherPositionsForUser(
      user,
      await this.convertToWatcherPositions(positions)
    );
    await db.query(text, QueryType.INSERT, values);
  }

  public async getWatcherPositionsForUser(
    user: string
  ): Promise<IWatcherPosition[]> {
    const query = queries.getWatcherPositionsForUser(user);
    const result = await db.query(query, QueryType.SELECT);
    return result;
  }

  public async convertToWatcherPositions(
    positions: IHyperliquidPerpAccountPosition[]
  ): Promise<IWatcherPosition[]> {
    return positions.map((position) => ({
      user: position.position.coin,
      coin: position.position.coin,
      size: position.position.szi,
      positionValue: position.position.positionValue,
      liquidationPrice: position.position.liquidationPx,
      lastPnl: position.position.unrealizedPnl,
      leverage: position.position.leverage.value,
      entryPrice: position.position.entryPx,
      cat: Date.now(),
      rawPosition: position,
    }));
  }
}
export const positionsService = new PositionsService();
