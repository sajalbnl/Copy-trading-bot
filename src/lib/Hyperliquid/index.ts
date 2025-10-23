import axios from "axios";
import chalk from "chalk";
import { Wallet } from "ethers";
import WebSocket from "ws";
import config from "../../config";
import { hyperliquidConsumer } from "../../services";
import { IHyperliquidPerpAccountSummary } from "../../types";

class HyperliquidConnection {
  private ws: WebSocket;
  private isReady: boolean;

  public async init() {
    this.initWebSocket();
  }

  private async initWebSocket() {
    this.ws = new WebSocket(config.hyperliquid.wsUrl);

    this.ws.on("open", () => {
      console.log(chalk.green("Hyperliquid Websocket connected"));
      this.isReady = true;
    });
    this.ws.on("message", this.handleMessage);
    this.ws.on("error", (error) => {
      console.log(chalk.red("Hyperliquid Websocket error"), error);
    });
    this.ws.on("close", (code: number) => {
      console.log(chalk.red("Hyperliquid Websocket closed"), code);
      this.initWebSocket();
    });

    setInterval(() => this.handlePing(), 10000);
  }

  public async subscribeUser(address: string) {
    while (!this.isReady) {
      await new Promise((res, rej) => setTimeout(res, 1000));
    }

    this.subscribeWebData2(address);
    this.subscribeUserFills(address);
  }

  public async subscribeUserFills(address: string) {
    this.ws.send(
      JSON.stringify({
        method: "subscribe",
        subscription: { type: "userFills", user: address },
      })
    );
  }

  public async subscribeWebData2(address: string) {
    this.ws.send(
      JSON.stringify({
        method: "subscribe",
        subscription: { type: "webData2", user: address },
      })
    );
  }

  private async handleMessage(data: any) {
    const message = JSON.parse(data.toString());
    if (message.channel === "webData2") {
      hyperliquidConsumer.handleWebData2Channel(message.data);
    }
    if (message.channel === "userFills") {
      hyperliquidConsumer.handleUserFillsChannel(message.data);
    }
  }

  private async handlePing() {
    this.ws.send(JSON.stringify({ method: "ping" }));
  }

  public async fetchUserPerpAccountSummary(
    address: string
  ): Promise<IHyperliquidPerpAccountSummary> {
    const res = await axios.post(config.hyperliquid.apiUrl, {
      type: "clearinghouseState",
      user: address,
    });
    return res.data;
  }

  public async placeTrade(
    wallet: Wallet,
    coin: string,
    size: string,
    price: string,
    isLong: boolean
  ) {
    const order = {
      coin,
      size,
      price,
      side: isLong ? "B" : "S",
      timestamp: Date.now(),
    };

    const signature = await this.signOrder(wallet, order);

    const response = await axios.post(`${config.hyperliquid.apiUrl}/order`, {
      order,
      signature,
      address: wallet.address,
    });

    return response.data;
  }

  private async signOrder(wallet: Wallet, order: any) {
    // Implementation of order signing logic according to HyperLiquid's requirements
    // This is a placeholder - you'll need to implement the actual signing logic
    const orderHash = ""; // Calculate order hash according to HyperLiquid specs
    return wallet.signMessage(orderHash);
  }
}

export const hyperliquidConnection = new HyperliquidConnection();
