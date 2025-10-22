import { ToolCallOptions } from "ai";
import { spinner } from "./index";

export function log(...args: any[]) {
  spinner.stop();
  console.log(...args);
  spinner.start("Thinking...");
}

export function logToolArgs(
  toolName: string,
  args: any,
  options: ToolCallOptions
) {
  spinner.stop();
  console.log(`\n┌─ 🔧 Tool: ${toolName}`);
  console.log(`├─ Input: ${JSON.stringify(args, null, 2)}`);
  if (options.experimental_context) {
    console.log(
      `├─ Context: ${JSON.stringify(options.experimental_context, null, 2)}`
    );
  }
}

export function logToolResult(result: any) {
  console.log(`└─ Output: ${JSON.stringify(result, null, 2)}\n`);
  spinner.start("Thinking...");
}
