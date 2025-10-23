# Copilot Instructions for backend-server

## Project Overview
This is a TypeScript-based backend server that integrates with HyperLiquid trading platform and Telegram for position monitoring and alerts. The server watches trading positions and sends notifications through Telegram when specific events occur.

## Key Architecture Components

### Core Services
- `Watcher` (`src/services/chunks/Watcher.ts`): Central service that monitors positions and manages state
- `HyperliquidConsumer` (`src/services/chunks/HyperliquidConsumer.ts`): Handles WebSocket data from HyperLiquid
- `TelegramSubscriptionService`: Manages user subscriptions for Telegram notifications

### Data Flow
1. WebSocket connections receive trading data from HyperLiquid
2. Watcher service processes position updates and fills
3. Telegram notifications are sent based on position events (open, close, updates, liquidation risks)

## Development Workflow

### Setup and Running
```bash
# Install dependencies
npm install

# Development mode with hot reload
npm run dev

# Production build
npm run build
npm start
```

### Project Structure Patterns
- Main service logic in `src/services/chunks/`
- Route handlers in `src/controllers/chunks/`
- Type definitions in `src/types/chunks/`
- Database queries in `src/services/queries/chunks/`

## Key Conventions

### State Management
- In-memory state maintained in `Watcher` service using Maps
- Position updates trigger notification checks
- Liquidation risks tracked with 90% threshold

### Error Handling
- Services use try-catch blocks with detailed error logging
- Telegram notification failures are logged but don't block operation
- WebSocket reconnection handled automatically

### Integration Points
1. HyperLiquid WebSocket API
   - Position updates via `webData2` channel
   - Trade fills via `userFills` channel
2. Telegram Bot API
   - Webhook setup in `index.ts`
   - Commands configured on bot initialization
3. Redis for data caching
4. PostgreSQL for persistent storage

## Common Tasks
- Adding new position event handler: Extend `Watcher` service
- Creating new Telegram notification: Add method to `telegramHelper`
- Adding API endpoint: Create controller in appropriate chunk folder

## Configuration
Environment variables required:
- `PORT`: Server port
- `TELEGRAM_BOT_TOKEN`: Telegram bot authentication
- `BASE_URL`: Server's public URL for webhooks
- `REDIS_URL`: Redis connection string
- `DATABASE_URL`: PostgreSQL connection string