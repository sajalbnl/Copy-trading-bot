import { Request, Response } from "express";
import { controllerProcess } from "../../../../helpers";
import { hyperliquidConnection } from "../../../../lib";
import { userService } from "../../../../services";
import { subscriptionService } from "../../../../services/chunks/SubscriptionService";
import { ApiAuthLevel, UserRole } from "../../../../types";

export const subscribe = async (req: Request, res: Response): Promise<void> => {
  return controllerProcess(
    { req, res, authLevel: ApiAuthLevel.ADMIN },
    async (req, onSuccess: (message: string) => void) => {
      const userAddress = req.reqParams?.userAddress;

      let user = await userService.getUserByAddress(userAddress);
      if (!user) {
        await userService.createUser(userAddress, UserRole.STANDARD);
        user = await userService.getUserByAddress(userAddress);
      }

      await subscriptionService.addSubscription(user.id);
      await hyperliquidConnection.subscribeUser(userAddress);
      onSuccess("Subscribed successfully");
    }
  );
};
