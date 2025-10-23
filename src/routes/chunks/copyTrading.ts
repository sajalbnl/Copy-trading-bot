import { Express, Router } from "express";
import { addCopyTrading } from "../../controllers/chunks/copyTrading/addCopyTrading";

const router = Router();

router.post("/add", addCopyTrading);

export const setupCopyTradingRouter = (app: Express) => {
  app.use("/info", router);
  router.post("/add", addCopyTrading);
};