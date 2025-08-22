import { Express, Router } from "express";
import controllers from "../../controllers";

const router = Router();

export const setupUserRouter = (app: Express) => {
  app.use("/user", router);
  router.post("/login", controllers.user.login);
  router.post("/logout", controllers.user.logout);
  router.post("/refresh", controllers.user.refresh);
  router.post("/subscribe", controllers.user.subscribe);
  router.post("/telegram", controllers.user.setTelegramChatId);
  router.post("/telegram/test", controllers.user.testTelegram);
};
