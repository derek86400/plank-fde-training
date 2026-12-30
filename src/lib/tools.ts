// Tools a model can call. The loop parses input with the schema before run.

import * as z from "zod";

export type Tool<Schema extends z.ZodType = z.ZodType> = {
  name: string;
  description: string;
  input: Schema;
  run(input: z.output<Schema>): string | Promise<string>;
};

export function tool<Schema extends z.ZodType>(
  definition: Tool<Schema>,
): Tool<Schema> {
  return definition;
}
