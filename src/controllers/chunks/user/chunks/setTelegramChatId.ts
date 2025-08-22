import { Request, Response } from "express";
import { BadRequestError } from "../../../../errors";
import { controllerProcess } from "../../../../helpers";
import { userService } from "../../../../services";
import { ApiAuthLevel } from "../../../../types";

export const setTelegramChatId = async (
  req: Request,
  res: Response
): Promise<void> => {
  return controllerProcess(
    { req, res, authLevel: ApiAuthLevel.STANDARD },
    async (req, onSuccess: (message: string, data: any) => void) => {
      const telegramChatId = req.reqParams?.telegramChatId;
      const userAddress = req.user?.address;

      if (!userAddress) {
        throw new BadRequestError("User not authenticated");
      }

      if (!telegramChatId || typeof telegramChatId !== "string") {
        throw new BadRequestError("Telegram chat ID is required");
      }

      // Basic validation for Telegram chat ID (should be a number or start with @)
      if (!/^(@\w+|\d+)$/.test(telegramChatId)) {
        throw new BadRequestError("Invalid Telegram chat ID format");
      }

      await userService.updateTelegramChatId(userAddress, telegramChatId);

      onSuccess("Telegram chat ID updated successfully", { telegramChatId });
    }
  );
};
