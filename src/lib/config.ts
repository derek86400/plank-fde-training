// The only module that reads process.env. Import config from here elsewhere.

export interface AppConfig {
  env: string;
  version: string;
  region: string;
}

export function getAppConfig(): AppConfig {
  return {
    env: process.env.APP_ENV || process.env.NODE_ENV || "development",
    version:
      process.env.APP_VERSION ||
      process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ||
      "local",
    region: process.env.VERCEL_REGION || "local",
  };
}
