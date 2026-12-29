import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { HttpError } from './errorHandler';

// For router.param(): runs before the handlers of every route that has the parameter
export function validateObjectId(
  _req: Request,
  _res: Response,
  next: NextFunction,
  value: string,
  name: string
) {
  next(Types.ObjectId.isValid(value) ? undefined : new HttpError(400, `Invalid ${name}`));
}
