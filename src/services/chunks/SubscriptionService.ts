import { QueryType } from "../../types";
import { subscription as subscriptionQueries } from "../queries";
import { db } from "./DbService";

class SubscriptionService {
  public async getSubscribedUsers(): Promise<string[]> {
    const query = subscriptionQueries.getSubscribedUsers();
    const result = await db.query(query, QueryType.SELECT);
    return result.map((row) => row.userAddress);
  }

  public async getSubscriptionByUserId(userId: string) {
    const query = subscriptionQueries.getSubscriptionByUserId(userId);
    const result = await db.query(query, QueryType.SELECT);
    return result;
  }

  public async addSubscription(userId: string) {
    const query = subscriptionQueries.addSubscription(userId);
    const result = await db.query(query, QueryType.INSERT);
    return result;
  }
}

export const subscriptionService = new SubscriptionService();
