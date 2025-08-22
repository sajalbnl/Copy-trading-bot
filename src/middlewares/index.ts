import { NextFunction, Request, Response, Express } from "express";

async function apiRequest(req: Request, res: Response, next: NextFunction) {
  req.reqParams = {
    ...req.query,
    ...req.params,
    ...req.body,
  };

  next();
}

export async function setupMiddlewares(app: Express) {
  app.use(apiRequest);
}
