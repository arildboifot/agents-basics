import { createAnthropic } from "@ai-sdk/anthropic";
import {
  generateText,
  ModelMessage,
  stepCountIs,
  StepResult,
  streamText,
  tool,
  ToolSet,
  UIMessage,
} from "ai";
import z from "zod";
import { calculatorTool, searchTool } from "./tools/simple-tools";
import { createAgentMemoryTools } from "./tools/agent-memory-tools";
import { logToolArgs, logToolResult } from "./logger";
import { convertStepResultToUIMessage } from "./utils";

const createModel = () => {
  const anthropic = createAnthropic({});
  return anthropic("claude-sonnet-4-5");
};

export const RunModelSchema = z.object({
  agentName: z.string().describe("The name of the agent"),
  prompt: z.string(),
  enabledTools: z.array(z.string()).optional().describe("Tools to enable"),
  maxSteps: z.number().optional().describe("Maximum number of steps to take"),
  context: z
    .record(z.string(), z.any())
    .optional()
    .describe("Additional context to pass to the model"),
});

export const prepareTools = (): ToolSet => {
  const memoryTools = createAgentMemoryTools(process.env.OPENAI_API_KEY ?? "");
  const llmTools = createDynamicLlmTools();
  const availableTools = {
    calculator: calculatorTool,
    search: searchTool,
    ...llmTools,
    ...memoryTools,
  };

  return availableTools;
};

export const initTools = () => {
  tools = prepareTools();
};

let tools: ToolSet = {};

export const runModel = async (
  args: z.infer<typeof RunModelSchema>,
  messages: ModelMessage[],
  onStepMessage: (message: UIMessage) => void
) => {
  const { agentName, prompt, enabledTools, maxSteps, context } = args;

  const input = messages.length > 0 ? { messages } : { prompt };

  const result = await streamText({
    model: createModel(),
    ...input,
    tools,
    system: `You are a helpful assistant`,
    stopWhen: maxSteps ? stepCountIs(maxSteps) : undefined,
    onStepFinish: (step) => {
      const uiMessage = convertStepResultToUIMessage(step);

      onStepMessage(uiMessage);
    },
    prepareStep: async (step) => {
      if (!enabledTools) {
        return step;
      }

      return {
        activeTools: enabledTools,
        messages: step.messages,
      };
    },
    experimental_context: {
      agentName,
      context,
    },
  });

  return result;
};

export const createDynamicLlmTools = () => {
  const runLlmTool = tool({
    name: "Delegate tasks to a sub agent",
    description: "A tool for dynamically calling an LLM",
    inputSchema: RunModelSchema,
    execute: async (args, options) => {
      logToolArgs(`runLlmTool [${args.agentName}]`, args, options);

      const { agentName, prompt, enabledTools, maxSteps, context } = args;

      const result = await generateText({
        model: createModel(),
        prompt: prompt,
        tools,
        system: "You are a helpful assistant",
        stopWhen: maxSteps ? stepCountIs(maxSteps) : undefined,
        prepareStep: async (step) => {
          if (!enabledTools) {
            return step;
          }

          return {
            activeTools: enabledTools,
            messages: step.messages,
          };
        },
        experimental_context: {
          agentName,
          context,
        },
      });

      logToolResult(result.text);

      return result;
    },
  });

  return {
    runLlmTool,
  };
};
