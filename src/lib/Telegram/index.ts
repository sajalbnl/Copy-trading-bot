import axios from "axios";
import { ethers } from "ethers";
import config from "../../config";
import { telegramTemplates } from "../../helpers";
import { telegramSubscriptionService, watcher } from "../../services";
import {
  ITelegramLiquidationContext,
  ITelegramMessage,
  ITelegramPosition,
  ITelegramUpdate,
  TelegramUserState,
} from "../../types";
import { hyperliquidConnection } from "../Hyperliquid";

// In-memory storage for user states (in production, use database)
const userStates = new Map<string, TelegramUserState>();

class TelegramHelper {
  private botToken: string;
  private baseUrl: string;

  constructor() {
    this.botToken = config.telegram.botToken;
    this.baseUrl = `${config.telegram.baseUrl}/bot${this.botToken}`;
  }

  public async setBotCommands(): Promise<void> {
    if (!this.botToken) {
      console.warn("Telegram bot token not configured");
      return;
    }

    try {
      const commands = [
        {
          command: "start",
          description: "Start the bot and get welcome message",
        },
        {
          command: "help",
          description: "Show help information and available commands",
        },
        {
          command: "status",
          description: "View your dashboard and linked addresses",
        },
        {
          command: "link",
          description: "Link your wallet address to track positions",
        },
        {
          command: "cancel",
          description: "Cancel any ongoing operation",
        },
      ];

      const payload = {
        commands: commands,
      };

      const response = await axios.post(
        `${this.baseUrl}/setMyCommands`,
        payload
      );

      if (response.status === 200) {
        console.log("Bot commands set successfully");
      } else {
        console.error("Failed to set bot commands");
      }
    } catch (error) {
      console.error("Error setting bot commands:", error);
    }
  }

  public async sendMessage(
    chatId: string,
    message: string,
    parseMode: "HTML" | "Markdown" = "HTML",
    replyMarkup?: any
  ): Promise<boolean> {
    if (!this.botToken) {
      console.warn("Telegram bot token not configured");
      return false;
    }

    try {
      const payload: ITelegramMessage = {
        chat_id: chatId,
        text: message,
        parse_mode: parseMode,
        ...(replyMarkup && { reply_markup: replyMarkup }),
      };

      const response = await axios.post(`${this.baseUrl}/sendMessage`, payload);
      return response.status === 200;
    } catch (error) {
      console.error("Failed to send Telegram message:", error);
      return false;
    }
  }

  public async editMessage(
    chatId: string,
    messageId: number,
    message: string,
    parseMode: "HTML" | "Markdown" = "HTML",
    replyMarkup?: any
  ): Promise<boolean> {
    if (!this.botToken) {
      console.warn("Telegram bot token not configured");
      return false;
    }

    try {
      const payload: any = {
        chat_id: chatId,
        message_id: messageId,
        text: message,
        parse_mode: parseMode,
        ...(replyMarkup && { reply_markup: replyMarkup }),
      };

      const response = await axios.post(
        `${this.baseUrl}/editMessageText`,
        payload
      );
      return response.status === 200;
    } catch (error) {
      console.error("Failed to edit Telegram message:", error);
      return false;
    }
  }

  public async answerCallbackQuery(
    callbackQueryId: string,
    text?: string
  ): Promise<boolean> {
    if (!this.botToken) {
      console.warn("Telegram bot token not configured");
      return false;
    }

    try {
      const payload: any = {
        callback_query_id: callbackQueryId,
      };

      if (text) {
        payload.text = text;
      }

      const response = await axios.post(
        `${this.baseUrl}/answerCallbackQuery`,
        payload
      );
      return response.status === 200;
    } catch (error) {
      console.error("Failed to answer callback query:", error);
      return false;
    }
  }

  public async handleWebhookUpdate(update: ITelegramUpdate): Promise<void> {
    if (update.callback_query) {
      await this.handleCallbackQuery(update.callback_query);
      return;
    }

    if (!update.message) return;

    const chatId = update.message.chat.id.toString();
    const userId = update.message.from.id;
    const text = update.message.text;
    if (!text) return;

    if (text.startsWith("/")) {
      await this.handleCommand(chatId, userId, text);
      return;
    }

    await this.handleUserMessage(chatId, userId, text);
  }

  private async handleCallbackQuery(callbackQuery: any): Promise<void> {
    const chatId = callbackQuery.message.chat.id.toString();
    const userId = callbackQuery.from.id;
    const data = callbackQuery.data;

    await this.answerCallbackQuery(callbackQuery.id);

    if (data.startsWith("view_positions:")) {
      const address = data.replace("view_positions:", "");
      await this.handleViewPositions(chatId, userId, address);
    } else if (data.startsWith("refresh_positions:")) {
      const address = data.replace("refresh_positions:", "");
      try {
        const { message, replyMarkup } = this.generatePositionsMessage(address);

        await this.editMessage(
          chatId,
          callbackQuery.message.message_id,
          message,
          "HTML",
          replyMarkup
        );
      } catch (error) {
        console.error("Error refreshing positions:", error);
        await this.sendMessage(
          chatId,
          "❌ Error refreshing positions. Please try again."
        );
      }
    } else if (data.startsWith("back_to_status")) {
      await this.handleStatusCommand(chatId, userId);
    }
  }

  private generatePositionsMessage(address: string): {
    message: string;
    replyMarkup: any;
  } {
    const positions = watcher.getPositions(address);

    if (positions.length === 0) {
      // Calculate net worth even for users with no positions
      const accountSummary = watcher.getAccountSummary(address);
      let netWorthText = "";

      if (accountSummary) {
        let totalNetWorth = 0;

        // Add perp account value
        if (accountSummary.perpSummary) {
          const perpAccountValue = parseFloat(
            accountSummary.perpSummary.marginSummary.accountValue
          );
          totalNetWorth += perpAccountValue;
        }

        // Add spot account value
        if (accountSummary.spotSummary) {
          totalNetWorth += accountSummary.spotSummary.totalValue;
        }

        if (totalNetWorth > 0) {
          netWorthText = `\nNet Worth: $${totalNetWorth.toFixed(2)}`;
        }
      }

      const message = `
<b>Positions Overview:</b>

❌ <b>No active positions</b>

This address currently has no open positions.${netWorthText}

<i>Use the button below to go back to your tracking dashboard.</i>
      `.trim();

      const replyMarkup = {
        inline_keyboard: [
          [
            {
              text: "🔄 Refresh",
              callback_data: `refresh_positions:${address}`,
            },
            { text: "🔙 Back to Dashboard", callback_data: "back_to_status" },
          ],
        ],
      };

      return { message, replyMarkup };
    }

    // Sort positions by value (highest first)
    const sortedPositions = positions.sort((a, b) => {
      const valueA = parseFloat(a.position.positionValue);
      const valueB = parseFloat(b.position.positionValue);
      return valueB - valueA;
    });

    let positionsText = "";
    for (let i = 0; i < sortedPositions.length; i++) {
      const pos = sortedPositions[i];
      const size = parseFloat(pos.position.szi);
      const entryPrice = parseFloat(pos.position.entryPx);
      const liquidationPrice = parseFloat(pos.position.liquidationPx || "0");
      const unrealizedPnl = parseFloat(pos.position.unrealizedPnl);
      const positionValue = parseFloat(pos.position.positionValue);
      const leverage = pos.position.leverage.value;

      const direction = size > 0 ? "LONG" : "SHORT";
      const pnlSign = unrealizedPnl >= 0 ? "+" : "";

      // Calculate percentage change
      const percentageChange =
        positionValue > 0 ? (unrealizedPnl / positionValue) * 100 : 0;

      positionsText += `
<b>${i + 1}. ${pos.position.coin} ${direction} (${leverage}x)</b>
Profit: ${pnlSign}${percentageChange.toFixed(
        2
      )}% / ${pnlSign}$${unrealizedPnl.toFixed(4)}
Value: $${positionValue.toFixed(2)}
Liq: $${liquidationPrice.toFixed(4)}
      `;
    }

    // Calculate net worth
    const accountSummary = watcher.getAccountSummary(address);
    let netWorthText = "";

    if (accountSummary) {
      let totalNetWorth = 0;

      // Add perp account value
      if (accountSummary.perpSummary) {
        const perpAccountValue = parseFloat(
          accountSummary.perpSummary.marginSummary.accountValue
        );
        totalNetWorth += perpAccountValue;
      }

      // Add spot account value
      if (accountSummary.spotSummary) {
        totalNetWorth += accountSummary.spotSummary.totalValue;
      }

      if (totalNetWorth > 0) {
        netWorthText = `\nNet Worth: $${totalNetWorth.toFixed(2)}`;
      }
    }

    const message = `
<b>Positions Overview:</b>

${positionsText}${netWorthText}

<i>Use the button below to go back to your tracking dashboard.</i>
    `.trim();

    const replyMarkup = {
      inline_keyboard: [
        [
          {
            text: "🔄 Refresh",
            callback_data: `refresh_positions:${address}`,
          },
          { text: "🔙 Back to Dashboard", callback_data: "back_to_status" },
        ],
      ],
    };

    return { message, replyMarkup };
  }

  private async handleViewPositions(
    chatId: string,
    userId: number,
    address: string
  ): Promise<void> {
    try {
      const { message, replyMarkup } = this.generatePositionsMessage(address);
      await this.sendMessage(chatId, message, "HTML", replyMarkup);
    } catch (error) {
      console.error("Error handling view positions:", error);
      await this.sendMessage(
        chatId,
        "❌ Error loading positions. Please try again."
      );
    }
  }

  private async handleCommand(
    chatId: string,
    userId: number,
    command: string
  ): Promise<void> {
    switch (command.toLowerCase()) {
      case "/start":
        await this.handleStartCommand(chatId, userId);
        break;
      case "/help":
        await this.handleHelpCommand(chatId);
        break;
      case "/status":
        await this.handleStatusCommand(chatId, userId);
        break;
      case "/link":
        await this.handleLinkCommand(chatId, userId);
        break;
      case "/cancel":
        await this.handleCancelCommand(chatId, userId);
        break;
      case "/unlink":
        await this.handleUnlinkCommand(chatId, userId);
        break;
      default:
        await this.sendMessage(chatId, telegramTemplates.unknownCommand);
    }
  }

  private async handleStartCommand(
    chatId: string,
    userId: number
  ): Promise<void> {
    // Reset user state to IDLE
    userStates.set(chatId, TelegramUserState.IDLE);
    await this.sendMessage(chatId, telegramTemplates.welcome, "HTML");
  }

  private async handleHelpCommand(chatId: string): Promise<void> {
    await this.sendMessage(chatId, telegramTemplates.help, "HTML");
  }

  private async handleStatusCommand(
    chatId: string,
    userId: number
  ): Promise<void> {
    const subscriptions =
      await telegramSubscriptionService.getSubscriptionsByChatId(chatId);

    const statusMessage = telegramTemplates.status(subscriptions);

    // Add inline keyboard with view positions buttons
    let replyMarkup;
    if (subscriptions.length > 0) {
      const keyboard = subscriptions.map((address) => [
        {
          text: `👁️ View ${address.slice(0, 6)}...${address.slice(-4)}`,
          callback_data: `view_positions:${address}`,
        },
      ]);

      replyMarkup = {
        inline_keyboard: keyboard,
      };
    }

    await this.sendMessage(chatId, statusMessage, "HTML", replyMarkup);
  }

  private async handleLinkCommand(
    chatId: string,
    userId: number
  ): Promise<void> {
    // Set user state to waiting for address
    userStates.set(chatId, TelegramUserState.WAITING_FOR_ADDRESS);
    await this.sendMessage(chatId, telegramTemplates.linkPrompt, "HTML");
  }

  private async handleCancelCommand(
    chatId: string,
    userId: number
  ): Promise<void> {
    // Reset user state to IDLE
    userStates.set(chatId, TelegramUserState.IDLE);
    await this.sendMessage(chatId, telegramTemplates.linkCancelled);
  }

  private async handleUnlinkCommand(
    chatId: string,
    userId: number
  ): Promise<void> {
    const subscriptions =
      await telegramSubscriptionService.getSubscriptionsByChatId(chatId);

    if (subscriptions.length > 0) {
      for (const address of subscriptions) {
        await telegramSubscriptionService.removeSubscription(chatId, address);
      }
      await this.sendMessage(
        chatId,
        telegramTemplates.unlinkSuccess(subscriptions.length)
      );
    } else {
      await this.sendMessage(chatId, telegramTemplates.noAddressesLinked);
    }
  }

  private async handleUserMessage(
    chatId: string,
    userId: number,
    text: string
  ): Promise<void> {
    const userState = userStates.get(chatId) || TelegramUserState.IDLE;

    if (userState === TelegramUserState.WAITING_FOR_ADDRESS) {
      await this.handleAddressInput(chatId, userId, text);
    } else {
      // Check if this looks like an Ethereum address (for backward compatibility)
      if (text.startsWith("0x") && text.length === 42) {
        await this.handleAddressInput(chatId, userId, text);
      } else {
        await this.sendMessage(chatId, telegramTemplates.defaultMessage);
      }
    }
  }

  private async handleAddressInput(
    chatId: string,
    userId: number,
    address: string
  ): Promise<void> {
    // Validate Ethereum address
    if (!ethers.isAddress(address)) {
      await this.sendMessage(chatId, telegramTemplates.invalidAddress);
      return;
    }

    try {
      // Check if this chat is already subscribed to this address
      const isAlreadySubscribed =
        await telegramSubscriptionService.isSubscribed(chatId, address);
      if (isAlreadySubscribed) {
        await this.sendMessage(chatId, telegramTemplates.alreadySubscribed);
        return;
      }

      // Add subscription
      await telegramSubscriptionService.addSubscription(chatId, address);
      await hyperliquidConnection.subscribeUser(address);

      // Reset user state to IDLE
      userStates.set(chatId, TelegramUserState.IDLE);

      await this.sendMessage(
        chatId,
        telegramTemplates.subscriptionSuccess(address),
        "HTML"
      );
    } catch (error) {
      console.error("Error subscribing to address:", error);
      await this.sendMessage(chatId, telegramTemplates.subscriptionError);
    }
  }

  public async sendLiquidationAlert(
    chatId: string,
    userAddress: string,
    position: ITelegramPosition,
    context: ITelegramLiquidationContext
  ): Promise<boolean> {
    const message = telegramTemplates.liquidationAlert(
      userAddress,
      position,
      context
    );

    return this.sendMessage(chatId, message, "HTML");
  }

  public async sendPositionOpenAlert(
    chatId: string,
    userAddress: string,
    position: ITelegramPosition
  ): Promise<boolean> {
    const message = telegramTemplates.positionOpen(userAddress, position);
    return this.sendMessage(chatId, message, "HTML");
  }

  public async sendPositionUpdateAlert(
    chatId: string,
    userAddress: string,
    position: ITelegramPosition,
    changes: {
      sizeChange: string;
      entryPriceChange: string;
      closedPnl?: number;
      action?: string;
    }
  ): Promise<boolean> {
    const message = telegramTemplates.positionUpdate(
      userAddress,
      position,
      changes
    );
    return this.sendMessage(chatId, message, "HTML");
  }

  public async sendPositionCloseAlert(
    chatId: string,
    userAddress: string,
    position: ITelegramPosition,
    closedPnl?: number
  ): Promise<boolean> {
    const message = telegramTemplates.positionClose(
      userAddress,
      position,
      closedPnl
    );
    return this.sendMessage(chatId, message, "HTML");
  }

  public async sendTestMessage(chatId: string): Promise<boolean> {
    return this.sendMessage(chatId, telegramTemplates.testMessage, "HTML");
  }

  public async setWebhook(webhookUrl: string): Promise<boolean> {
    if (!this.botToken) {
      console.warn("Telegram bot token not configured");
      return false;
    }

    try {
      const response = await axios.post(`${this.baseUrl}/setWebhook`, {
        url: webhookUrl,
        allowed_updates: ["message", "callback_query"],
      });

      if (response.status === 200 && response.data.ok) {
        console.log("Telegram webhook set successfully:", webhookUrl);
        return true;
      } else {
        console.error("Failed to set Telegram webhook:", response.data);
        return false;
      }
    } catch (error: any) {
      if (error.response?.data?.description) {
        console.error(
          "Telegram webhook error:",
          error.response.data.description
        );
      } else {
        console.error("Error setting Telegram webhook:", error.message);
      }
      return false;
    }
  }

  public async getWebhookInfo(): Promise<any> {
    if (!this.botToken) {
      console.warn("Telegram bot token not configured");
      return null;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/getWebhookInfo`);
      return response.data;
    } catch (error) {
      console.error("Error getting webhook info:", error);
      return null;
    }
  }
}

export const telegramHelper = new TelegramHelper();
