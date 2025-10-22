import { ToolCallOptions } from "ai";
import { spinner, getStreaming } from "./index";

function startSpinner() {
  // Don't start spinner if we're currently streaming text output
  if (!spinner.isSpinning && !getStreaming()) {
    spinner.start("Thinking...");
  }
}

function stopSpinner() {
  if (spinner.isSpinning) {
    spinner.stop();
  }
}

export function log(...args: any[]) {
  stopSpinner();
  console.log(...args);
  startSpinner();
}

export function logToolArgs(
  toolName: string,
  args: any,
  options: ToolCallOptions
) {
  stopSpinner();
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
  startSpinner();
}

export function logToolError(error: any) {
  console.log(`└─ ❌ Error: ${error.message || error}\n`);
  startSpinner();
}
