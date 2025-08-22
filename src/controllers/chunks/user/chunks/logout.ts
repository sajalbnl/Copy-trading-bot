import { Request, Response } from "express";
import config from "../../../../config";
import { DOMAIN } from "../../../../constants";
import { controllerProcess } from "../../../../helpers";
import { ApiAuthLevel } from "../../../../types";

export const logout = async (req: Request, res: Response): Promise<void> => {
  return controllerProcess(
    { req, res, authLevel: ApiAuthLevel.STANDARD },
    async (req, onSuccess: (message: string) => void) => {
      if (config.env === "local") {
        res.clearCookie("auth");
        res.clearCookie("ref");
      } else {
        res.clearCookie("auth", { path: "/", domain: DOMAIN });
        res.clearCookie("ref", { path: "/", domain: DOMAIN });
      }
      onSuccess("Logged out successfully");
    }
  );
};
