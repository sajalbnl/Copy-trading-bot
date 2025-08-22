import { Request, Response } from "express";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../../../errors";
import { userService } from "../../../services";
import { ApiAuthLevel, IUser, UserRole } from "../../../types";
import { getUserFromAuthOrRefToken } from "../authHelper";

type ControllerProcessOptions = {
  req: CustomRequest;
  res: Response;
  authLevel?: ApiAuthLevel;
};

interface CustomRequest extends Request {
  user?: IUser;
}

export async function controllerProcess(
  { req, res, authLevel = ApiAuthLevel.STANDARD }: ControllerProcessOptions,
  taskFunction: (
    req: CustomRequest,
    onSuccess: (message: string, data?: any) => void
  ) => Promise<void>
) {
  try {
    let user: IUser = null;
    let userFromAuth: IUser = null;

    try {
      userFromAuth = await getUserFromAuthOrRefToken(req, res);
      user = await userService.getUserByAddress(userFromAuth.address);
    } catch (e) {
      // no-op
    }

    if (authLevel !== ApiAuthLevel.NO_AUTH) {
      const hasSufficientRole = validateRole(authLevel, user?.role);
      if (!hasSufficientRole) {
        throw new ForbiddenError(`${authLevel} role required`);
      }
    }

    req.user = user;
    await taskFunction(req, (message, data) => {
      if (data) {
        res.status(200).json({ message, data });
      } else {
        res.status(200).json({ message });
      }
    });
  } catch (error) {
    if (error instanceof BadRequestError) {
      res.status(400).json({ message: error.message });
    } else if (error instanceof UnauthorizedError) {
      res.status(401).json({ message: error.message });
    } else if (error instanceof ForbiddenError) {
      res.status(403).json({ message: error.message });
    } else if (error instanceof NotFoundError) {
      res.status(404).json({ message: error.message });
    } else {
      console.error(error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
}

const validateRole = (
  requiredRole: ApiAuthLevel,
  userRole: UserRole
): boolean => {
  switch (requiredRole) {
    case ApiAuthLevel.NO_AUTH:
      return true;

    case ApiAuthLevel.STANDARD:
      return new Set([UserRole.STANDARD, UserRole.ADMIN]).has(userRole);

    case ApiAuthLevel.ADMIN:
      return new Set([UserRole.ADMIN]).has(userRole);

    default:
      return false;
  }
};
