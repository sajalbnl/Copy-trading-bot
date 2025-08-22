import { Express, Router } from "express";
import controllers from "../../controllers";

const router = Router();

export const setupInfoRouter = (app: Express) => {
  app.use("/info", router);
  router.get("/watcherPositions", controllers.info.getWatcherPositions);
};
