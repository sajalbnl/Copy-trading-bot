import { UserRole } from "../../../types";

export const createUser = (address: string, role: UserRole) => {
  return `
  INSERT INTO users (address, role) VALUES ('${address}', '${role}')
  ON CONFLICT (address) DO NOTHING
  `;
};

export const getUserByAddress = (address: string) => {
  return `SELECT * FROM users WHERE address = '${address}'`;
};

export const updateTelegramChatId = (
  address: string,
  telegramChatId: string
) => {
  return `
  UPDATE users 
  SET telegram_chat_id = '${telegramChatId}', uat = CURRENT_TIMESTAMP 
  WHERE address = '${address}'
  `;
};

export const getUserByTelegramChatId = (telegramChatId: string) => {
  return `SELECT * FROM users WHERE telegram_chat_id = '${telegramChatId}'`;
};
