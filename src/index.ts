import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Express } from "express";
import logger from "morgan";
import config from "./config";
import { cronScheduler } from "./jobs";
import { hyperliquidConnection, telegramHelper } from "./lib";
import "./lib/redis";
import { setupMiddlewares } from "./middlewares";
import { setupRoutes } from "./routes";
import { seed } from "./seeders";
import { db, watcher } from "./services";

declare global {
  namespace Express {
    interface Request {
      reqParams: Record<string, any>;
    }
  }
}

const app: Express = express();

app.use(express.json());

app.use(
  cors({
    origin: ["http://localhost:3000", "https://localhost:3000"],
    credentials: true,
    preflightContinue: true,
  })
);

app.use(logger("dev"));
app.use(cookieParser());

(async function initialize() {
  await db.init();
  setupMiddlewares(app);
  setupRoutes(app);
  await seed();
  await watcher.init(); // Initialize the watcher
  await hyperliquidConnection.init();
  await cronScheduler.init();

  // Set up Telegram webhook if bot token is configured
  if (config.telegram.botToken) {
    const webhookUrl = `${config.baseUrl}/telegram/webhook`;
    await telegramHelper.setWebhook(webhookUrl);
    await telegramHelper.setBotCommands();
  }
})();

app.listen(config.port, () => {
  console.log(`Server is running on port ${config.port}`);
});

export default app;
