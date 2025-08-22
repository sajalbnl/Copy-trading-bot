import chalk from "chalk";
import { hyperliquidConnection } from "../lib";
import { telegramSubscriptionService } from "../services/chunks/TelegramSubscriptionService";

class CronScheduler {
  public async init() {
    this.immediatelyInvokedJobs();
    console.log(chalk.green("Cron initialized!"));
  }

  private async immediatelyInvokedJobs() {
    this.subscribeAllUsers();
  }

  private async subscribeAllUsers() {
    const subscribedUsers =
      await telegramSubscriptionService.getAllSubscriptions();
    for (const user of subscribedUsers) {
      await hyperliquidConnection.subscribeUser(user.address);
    }
  }
}

export const cronScheduler = new CronScheduler();
