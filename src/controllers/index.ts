import { Request, Response } from "express";
import * as hyperliquid from "./chunks/hyperliquid";
import * as info from "./chunks/info";
import * as telegram from "./chunks/telegram";
import * as user from "./chunks/user";

async function index(req: Request, res: Response) {
  const serverTime = Date.now();
  res.status(200).json({
    message: "Success",
    serverTime,
  });
}

const controllers = {
  index,
  hyperliquid,
  user,
  info,
  telegram,
};

export default controllers;
