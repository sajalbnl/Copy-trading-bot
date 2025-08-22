import { db, userService } from "../../services";
import { QueryType, UserRole } from "../../types";

export async function initializeUsers() {
  const query = `CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        address VARCHAR(255) NOT NULL UNIQUE,
        role VARCHAR(255) NOT NULL,
        telegram_chat_id VARCHAR(255),
        cat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        uat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`;

  await db.query(query, QueryType.CREATE);

  // add admins
  const admins = ["0x32e08EAa16d9a1723c76e5F5fCfE5580e3Efe615"];

  for (const admin of admins) {
    await userService.createUser(admin, UserRole.ADMIN);
  }
}
