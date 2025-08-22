import { db } from "../../services";
import { QueryType } from "../../types";

export const initializeSubscriptions = async () => {
  const query = `CREATE TABLE IF NOT EXISTS subscriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    cat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`;

  await db.query(query, QueryType.CREATE);
};
