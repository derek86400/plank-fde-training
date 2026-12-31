import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
} from "ai";

import { chatModel, chatTools } from "@/lib/chat";
import { SYSTEM_PROMPT } from "@/lib/system-prompt";

import { chatRequestSchema } from "./types";

export const maxDuration = 60;

const MAX_TOOL_STEPS = 8;

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { issues: [{ message: "Request body must be JSON." }] },
      { status: 400 },
    );
  }

  const envelope = chatRequestSchema.safeParse(body);

  if (!envelope.success) {
    return Response.json({ issues: envelope.error.issues }, { status: 400 });
  }

  const tools = chatTools();
  const checked = await safeValidateUIMessages({
    messages: envelope.data.messages,
    tools,
  });

  if (!checked.success) {
    return Response.json(
      { issues: [{ message: checked.error.message }] },
      { status: 400 },
    );
  }

  const result = streamText({
    model: chatModel(),
    instructions: SYSTEM_PROMPT,
    messages: await convertToModelMessages(checked.data, { tools }),
    tools,
    stopWhen: isStepCount(MAX_TOOL_STEPS),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
