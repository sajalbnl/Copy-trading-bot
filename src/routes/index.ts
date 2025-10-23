import { Express } from "express";
import controllers from "../controllers";
import { setupHyperliquidRouter } from "./chunks/hyperliquid";
import { setupInfoRouter } from "./chunks/info";
import { setupTelegramRouter } from "./chunks/telegram";
import { setupUserRouter } from "./chunks/user";
import { setupCopyTradingRouter } from "./chunks/copyTrading"

export async function setupRoutes(app: Express) {
  app.get("/", controllers.index);
  setupHyperliquidRouter(app);
  setupUserRouter(app);
  setupInfoRouter(app);
  setupTelegramRouter(app);
  setupCopyTradingRouter(app);
}
