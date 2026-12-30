// One conversation: the provider and model in use, the system prompt, the
// messages so far, and each completed turn with the tokens it used.

import {
  defaultModel,
  type Completion,
  type Effort,
  type Message,
  type Provider,
  type TokenPrice,
  type ToolCall,
  type Usage,
} from "@/lib/providers";
import { research, type ResearchEvents } from "@/lib/research";
import { SYSTEM_PROMPT } from "@/lib/system-prompt";
import { tools } from "@/lib/tools";

const DEFAULT_MAX_TOKENS = 1024;
const TOKENS_PER_MILLION = 1_000_000;

export type Turn = {
  user: string;
  assistant: string;
  model: string;
  usage: Usage;
  pricePerMillion?: TokenPrice;
};

export type SessionCost = {
  inputTokens: number;
  outputTokens: number;
  dollars: number;
  unpricedModels: string[];
};

export type SessionOptions = {
  provider: Provider;
  model?: string;
  system?: string;
  maxTokens?: number;
  temperature?: number;
  effort?: Effort;
};

export class Session {
  provider: Provider;
  model: string;
  system: string;
  maxTokens: number;
  temperature?: number;
  effort?: Effort;
  readonly messages: Message[] = [];
  readonly turns: Turn[] = [];

  constructor(options: SessionOptions) {
    this.provider = options.provider;
    this.model = options.model ?? defaultModel(options.provider.models).id;
    this.system = options.system ?? SYSTEM_PROMPT;
    this.maxTokens = options.maxTokens ?? DEFAULT_MAX_TOKENS;
    this.temperature = options.temperature;
    this.effort = options.effort;
  }

  async send(
    text: string,
    onText: (text: string) => void,
    onTool?: (call: ToolCall) => void,
  ): Promise<Usage> {
    const pending: Message[] = [
      ...this.messages,
      { role: "user", content: text },
    ];
    const chunks: string[] = [];
    const completion: Completion = {
      model: this.model,
      system: this.system,
      messages: pending,
      maxTokens: this.maxTokens,
      tools: tools(),
      ...(this.temperature !== undefined
        ? { temperature: this.temperature }
        : {}),
      ...(this.effort ? { effort: this.effort } : {}),
    };

    const usage = await this.provider.stream(completion, {
      text(delta) {
        chunks.push(delta);
        onText(delta);
      },
      tool(call) {
        onTool?.(call);
      },
    });

    const assistant = chunks.join("");
    this.messages.push(
      { role: "user", content: text },
      { role: "assistant", content: assistant },
    );
    this.turns.push({
      user: text,
      assistant,
      model: this.model,
      usage,
      pricePerMillion: priceFor(this.provider, this.model),
    });
    return usage;
  }

  use(provider: Provider, model: string): void {
    this.provider = provider;
    this.model = model;
  }

  record(model: string, usage: Usage): void {
    this.turns.push({
      user: "",
      assistant: "",
      model,
      usage,
      pricePerMillion: priceFor(this.provider, model),
    });
  }

  async research(question: string, on: ResearchEvents): Promise<string> {
    return research(question, this.provider, {
      step(message) {
        on.step(message);
      },
      text(delta) {
        on.text(delta);
      },
      spend: (model, usage) => {
        this.record(model, usage);
        on.spend(model, usage);
      },
    });
  }

  cost(): SessionCost {
    let inputTokens = 0;
    let outputTokens = 0;
    let dollars = 0;
    const unpricedModels: string[] = [];

    for (const turn of this.turns) {
      inputTokens += turn.usage.inputTokens;
      outputTokens += turn.usage.outputTokens;
      if (!turn.pricePerMillion) {
        if (!unpricedModels.includes(turn.model)) {
          unpricedModels.push(turn.model);
        }
        continue;
      }
      dollars +=
        (turn.usage.inputTokens * turn.pricePerMillion.input +
          turn.usage.outputTokens * turn.pricePerMillion.output) /
        TOKENS_PER_MILLION;
    }

    return { inputTokens, outputTokens, dollars, unpricedModels };
  }
}

function priceFor(provider: Provider, modelId: string): TokenPrice | undefined {
  return provider.models.find((model) => model.id === modelId)?.pricePerMillion;
}
