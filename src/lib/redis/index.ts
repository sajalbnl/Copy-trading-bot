import chalk from "chalk";
import { createClient } from "redis";
import config from "../../config";

type DataTypes = "string" | "json";

class RedisClient {
  private client: ReturnType<typeof createClient>;

  constructor() {
    const options = {
      socket: {
        host: config.redis.host,
        port: config.redis.port,
        tls: config.env === "local" ? false : true,
        connectTimeout: 30000,
        retryStrategy: (times: number) => {
          const delay = Math.min(times * 50, 2000);
          console.log(`Retry attempt ${times} - waiting for ${delay}ms`);
          return delay;
        },
      },
      password: config.redis.password,
    };

    this.client = createClient(options);

    this.client.on("error", (err) => {
      console.error(chalk.red("Redis error ❌"), err);
    });

    this.client.on("connect", () => {
      console.log(chalk.green("Redis connected ✅"));
    });

    this.client.connect();
  }

  public async set(
    key: string,
    value: any,
    type: DataTypes = "string",
    expiry?: number
  ) {
    try {
      if (type === "json") {
        value = JSON.stringify(value);
      }

      await this.client.set(key, value);

      if (+expiry) {
        await this.client.expire(key, +expiry);
      }
    } catch (error) {
      console.error(chalk.red("Redis error"), error);
    }
  }

  public async get(key: string, type: DataTypes = "string") {
    try {
      const value = await this.client.get(key);

      if (type === "json") {
        return JSON.parse(value);
      }

      return value;
    } catch (error) {
      console.error(chalk.red("Redis error"), error);
      return null;
    }
  }

  public async delete(key: string) {
    try {
      await this.client.del(key);
      chalk.green(`Deleted ${key}`);
    } catch (error) {
      console.error(chalk.red("Redis error"), error);
    }
  }

  public async deleteWithPrefix(prefix: string) {
    try {
      for await (const key of this.client.scanIterator({
        MATCH: `${prefix}*`,
      })) {
        this.delete(key);
      }
    } catch (error) {
      console.error(chalk.red("Redis error"), error);
    }
  }
}

const redisClient = new RedisClient();
export { redisClient };
