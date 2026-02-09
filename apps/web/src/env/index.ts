import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

export const env = createEnv({
  // Server-only envs
  server: {
    API_URL: z.string().url(),
    NCM_API: z.string().url(),
  },

  // Client-safe envs (must start with NEXT_PUBLIC_)
  client: {
    NEXT_PUBLIC_URL: z.string().url(),
  },

  // Required for Next.js (include all)
  runtimeEnv: {
    NEXT_PUBLIC_URL: process.env.NEXT_PUBLIC_URL,
    API_URL: process.env.API_URL,
    NCM_API: process.env.NCM_API,
  },
});
