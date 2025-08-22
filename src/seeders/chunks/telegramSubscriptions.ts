import { db } from "../../services";
import { QueryType } from "../../types";

export async function initializeTelegramSubscriptions() {
  const query = `CREATE TABLE IF NOT EXISTS telegram_subscriptions (
        id SERIAL PRIMARY KEY,
        chat_id VARCHAR(255) NOT NULL,
        address VARCHAR(255) NOT NULL,
        username VARCHAR(255),
        first_name VARCHAR(255),
        last_name VARCHAR(255),
        cat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        uat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(chat_id, address)
    )`;

  await db.query(query, QueryType.CREATE);
  console.log("Telegram subscriptions table initialized");
}
