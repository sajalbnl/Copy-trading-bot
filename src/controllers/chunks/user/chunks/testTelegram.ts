import { Request, Response } from "express";
import { BadRequestError } from "../../../../errors";
import { controllerProcess } from "../../../../helpers";
import { telegramHelper } from "../../../../lib";
import { userService } from "../../../../services";
import { ApiAuthLevel } from "../../../../types";

export const testTelegram = async (
  req: Request,
  res: Response
): Promise<void> => {
  return controllerProcess(
    { req, res, authLevel: ApiAuthLevel.STANDARD },
    async (req, onSuccess: (message: string, data: any) => void) => {
      const userAddress = req.user?.address;

      if (!userAddress) {
        throw new BadRequestError("User not authenticated");
      }

      const userData = await userService.getUserByAddress(userAddress);

      if (!userData || !userData.telegram_chat_id) {
        throw new BadRequestError(
          "Telegram chat ID not configured. Please set it first using /user/telegram endpoint"
        );
      }

      const success = await telegramHelper.sendTestMessage(
        userData.telegram_chat_id
      );

      if (success) {
        onSuccess("Test message sent successfully to Telegram", {
          telegramChatId: userData.telegram_chat_id,
        });
      } else {
        throw new BadRequestError(
          "Failed to send test message. Please check your Telegram bot configuration."
        );
      }
    }
  );
};
