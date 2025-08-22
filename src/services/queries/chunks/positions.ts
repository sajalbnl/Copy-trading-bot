import { ethers } from "ethers";
import { IWatcherPosition } from "../../../types";

export const insertWatcherPositionsForUser = (
  user: string,
  positions: IWatcherPosition[]
) => {
  if (positions.length === 0) return;
  const normalizedUser = ethers.getAddress(user);
  const values: any[] = [];
  const placeholders = positions.map((position, index) => {
    const baseIndex = index * 10;
    values.push(
      normalizedUser,
      position.coin,
      position.size,
      position.positionValue,
      position.liquidationPrice,
      position.lastPnl,
      position.leverage,
      position.entryPrice,
      position.cat,
      JSON.stringify(position.rawPosition)
    );
    return `($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${
      baseIndex + 4
    }, $${baseIndex + 5}, $${baseIndex + 6}, $${baseIndex + 7}, $${
      baseIndex + 8
    }, $${baseIndex + 9}, $${baseIndex + 10}::jsonb)`;
  });

  return {
    text: `INSERT INTO watcher_positions (user_address, coin, size, position_value, liquidation_price, last_pnl, leverage, entry_price, cat, raw_position) VALUES ${placeholders.join(
      ","
    )}`,
    values,
  };
};

export const getWatcherPositionsForUser = (user: string) => {
  return `SELECT 
    user_address AS user,
    coin,
    size,
    position_value AS "positionValue",
    liquidation_price AS "liquidationPrice",
    last_pnl AS "lastPnl",
    leverage,
    entry_price AS "entryPrice",
    cat,
    raw_position AS "rawPosition"
    FROM watcher_positions 
    WHERE user_address = '${ethers.getAddress(user)}'`;
};

export const deleteWatcherPositionsForUser = (user: string) => {
  return `DELETE FROM watcher_positions WHERE user_address = '${ethers.getAddress(
    user
  )}'`;
};
