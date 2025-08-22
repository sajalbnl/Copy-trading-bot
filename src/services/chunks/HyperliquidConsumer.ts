import { ethers } from "ethers";
import { IHyperliquidUserFills, IHyperliquidWebData2 } from "../../types";
import { watcher } from "./Watcher";

class HyperliquidConsumer {
  public async handleWebData2Channel(message: IHyperliquidWebData2) {
    // Update asset contexts for price data

    if (message.assetCtxs && message.assetCtxs.length > 0) {
      await watcher.updateAssetCtxs(
        message.assetCtxs,
        message.meta.universe,
        message.serverTime
      );
    }

    // Update user positions from clearinghouse state
    if (
      message.clearinghouseState &&
      message.clearinghouseState.assetPositions
    ) {
      const user = ethers.getAddress(message.user);
      const positions = message.clearinghouseState.assetPositions;
      await watcher.updateUserPositions(user, positions);
    }

    if (message.clearinghouseState) {
      await watcher.updateUserAccountSummary(
        ethers.getAddress(message.user),
        message.clearinghouseState,
        message?.spotState?.balances
      );
    }
  }

  public async handleUserFillsChannel(message: IHyperliquidUserFills) {
    if (message.isSnapshot) return;
    console.log(message);
    if (!message.fills || message.fills.length === 0) return;

    const user = ethers.getAddress(message.user);

    // Process fills to detect position changes
    await watcher.processUserFills(user, message.fills);
  }
}

export const hyperliquidConsumer = new HyperliquidConsumer();
