// The web chat model and tools. The model is the configured provider's Day 6
// default, or CHAT_MODEL. The tools are the Day 7 registry in the AI SDK shape.

import { anthropic as anthropicModel } from "@ai-sdk/anthropic";
import { openai as openaiModel } from "@ai-sdk/openai";
import { tool as aiTool, type LanguageModel, type ToolSet } from "ai";

import { getChatModelId, getChatProvider } from "@/lib/config";
import { ANTHROPIC_MODELS, OPENAI_MODELS, defaultModel } from "@/lib/providers";
import { tools, type Tool } from "@/lib/tools";

export function chatModel(): LanguageModel {
  const provider = getChatProvider();
  const models = provider === "openai" ? OPENAI_MODELS : ANTHROPIC_MODELS;
  const modelId = getChatModelId() ?? defaultModel(models).id;

  return provider === "openai" ? openaiModel(modelId) : anthropicModel(modelId);
}

export function chatTools(registry: readonly Tool[] = tools()): ToolSet {
  return Object.fromEntries(
    registry.map((definition) => [
      definition.name,
      aiTool({
        description: definition.description,
        inputSchema: definition.input,
        execute: (input) => definition.run(input),
      }),
    ]),
  );
}
