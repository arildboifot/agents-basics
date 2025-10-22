import { createAnthropic } from "@ai-sdk/anthropic";
import { generateText, stepCountIs, streamText, ToolSet } from "ai";
import z from "zod";
import { calculatorTool, searchTool } from "./simple-tools";
import { createAgentMemoryTools } from "./memory/agent-memory-tools";

const createModel = () => {
  const anthropic = createAnthropic({});
  return anthropic("claude-sonnet-4-5");
};

const prepareTools = (): ToolSet => {
  const memoryTools = createAgentMemoryTools(process.env.OPENAI_API_KEY ?? "");
  const availableTools = {
    calculator: calculatorTool,
    search: searchTool,
    ...memoryTools,
  };

  return availableTools;
};

const RunModelSchema = z.object({
  prompt: z.string(),
  enabledTools: z.array(z.string()).optional().describe("Tools to enable"),
  maxSteps: z.number().optional().describe("Maximum number of steps to take"),
  context: z
    .object(z.any())
    .optional()
    .describe("Additional context to pass to the model"),
});

export const runModel = async (args: z.infer<typeof RunModelSchema>) => {
  const { prompt, enabledTools, maxSteps, context } = args;

  const tools = prepareTools();

  const result = await streamText({
    model: createModel(),
    prompt: prompt,
    tools,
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
    experimental_context: context,
  });

  return result;
};
