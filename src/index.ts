import {
  convertToModelMessages,
  ModelMessage,
  StreamTextResult,
  ToolSet,
  UIMessage,
} from "ai";
import "dotenv/config";
import ora from "ora";
import * as readline from "readline";
import { initTools, runModel } from "./agent";
import { log } from "./logger";

export const spinner = ora();
let isStreaming = false;

export function setStreaming(value: boolean) {
  isStreaming = value;
}

export function getStreaming() {
  return isStreaming;
}

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  initTools();

  const askQuestion = (query: string): Promise<string> => {
    return new Promise((resolve) => {
      rl.question(query, resolve);
    });
  };

  console.log("Interactive prompt loop. Type 'exit' to quit.\n");

  const messages: UIMessage[] = [];

  while (true) {
    try {
      const userPrompt = await askQuestion("@> ");

      if (userPrompt.trim().toLowerCase() === "exit") {
        console.log("Goodbye!");
        rl.close();
        break;
      }

      if (!userPrompt.trim()) {
        continue;
      }

      rl.pause();

      spinner.start("Thinking...");

      const modelMessages = convertToModelMessages(messages);

      const result = await runModel(
        {
          agentName: "primary",
          prompt: userPrompt,
          maxSteps: 5,
        },
        // [],
        [...modelMessages, { role: "user", content: userPrompt }],
        (message) => {
          messages.push(message);
        }
      );

      // await logFullStream(result);
      await logTextStream(result);

      rl.resume();
    } catch (error) {
      spinner.stop();
      console.error("\n❌ Error:", error);
      rl.resume();
    } finally {
      spinner.stop();
    }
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
  process.stdout.write("\n");
  for await (const textPart of result.textStream) {
    if (firstChunk) {
      spinner.stop();
      setStreaming(true); // Prevent spinner from restarting during text stream
      process.stdout.write("AI: ");
      firstChunk = false;
    }
    process.stdout.write(textPart);
  }
  setStreaming(false); // Allow spinner again
  process.stdout.write("\n\n");
};

main();
