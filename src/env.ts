import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  AGENDI_BARBER_API: z.coerce.string().default('http://0.0.0.0'),
});

export const env = schema.parse(process.env);
