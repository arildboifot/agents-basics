import { createAnthropic } from "@ai-sdk/anthropic";
import { generateText, StreamTextResult, ToolSet } from "ai";
import "dotenv/config";
import * as readline from "readline";
import { runModel } from "./chat";
import ora from "ora";
import { log } from "./logger";

export const spinner = ora();

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = (query: string): Promise<string> => {
    return new Promise((resolve) => {
      rl.question(query, resolve);
    });
  };

  console.log("Interactive prompt loop. Type 'exit' to quit.\n");

  while (true) {
    const userPrompt = await askQuestion("@> ");

    if (userPrompt.trim().toLowerCase() === "exit") {
      console.log("Goodbye!");
      rl.close();
      break;
    }

    if (!userPrompt.trim()) {
      continue;
    }

    spinner.start("Thinking...");

    const result = await runModel({
      prompt: userPrompt,
      maxSteps: 5,
    });

    // logFullStream(result);
    logTextStream(result);
  }
}

const logFullStream = async (result: StreamTextResult<ToolSet, any>) => {
  for await (const message of result.fullStream) {
    if (message.type === "tool-call") {
      log(message);
    } else if (message.type === "tool-result") {
      log(message);
    } else if (message.type === "finish-step") {
      const { providerMetadata, response, ...out } = message;
      log(out);
    } else if (message.type === "text-start") {
      log("\n");
    } else if (message.type === "text-delta") {
      process.stdout.write(message.text);
    } else if (message.type === "finish") {
      spinner.stop();
    }
  }
};

const logTextStream = async (result: StreamTextResult<ToolSet, any>) => {
  let firstChunk = true;
  for await (const textPart of result.textStream) {
    if (firstChunk) {
      spinner.stop();
      process.stdout.write("AI: ");
      firstChunk = false;
    }
    process.stdout.write(textPart);
  }
  process.stdout.write("\n");
};

main();
