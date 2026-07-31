type Environment = Record<string, string | undefined>;

export function validateEnvironment(input: Environment) {
  const environment: Environment = {
    ...input,
    NODE_ENV: input.NODE_ENV || 'development',
    PORT: input.PORT || '3000',
    ACCESS_TOKEN_TTL: input.ACCESS_TOKEN_TTL || '15m',
    REFRESH_TOKEN_DAYS: input.REFRESH_TOKEN_DAYS || '30',
    COOKIE_SECURE: input.COOKIE_SECURE || 'false',
    CORS_ORIGINS:
      input.CORS_ORIGINS ||
      'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4174,http://127.0.0.1:4174',
  };

  for (const key of ['DATABASE_URL', 'JWT_ACCESS_SECRET']) {
    if (!environment[key]) throw new Error(`Missing required environment variable: ${key}`);
  }

  if ((environment.JWT_ACCESS_SECRET?.length || 0) < 32) {
    throw new Error('JWT_ACCESS_SECRET must contain at least 32 characters');
  }

  const port = Number(environment.PORT);
  const refreshDays = Number(environment.REFRESH_TOKEN_DAYS);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid port');
  if (!Number.isInteger(refreshDays) || refreshDays < 1) throw new Error('REFRESH_TOKEN_DAYS must be positive');

  return environment;
}
