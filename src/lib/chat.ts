// The web chat model: the configured provider's Day 6 default, or CHAT_MODEL.

import { anthropic as anthropicModel } from "@ai-sdk/anthropic";
import { openai as openaiModel } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

import { getChatModelId, getChatProvider } from "@/lib/config";
import { ANTHROPIC_MODELS, OPENAI_MODELS, defaultModel } from "@/lib/providers";

export function chatModel(): LanguageModel {
  const provider = getChatProvider();
  const models = provider === "openai" ? OPENAI_MODELS : ANTHROPIC_MODELS;
  const modelId = getChatModelId() ?? defaultModel(models).id;

  return provider === "openai" ? openaiModel(modelId) : anthropicModel(modelId);
}
