import { Request, Response } from "express";
import { BadRequestError } from "../../../../errors";
import { controllerProcess } from "../../../../helpers";
import { watcher } from "../../../../services";
import { ApiAuthLevel } from "../../../../types";
import { IHyperliquidPerpAccountPosition } from "../../../../types/chunks/IHyperliquidApi";

export const getWatcherPositions = async (req: Request, res: Response) => {
  return controllerProcess(
    { req, res, authLevel: ApiAuthLevel.ADMIN },
    async (
      req,
      onSuccess: (
        message: string,
        positions: IHyperliquidPerpAccountPosition[]
      ) => void
    ) => {
      const addr = req.reqParams.address;
      if (!addr) throw new BadRequestError("invalid address");
      const positions = watcher.getPositions(addr);
      onSuccess("Success", positions);
    }
  );
};
