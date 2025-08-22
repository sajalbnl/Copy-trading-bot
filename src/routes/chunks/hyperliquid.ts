import { Express, Router } from "express";
import controllers from "../../controllers";

const router = Router();

export const setupHyperliquidRouter = (app: Express) => {
  app.use("/hyperliquid", router);
  router.post(
    "/subscribeUserFills",
    controllers.hyperliquid.subscribeUserFills
  );
};
