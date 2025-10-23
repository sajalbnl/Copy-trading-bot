import { Request, Response } from "express";
import { telegramHelper } from "../../../../lib";

export const handleTelegramWebhook = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const update = req.body;

    // Validate that this is a Telegram update
    if (!update || typeof update !== "object") {
      res.status(400).json({ error: "Invalid update format" });
      return;
    }

    // Handle the update asynchronously (don't wait for it to complete)
    telegramHelper.handleWebhookUpdate(update).catch((error) => {
      console.error("Error handling Telegram update:", error);
    });

    // Always respond with OK to Telegram
    res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Error in Telegram webhook:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getWebhookInfo = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const webhookInfo = await telegramHelper.getWebhookInfo();
    res.status(200).json(webhookInfo);
  } catch (error) {
    console.error("Error getting webhook info:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const setWebhook = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { webhookUrl } = req.body;

    if (!webhookUrl) {
      res.status(400).json({ error: "webhookUrl is required" });
      return;
    }

    const success = await telegramHelper.setWebhook(webhookUrl);

    if (success) {
      res.status(200).json({ message: "Webhook set successfully", webhookUrl });
    } else {
      res.status(500).json({ error: "Failed to set webhook" });
    }
  } catch (error) {
    console.error("Error setting webhook:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
