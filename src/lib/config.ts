// The only module that reads process.env. Import config from here elsewhere.

export interface AppConfig {
  env: string;
  commit: string;
  version: string;
  region: string;
}

export function getAppConfig(): AppConfig {
  // Vercel sets the VERCEL_* variables. The fallbacks cover a local machine.
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "local";

  return {
    env:
      process.env.APP_ENV ||
      process.env.VERCEL_ENV ||
      process.env.NODE_ENV ||
      "development",
    commit,
    version: process.env.APP_VERSION || commit,
    region: process.env.VERCEL_REGION || "local",
  };
}

export function getDatabaseUrl(): string | undefined {
  const url = process.env.DATABASE_URL?.trim();
  return url ? url : undefined;
}

export function getPosthogKey(): string | undefined {
  const key = process.env.POSTHOG_KEY?.trim();
  return key ? key : undefined;
}

export function getPosthogProjectId(): string | undefined {
  const id = process.env.POSTHOG_PROJECT_ID?.trim();
  return id ? id : undefined;
}

export function getPosthogPersonalKey(): string | undefined {
  const key = process.env.POSTHOG_PERSONAL_KEY?.trim();
  return key ? key : undefined;
}

export function getAnthropicApiKey(): string | undefined {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  return key ? key : undefined;
}

export function getOpenAiApiKey(): string | undefined {
  const key = process.env.OPENAI_API_KEY?.trim();
  return key ? key : undefined;
}

export function getBraveSearchKey(): string | undefined {
  const key = process.env.BRAVE_SEARCH_KEY?.trim();
  return key ? key : undefined;
}
