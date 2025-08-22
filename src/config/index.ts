import dotenv from "dotenv";

dotenv.config();

const config = {
  baseUrl: process.env.BASE_URL || "http://localhost:3000",
  port: process.env.PORT || 3000,
  env: process.env.NODE_ENV,

  redis: {
    host: process.env.REDIS_HOST,
    port: +process.env.REDIS_PORT,
    password: process.env.REDIS_PASSWORD,
  },

  db: {
    writerHost: process.env.DB_HOST_WRITER || process.env.DB_HOST,
    readerHost: process.env.DB_HOST_READER || process.env.DB_HOST,
    port: +process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },

  hyperliquid: {
    wsUrl: process.env.HYPERLIQUID_WS_URL || "wss://api.hyperliquid.xyz/ws",
    apiUrl:
      process.env.HYPERLIQUID_API_URL || "https://api.hyperliquid.xyz/info",
  },

  telegram: {
    baseUrl: process.env.TELEGRAM_BASE_URL || "https://api.telegram.org",
    botToken: process.env.TELEGRAM_BOT_TOKEN,
  },

  jwtSecret: process.env.JWT_SECRET,
  aesEncKey: process.env.AES_ENC_KEY,
};

export default config;
