import { Express } from "express";
import controllers from "../controllers";
import { setupHyperliquidRouter } from "./chunks/hyperliquid";
import { setupInfoRouter } from "./chunks/info";
import { setupTelegramRouter } from "./chunks/telegram";
import { setupUserRouter } from "./chunks/user";

export async function setupRoutes(app: Express) {
  app.get("/", controllers.index);
  setupHyperliquidRouter(app);
  setupUserRouter(app);
  setupInfoRouter(app);
  setupTelegramRouter(app);
}
