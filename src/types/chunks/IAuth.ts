import { UserRole } from "./IUser";

export enum ApiAuthLevel {
  NO_AUTH = "no-auth",
  STANDARD = UserRole.STANDARD,
  ADMIN = UserRole.ADMIN,
}

export interface JWT_PAYLOAD {
  [key: string]: any;
}

export interface ENCRYPTED_DATA {
  iv: string;
  data: string;
}

export interface COOKIE_SETTINGS {
  httpOnly?: boolean;
  secure?: boolean;
  maxAge?: number;
  sameSite?: "strict" | "lax" | "none";
  domain?: string;
}

export interface VERIFY_TOKEN_PARAMS {
  token: string;
}
