import { db } from "../../services";
import { QueryType } from "../../types";

export const initializeWatcherPositions = async () => {
  const query = `CREATE TABLE IF NOT EXISTS watcher_positions (
    id SERIAL PRIMARY KEY,
    user_address VARCHAR(255) NOT NULL,
    coin VARCHAR(255) NOT NULL,
    size DECIMAL(20, 10) NOT NULL,
    position_value DECIMAL(20, 10) NOT NULL,
    liquidation_price DECIMAL(20, 10),
    last_pnl DECIMAL(20, 10) NOT NULL,
    leverage NUMERIC,
    entry_price DECIMAL(20, 10) NOT NULL,
    cat BIGINT NOT NULL,
    raw_position JSONB
  )`;

  await db.query(query, QueryType.CREATE);

  const indexes = [
    `CREATE INDEX IF NOT EXISTS idx_watcher_positions_user_address ON watcher_positions(user_address)`,
  ];

  for (const index of indexes) {
    await db.query(index, QueryType.CREATE);
  }
};
