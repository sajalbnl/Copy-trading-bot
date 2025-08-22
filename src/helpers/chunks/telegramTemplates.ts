export const telegramTemplates = {
  welcome: `
🤖 <b>Welcome to HyperSignal Bot!</b>

I’ll help you track your Hyperliquid positions so you don’t get rekt:
• 🚨 Liquidation warnings (avoid getting sent to Valhalla)
• 📈 Position opens
• 📊 Position updates
• ❌ Position closes

<b>Available commands:</b>
• /link - Add an address to track
• /status - View your tracked addresses
• /unlink - Remove all addresses
• /help - Show all commands

👉 <b>To get started:</b> Send /link and ape in with your wallet.
  `.trim(),

  help: `
🤖 <b>HyperSignal Bot Help</b>

<b>Commands:</b>
• /start - Start the bot and show main menu
• /help - Show this help message
• /status - Check your currently tracked addresses
• /link - Link a new address to track
• /unlink - Remove all your subscriptions

<b>How it works:</b>
1. Use /link to add wallet addresses you want to track
2. I'll monitor those addresses and send you alerts for:
   • 🚨 Liquidation warnings
   • 📈 Position opens
   • 📊 Position updates
   • ❌ Position closes
3. Use /status to check your tracked addresses anytime
4. You can track multiple addresses

<b>Features:</b>
• Track any address (no ownership verification required)
• Multiple users can track the same address
• Receive comprehensive alerts for all tracked addresses
• Easy management with /status and /unlink commands

<b>Note:</b> Use /link command to add addresses - no need to send addresses directly!
  `.trim(),

  status: (addresses: string[]) => {
    if (addresses.length === 0) {
      return `
📋 <b>Your Tracking Dashboard</b>

❌ <b>No addresses linked</b>

You're not tracking any addresses yet.

<b>To get started:</b>
• Use /link to add your first address
• Use /help to see all available commands

<i>Once you add addresses, you'll receive alerts for:
• 🚨 Liquidation warnings
• 📈 Position opens  
• 📊 Position updates
• ❌ Position closes</i>
      `.trim();
    }

    const addressesList = addresses
      .map((addr, i) => `${i + 1}. <code>${addr}</code>`)
      .join("\n");

    return `
📋 <b>Your Tracking Dashboard</b>

✅ <b>Currently Tracking:</b> ${addresses.length} address(es)

<b>Tracked Addresses:</b>
${addressesList}

<b>You'll receive alerts for:</b>
• 🚨 Liquidation warnings
• 📈 Position opens
• 📊 Position updates  
• ❌ Position closes

<b>Commands:</b>
• /link - Add another address
• /unlink - Remove all addresses
• /help - Show all commands
    `.trim();
  },

  subscriptionSuccess: (address: string) =>
    `
✅ <b>Address Linked Successfully!</b>

<b>Wallet Address:</b> <code>${address}</code>

You will now receive alerts for this address:
• 🚨 Liquidation warnings
• 📈 Position opens
• 📊 Position updates
• ❌ Position closes

<b>Commands:</b>
• /status - Check your tracked addresses
• /link - Add another address
• /unlink - Remove all addresses
• /help - Show all commands
  `.trim(),

  alreadySubscribed: "ℹ️ You are already tracking this address.",

  unlinkSuccess: (count: number) =>
    `✅ All ${count} address(es) unlinked successfully. You will no longer receive alerts.`,

  noAddressesLinked: "❌ No addresses were linked to this chat.",

  invalidAddress:
    "❌ Invalid Ethereum address. Please provide a valid address starting with 0x...",

  unknownCommand: "❌ Unknown command. Use /help to see available commands.",

  genericError: "❌ An error occurred. Please try again.",

  statusError: "❌ Error checking status. Please try again.",

  unlinkError: "❌ Error unlinking addresses. Please try again.",

  subscriptionError: "❌ Error linking address. Please try again.",

  linkPrompt: `
🔗 <b>Link New Address</b>

Please send me the wallet address (0x...) you want to track.

<b>What you'll receive:</b>
• 🚨 Liquidation warnings
• 📈 Position opens
• 📊 Position updates
• ❌ Position closes

<i>Send the address now, or use /cancel to go back.</i>
  `.trim(),

  linkCancelled: "❌ Address linking cancelled.",

  defaultMessage:
    "Use /link to add wallet addresses to track, or use /help for available commands.",

  liquidationAlert: (
    userAddress: string,
    position: {
      coin: string;
      size: string;
      entryPrice: string;
    },
    context: {
      currentPrice: number;
      liquidationPrice: number;
      entryPrice: number;
      bufferConsumedPercent: number;
      priceBuffer: number;
      isLong: boolean;
    }
  ) => {
    const direction = context.isLong ? "LONG" : "SHORT";
    const size = parseFloat(position.size);
    const entryPrice = parseFloat(position.entryPrice);

    return `
🚨 <b>LIQUIDATION WARNING</b> 🚨

<b>User:</b> <code>${userAddress}</code>
<b>Position:</b> ${direction} ${position.coin}
<b>Size:</b> ${size.toFixed(4)}
<b>Entry:</b> $${entryPrice.toFixed(2)}
<b>Current:</b> $${context.currentPrice.toFixed(2)}
<b>Liq. Price:</b> $${context.liquidationPrice.toFixed(2)}

⚠️ <b>This position is about to get rekt!</b>
<i>Add margin or pray to the trading gods 🙏</i>
`.trim();
  },

  positionOpen: (
    userAddress: string,
    position: {
      coin: string;
      size: string;
      entryPrice: string;
    }
  ) => {
    const direction = parseFloat(position.size) > 0 ? "LONG" : "SHORT";
    const size = parseFloat(position.size);
    const entryPrice = parseFloat(position.entryPrice);

    return `
📈 <b>POSITION OPENED</b>

<b>User:</b> <code>${userAddress}</code>
<b>Position:</b> ${direction} ${position.coin}
<b>Size:</b> ${Math.abs(size).toFixed(4)}
<b>Entry Price:</b> $${entryPrice.toFixed(4)}

<i>New position has been opened.</i>
    `.trim();
  },

  positionUpdate: (
    userAddress: string,
    position: {
      coin: string;
      size: string;
      entryPrice: string;
    },
    changes: {
      sizeChange: string;
      entryPriceChange: string;
      closedPnl?: number;
      action?: string;
    }
  ) => {
    const direction = parseFloat(position.size) > 0 ? "LONG" : "SHORT";
    const size = parseFloat(position.size);
    const entryPrice = parseFloat(position.entryPrice);
    const sizeChange = parseFloat(changes.sizeChange);
    const entryPriceChange = parseFloat(changes.entryPriceChange);

    let pnlText = "";
    if (changes.closedPnl !== undefined) {
      const pnlEmoji = changes.closedPnl >= 0 ? "🟢" : "🔴";
      const pnlSign = changes.closedPnl >= 0 ? "+" : "";
      pnlText = `\n<b>PnL:</b> ${pnlEmoji} ${pnlSign}$${changes.closedPnl.toFixed(
        4
      )}`;
    }

    let actionText = "";
    if (changes.action) {
      actionText = `\n<b>Action:</b> ${changes.action}`;
    }

    return `
📊 <b>POSITION UPDATED</b>

<b>User:</b> <code>${userAddress}</code>
<b>Position:</b> ${direction} ${position.coin}
<b>New Size:</b> ${Math.abs(size).toFixed(4)} ${
      sizeChange > 0
        ? `(+${sizeChange.toFixed(4)})`
        : `(${sizeChange.toFixed(4)})`
    }
<b>New Entry Price:</b> $${entryPrice.toFixed(4)} ${
      entryPriceChange > 0
        ? `(+$${entryPriceChange.toFixed(4)})`
        : `(-$${Math.abs(entryPriceChange).toFixed(4)})`
    }${pnlText}${actionText}

<i>Position has been modified.</i>
    `.trim();
  },

  positionClose: (
    userAddress: string,
    position: {
      coin: string;
      size: string;
      entryPrice: string;
    },
    closedPnl?: number
  ) => {
    const direction = parseFloat(position.size) > 0 ? "LONG" : "SHORT";
    const size = parseFloat(position.size);
    const entryPrice = parseFloat(position.entryPrice);

    let pnlText = "";
    if (closedPnl !== undefined) {
      const pnlEmoji = closedPnl >= 0 ? "🟢" : "🔴";
      const pnlSign = closedPnl >= 0 ? "+" : "";
      pnlText = `\n<b>PnL:</b> ${pnlEmoji} ${pnlSign}$${closedPnl.toFixed(4)}`;
    }

    return `
❌ <b>POSITION CLOSED</b>

<b>User:</b> <code>${userAddress}</code>
<b>Position:</b> ${direction} ${position.coin}
<b>Size:</b> ${size.toFixed(4)}
<b>Entry:</b> $${entryPrice.toFixed(2)}${pnlText}

<i>${
      direction === "LONG"
        ? "Hopefully not top-ticked 🤞"
        : "Covered before rekt, nice."
    }</i>
    `.trim();
  },

  priceAlert: (coin: string, changePercent: number, currentPrice: number) => {
    const direction = changePercent > 0 ? "📈 Pump Alert!" : "📉 Dump Alert!";
    return `
${direction}

<b>${coin}</b> moved ${changePercent > 0 ? "+" : ""}${changePercent.toFixed(
      2
    )}% 
Current Price: $${currentPrice.toFixed(2)}

<i>${changePercent > 0 ? "Up only vibes 🚀" : "Brace for impact 💀"}</i>
    `.trim();
  },

  whaleAlert: (
    action: "bought" | "sold" | "deposited" | "withdrew",
    coin: string,
    amountUSD: number,
    amountCoin: number,
    whaleAddress: string
  ) => {
    const emoji =
      action === "bought"
        ? "🐋🟢"
        : action === "sold"
        ? "🐋🔴"
        : action === "deposited"
        ? "🏦"
        : "💸";

    return `
${emoji} <b>Whale Alert!</b>

Address: <code>${whaleAddress}</code>
Action: ${action.toUpperCase()}
Coin: ${coin}
Amount: ${amountCoin.toFixed(2)} ${coin} (~$${amountUSD.toLocaleString()})

<i>${
      action === "bought"
        ? "Whale loading up, bullish vibes 🌊"
        : action === "sold"
        ? "Dump it on the plebs 😭"
        : action === "deposited"
        ? "Possible sell pressure incoming 👀"
        : "Whale withdrew, bullish signal? 🐳"
    }</i>
    `.trim();
  },

  testMessage: `
🤖 <b>HyperSignal Bot Test</b>

This is a test message to verify the Telegram integration is working correctly.

<i>If you receive this message, the bot is properly configured!</i>
  `.trim(),
};
