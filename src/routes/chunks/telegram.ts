import { Express, Router } from "express";
import controllers from "../../controllers";

const router = Router();

export const setupTelegramRouter = (app: Express) => {
  app.use("/telegram", router);
  router.post("/webhook", controllers.telegram.handleTelegramWebhook);
  router.get("/webhook/info", controllers.telegram.getWebhookInfo);
  router.post("/webhook/set", controllers.telegram.setWebhook);
};
