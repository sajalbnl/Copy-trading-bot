export interface ITelegramMessage {
  chat_id: string;
  text: string;
  parse_mode?: "HTML" | "Markdown";
  reply_markup?: {
    inline_keyboard?: Array<
      Array<{
        text: string;
        callback_data: string;
      }>
    >;
  };
}

export interface ITelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from: {
      id: number;
      username?: string;
      first_name?: string;
    };
    chat: {
      id: number;
      type: string;
    };
    text?: string;
    date: number;
  };
  callback_query?: {
    id: string;
    from: {
      id: number;
      username?: string;
      first_name?: string;
    };
    message: {
      message_id: number;
      chat: {
        id: number;
        type: string;
      };
      text: string;
      date: number;
    };
    data: string;
  };
}

export interface ITelegramPosition {
  coin: string;
  size: string;
  entryPrice: string;
}

export interface ITelegramLiquidationContext {
  currentPrice: number;
  liquidationPrice: number;
  entryPrice: number;
  bufferConsumedPercent: number;
  priceBuffer: number;
  isLong: boolean;
}

export interface ITelegramUserInfo {
  username?: string;
  firstName?: string;
  lastName?: string;
}

// User interaction states
export enum TelegramUserState {
  IDLE = "IDLE",
  WAITING_FOR_ADDRESS = "WAITING_FOR_ADDRESS",
}
