// One interface for both model providers. The first model in each list is the default.

export type TokenPrice = {
  input: number;
  output: number;
};

export type Model = {
  id: string;
  /** Published USD price per million tokens. */
  pricePerMillion: TokenPrice;
};

export type Message = {
  role: "user" | "assistant";
  content: string;
};

export type Effort = "none" | "low" | "medium" | "high" | "xhigh" | "max";

export type Completion = {
  model: string;
  system: string;
  messages: Message[];
  maxTokens: number;
  temperature?: number;
  effort?: Effort;
};

export type Usage = {
  inputTokens: number;
  outputTokens: number;
};

export type Provider = {
  name: string;
  models: readonly Model[];
  stream(
    completion: Completion,
    onText: (text: string) => void,
  ): Promise<Usage>;
};

// Haiku 5.5 publishes a higher rate above 100,000 input tokens. This list
// keeps the rate for shorter prompts.
export const ANTHROPIC_MODELS = [
  { id: "claude-sonnet-5-6", pricePerMillion: { input: 2, output: 10 } },
  { id: "claude-opus-5-6", pricePerMillion: { input: 4, output: 20 } },
  { id: "claude-haiku-5-5", pricePerMillion: { input: 0.1, output: 0.5 } },
] as const satisfies readonly Model[];

export const OPENAI_MODELS = [
  { id: "gpt-6.2-sol", pricePerMillion: { input: 2, output: 10 } },
  { id: "gpt-6.3-astra", pricePerMillion: { input: 8, output: 40 } },
  { id: "gpt-6.1-terra", pricePerMillion: { input: 1, output: 5 } },
  { id: "gpt-6-luna", pricePerMillion: { input: 0.1, output: 0.5 } },
  { id: "gpt-5.4-mini", pricePerMillion: { input: 0.75, output: 4.5 } },
] as const satisfies readonly Model[];

export function defaultModel(models: readonly Model[]): Model {
  const model = models[0];
  if (!model) {
    throw new Error("A provider needs at least one model");
  }
  return model;
}
