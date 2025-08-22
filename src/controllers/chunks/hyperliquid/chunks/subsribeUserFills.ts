import { Request, Response } from "express";
import { BadRequestError } from "../../../../errors";
import { controllerProcess } from "../../../../helpers";
import { hyperliquidConnection } from "../../../../lib";
import { ApiAuthLevel } from "../../../../types";

export const subscribeUserFills = async (req: Request, res: Response) => {
  return controllerProcess(
    { req, res, authLevel: ApiAuthLevel.ADMIN },
    async (req, onSuccess: (message: string) => void) => {
      const addr = req.reqParams.address;
      if (!addr) throw new BadRequestError("invalid address");

      await hyperliquidConnection.subscribeUser(addr);
      onSuccess("Success - Subscribed to WebData2");
    }
  );
};
