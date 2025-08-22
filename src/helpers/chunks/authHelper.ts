import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../../config";
import { DOMAIN, timeInMillis } from "../../constants";
import { UnauthorizedError } from "../../errors";
import { Crypto } from "../../lib/Crypto";
import { userService } from "../../services";
import {
  COOKIE_SETTINGS,
  ENCRYPTED_DATA,
  IUser,
  JWT_PAYLOAD,
  VERIFY_TOKEN_PARAMS,
} from "../../types";

const jwtSecret = config.jwtSecret;
const ACCESS_TOKEN_EXPIRATION = timeInMillis.oneDay;
const REFRESH_TOKEN_EXPIRATION = timeInMillis.oneDay * 7;

export const setTokenCookies = (
  req: Request,
  res: Response,
  user: IUser
): void => {
  const accessToken = _getJwtToken(user, ACCESS_TOKEN_EXPIRATION);
  const refreshToken = _getRefreshToken(user);
  res.cookie(
    "auth",
    accessToken,
    _cookieSettings(req, ACCESS_TOKEN_EXPIRATION)
  );
  res.cookie(
    "ref",
    refreshToken,
    _cookieSettings(req, REFRESH_TOKEN_EXPIRATION)
  );
};

export const getUserFromAuthOrRefToken = async (
  req: Request,
  res: Response
): Promise<IUser> => {
  const authToken = req?.cookies?.auth;
  const refToken = req?.cookies?.ref;

  if (authToken) return _verifyAndInitUser(authToken);
  if (refToken) {
    const { user } = await refreshToken(req, res);
    return user;
  }
  throw new UnauthorizedError("Invalid token or Token expired");
};

export const verifyToken = async ({
  token,
}: VERIFY_TOKEN_PARAMS): Promise<any> => {
  return new Promise((resolve, reject) =>
    jwt.verify(token, jwtSecret, (err, payload) =>
      err ? reject(err) : resolve(payload)
    )
  );
};

export const refreshToken = async (
  req: Request,
  res: Response
): Promise<{ user: IUser; accessToken: string }> => {
  const refreshToken = req.cookies["ref"];
  if (!refreshToken) throw new UnauthorizedError("Invalid token");

  const { user, accessToken } = await _refreshAccessToken(refreshToken);
  res.cookie(
    "auth",
    accessToken,
    _cookieSettings(req, ACCESS_TOKEN_EXPIRATION)
  );
  return { user, accessToken };
};

const _getJwtToken = (payload: JWT_PAYLOAD, expiresIn: number): string => {
  delete payload.iat;
  delete payload.exp;
  return jwt.sign(payload, jwtSecret, { expiresIn });
};

export const _getRefreshToken = (user: IUser): string => {
  const payload = _encryptData(user);
  return _getJwtToken(payload, REFRESH_TOKEN_EXPIRATION);
};

export const _encryptData = (
  user: IUser,
  masterKey = config.aesEncKey
): ENCRYPTED_DATA => {
  if (!masterKey) throw new Error("Master key is required for encryption");
  return Crypto.encrypt(JSON.stringify(user), masterKey);
};

const _refreshAccessToken = async (
  refreshToken: string
): Promise<{ user: IUser; accessToken: string }> => {
  const payload = JSON.parse(await _decryptAndVerifyToken(refreshToken));
  if (!payload.address) throw new UnauthorizedError("refresh token invalid");
  const user = await userService.getUserByAddress(payload.address);
  const accessToken = _getJwtToken(user, ACCESS_TOKEN_EXPIRATION);
  return { user, accessToken };
};

export const _decryptAndVerifyToken = async (token: string): Promise<any> => {
  const payloadEnc = await verifyToken({ token });
  return Crypto.decrypt(payloadEnc, process.env.AES_ENC_KEY || "");
};

const _cookieSettings = (req: Request, expiresIn: number): COOKIE_SETTINGS => {
  if (config.env === "local") return { maxAge: expiresIn };

  return {
    httpOnly: true,
    secure: true,
    maxAge: expiresIn,
    sameSite: "none",
    domain: DOMAIN,
  };
};

const _verifyAndInitUser = async (token: string): Promise<IUser> => {
  const user = await verifyToken({ token });
  return user as IUser;
};
