import { ethers } from "ethers";
import { QueryType, UserRole } from "../../types";
import { user as userQueries } from "../queries";
import { db } from "./DbService";

class UserService {
  public async createUser(address: string, role: UserRole = UserRole.STANDARD) {
    const query = userQueries.createUser(ethers.getAddress(address), role);
    await db.query(query, QueryType.INSERT);
  }

  public async getUserByAddress(address: string) {
    const query = userQueries.getUserByAddress(ethers.getAddress(address));
    const result = await db.query(query, QueryType.FORCED_WRITE);
    return result[0];
  }

  public async updateTelegramChatId(address: string, telegramChatId: string) {
    const query = userQueries.updateTelegramChatId(
      ethers.getAddress(address),
      telegramChatId
    );
    await db.query(query, QueryType.UPDATE);
  }

  public async getUserByTelegramChatId(telegramChatId: string) {
    const query = userQueries.getUserByTelegramChatId(telegramChatId);
    const result = await db.query(query, QueryType.FORCED_WRITE);
    return result[0];
  }
}

export const userService = new UserService();
