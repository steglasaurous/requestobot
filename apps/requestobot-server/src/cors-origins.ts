export const DEFAULT_CORS_ORIGINS = [
  'http://localhost:4200',
  'http://localhost:4000',
  'https://requestobot.steglasaurous.com',
  'https://requestobot-dev.steglasaurous.com',
  'https://requestobot-dev-static.steglasaurous.com',
];

export function parseCorsOrigins(configuredOrigins?: string): string[] {
  if (!configuredOrigins || configuredOrigins.trim() === '') {
    return DEFAULT_CORS_ORIGINS;
  }

  return configuredOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export function isAllowedCorsOrigin(
  origin: string | undefined,
  allowedOrigins: string[]
): boolean {
  // Non-browser clients such as Electron, curl, and same-origin requests omit Origin.
  if (!origin) {
    return true;
  }

  return allowedOrigins.includes(origin);
}
