import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

// Replaces req.body with the parsed data, so handlers only see fields the schema allows
export function validateBody(schema: z.ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const error = result.error.issues
        .map(({ path, message }) => (path.length ? `${path.join('.')}: ${message}` : message))
        .join('; ');
      return res.status(400).json({ error });
    }

    req.body = result.data;
    next();
  };
}

export const optionalInt = (min: number, max: number) => z.number().int().min(min).max(max).optional();

// A calendar day (YYYY-MM-DD), stored as UTC midnight. Only the client knows the user's current day,
// so the server never fills it in.
export const calendarDate = z.iso
  .date({ error: 'Expected a date as YYYY-MM-DD' })
  .transform((value) => new Date(value));
