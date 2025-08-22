import { ethers } from "ethers";
import { Request, Response } from "express";
import { BadRequestError, UnauthorizedError } from "../../../../errors";
import {
  controllerProcess,
  setTokenCookies,
  verifyUserSignature,
} from "../../../../helpers";
import { userService } from "../../../../services";
import { ApiAuthLevel, IUser, UserRole } from "../../../../types";

const verificationMessage = "Login to Hypersignal";

export const login = async (req: Request, res: Response): Promise<void> => {
  return controllerProcess(
    { req, res, authLevel: ApiAuthLevel.NO_AUTH },
    async (
      req,
      onSuccess: (
        message: string,
        data: IUser & { isFirstLogin: boolean }
      ) => void
    ) => {
      const address = req.reqParams?.address;
      const sign = req.reqParams?.sign;

      if (!ethers.isAddress(address)) {
        throw new BadRequestError("Invalid address");
      }

      if (!ethers.isHexString(sign)) {
        throw new BadRequestError("Invalid signature");
      }

      if (
        !verifyUserSignature({ address, sign, message: verificationMessage })
      ) {
        throw new UnauthorizedError("Signature mismatched");
      }

      let isFirstLogin = false;
      let user = await userService.getUserByAddress(address);

      if (!user) {
        isFirstLogin = true;
        await userService.createUser(address, UserRole.STANDARD);
        user = await userService.getUserByAddress(address);
      }

      setTokenCookies(req, res, user);
      onSuccess("Logged in successfully", { ...user, isFirstLogin });
    }
  );
};
