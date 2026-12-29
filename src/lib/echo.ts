export function echoMessage(input: { message: string }): { message: string } {
  return { message: input.message };
}
