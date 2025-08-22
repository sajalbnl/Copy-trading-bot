import * as crypto from "crypto";

// Define the transaction hash type
export type ITransactionHash = {
  from: string;
  to: string;
};

class Crypto {
  // Function to generate hash for transactions in the array
  public static generateHash = (transactions: ITransactionHash[]): Buffer => {
    const hash = crypto.createHash("sha256");
    hash.update(JSON.stringify(transactions)); // Converting transaction object to a string
    return hash.digest();
  };

  // Function to encrypt data using AES-256-CBC
  public static encrypt = (
    data: string,
    masterKey: string
  ): { iv: string; data: string } => {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(
      "aes-256-cbc",
      Buffer.from(masterKey, "utf-8"),
      iv
    );

    let encryptedData = cipher.update(data, "utf8", "hex");
    encryptedData += cipher.final("hex");

    return { iv: iv.toString("hex"), data: encryptedData };
  };

  // Function to decrypt data using AES-256-CBC
  public static decrypt = (
    encryptedData: { iv: string; data: string },
    masterKey: string
  ): string => {
    const iv = Buffer.from(encryptedData.iv, "hex");
    const decipher = crypto.createDecipheriv(
      "aes-256-cbc",
      Buffer.from(masterKey, "utf-8"),
      iv
    );

    let decrypted = decipher.update(encryptedData.data, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  };

  // Function to generate a random string (e.g., for tokens, salts, etc.)
  public static generateRandomString = (length: number): string => {
    return crypto.randomBytes(length).toString("hex");
  };

  // Function to sign data using HMAC with SHA-256
  public static signData = (data: string, secretKey: string): string => {
    const hmac = crypto.createHmac("sha256", secretKey);
    hmac.update(data);
    return hmac.digest("hex");
  };

  // Function to verify a signed message with HMAC
  public static verifySignedData = (
    data: string,
    secretKey: string,
    signature: string
  ): boolean => {
    const expectedSignature = Crypto.signData(data, secretKey);
    return expectedSignature === signature;
  };

  // Function to generate a public/private key pair (RSA)
  public static generateKeyPair = (): {
    publicKey: string;
    privateKey: string;
  } => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: {
        type: "spki",
        format: "pem",
      },
      privateKeyEncoding: {
        type: "pkcs8",
        format: "pem",
      },
    });
    return { publicKey, privateKey };
  };

  // Function to encrypt data using RSA public key
  public static rsaEncrypt = (data: string, publicKey: string): string => {
    return crypto
      .publicEncrypt(publicKey, Buffer.from(data))
      .toString("base64");
  };

  // Function to decrypt data using RSA private key
  public static rsaDecrypt = (
    encryptedData: string,
    privateKey: string
  ): string => {
    const buffer = Buffer.from(encryptedData, "base64");
    return crypto.privateDecrypt(privateKey, buffer).toString("utf8");
  };
}

export { Crypto };
