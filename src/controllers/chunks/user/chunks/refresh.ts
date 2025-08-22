import { Request, Response } from "express";
import { controllerProcess, refreshToken } from "../../../../helpers";
import { ApiAuthLevel, IUser } from "../../../../types";

export const refresh = async (req: Request, res: Response): Promise<void> => {
  return controllerProcess(
    { req, res, authLevel: ApiAuthLevel.NO_AUTH },
    async (req, onSuccess: (message: string, data: IUser) => void) => {
      const { user } = await refreshToken(req, res);
      onSuccess("Logged in successfully", user);
    }
  );
};
