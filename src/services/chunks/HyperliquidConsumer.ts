import { ethers } from "ethers";
import { IHyperliquidWebData2 } from "../../types";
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
}

export const hyperliquidConsumer = new HyperliquidConsumer();
