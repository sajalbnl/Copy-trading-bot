import chalk from "chalk";
import { Pool } from "pg";
import config from "../../config";
import { QueryType } from "../../types";

class DbService {
  private readonly writerClient: Pool;
  private readonly readerClient: Pool;

  constructor() {
    // Initialize the writer client
    this.writerClient = new Pool({
      host: config.db.writerHost, // Updated for writer endpoint
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
    });

    // Initialize the reader client
    this.readerClient = new Pool({
      host: config.db.readerHost || config.db.writerHost, // Fallback to writer if no reader
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
    });
  }

  public async init() {
    try {
      // Connect to the writer database
      await this.writerClient.connect();
      console.log(chalk.green("Writer database connection established"));

      // Connect to the reader database
      await this.readerClient.connect();
      console.log(chalk.green("Reader database connection established"));
    } catch (err) {
      console.error(chalk.red("Fatal: Database connection failed", err));
      process.exit(1);
    }
  }

  public async query(
    query: string,
    queryType: QueryType,
    values = []
  ): Promise<any[]> {
    let client: Pool;

    switch (queryType) {
      case QueryType.SELECT:
        client = this.readerClient;
        break;

      case QueryType.INSERT:
      case QueryType.UPDATE:
      case QueryType.DELETE:
      case QueryType.CREATE:
      case QueryType.FORCED_WRITE:
        client = this.writerClient;
        break;

      default:
        throw new Error("Invalid query type");
    }

    const result = await client.query(query, values);
    return result.rows;
  }

  public async createTransaction(): Promise<Transaction> {
    const transaction = new Transaction(this.writerClient);
    return transaction;
  }

  public async executeTransactionalQueries(queries: string[]) {
    const transaction = await this.createTransaction();
    try {
      await transaction.begin();
      for (const query of queries) {
        await transaction.query(query);
      }
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
}

const db = new DbService();
export { db };

class Transaction {
  private client: Pool;
  private inTransaction = false;

  constructor(client: Pool) {
    this.client = client;
  }

  public async begin() {
    if (this.inTransaction) throw new Error("Transaction already started");
    await this.client.query("BEGIN");
    this.inTransaction = true;
  }

  public async query(query: string, values: any[] = []) {
    if (!this.inTransaction)
      throw new Error("Transaction not started. Call begin() first.");
    return this.client.query(query, values);
  }

  public async commit() {
    if (!this.inTransaction) throw new Error("No transaction to commit");
    await this.client.query("COMMIT");
    this.inTransaction = false;
  }

  public async rollback() {
    if (!this.inTransaction) throw new Error("No transaction to rollback");
    await this.client.query("ROLLBACK");
    this.inTransaction = false;
  }
}
