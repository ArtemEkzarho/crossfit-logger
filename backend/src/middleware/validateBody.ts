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

// The date inputs send YYYY-MM-DD, or an empty string when cleared
export const optionalDate = z
  .union([z.iso.date(), z.iso.datetime(), z.literal('')], { error: 'Invalid date' })
  .optional()
  .transform((value) => (value ? new Date(value) : undefined));
