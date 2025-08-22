import { ethers } from "ethers";
import { ITelegramUserInfo, QueryType } from "../../types";
import { telegramSubscription as telegramSubscriptionQueries } from "../queries";
import { db } from "./DbService";

class TelegramSubscriptionService {
  public async addSubscription(
    chatId: string,
    address: string,
    userInfo?: ITelegramUserInfo
  ): Promise<void> {
    const query = telegramSubscriptionQueries.addSubscription(
      chatId,
      ethers.getAddress(address),
      userInfo
    );
    await db.query(query, QueryType.INSERT);
  }

  public async removeSubscription(
    chatId: string,
    address: string
  ): Promise<void> {
    const query = telegramSubscriptionQueries.removeSubscription(
      chatId,
      ethers.getAddress(address)
    );
    await db.query(query, QueryType.DELETE);
  }

  public async getSubscriptionsByAddress(address: string): Promise<string[]> {
    const query = telegramSubscriptionQueries.getSubscriptionsByAddress(
      ethers.getAddress(address)
    );
    const result = await db.query(query, QueryType.SELECT);
    return result.map((row) => row.chat_id);
  }

  public async getSubscriptionsByChatId(chatId: string): Promise<string[]> {
    const query = telegramSubscriptionQueries.getSubscriptionsByChatId(chatId);
    const result = await db.query(query, QueryType.SELECT);
    return result.map((row) => row.address);
  }

  public async getAllSubscriptions(): Promise<
    Array<{ chatId: string; address: string }>
  > {
    const query = telegramSubscriptionQueries.getAllSubscriptions();
    const result = await db.query(query, QueryType.SELECT);
    return result.map((row) => ({
      chatId: row.chat_id,
      address: row.address,
    }));
  }

  public async isSubscribed(chatId: string, address: string): Promise<boolean> {
    const query = telegramSubscriptionQueries.isSubscribed(
      chatId,
      ethers.getAddress(address)
    );
    const result = await db.query(query, QueryType.SELECT);
    return result.length > 0;
  }
}

export const telegramSubscriptionService = new TelegramSubscriptionService();
