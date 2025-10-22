import { tool, ToolSet } from "ai";
import { z } from "zod";
import { createMemoryApi } from "../memory/agent-memory-api";
import { logToolArgs, logToolResult } from "../logger";

export const createAgentMemoryTools = (openApiKey: string): ToolSet => {
  const memoryApi = createMemoryApi(openApiKey, "default");

  const searchMemory = tool({
    name: "searchMemory",
    description:
      "Search memory, this let the agent search for information in the memory, using RAG",
    inputSchema: z.object({
      keys: z.array(z.string()).describe("The keys to search for"),
    }),
    execute: async (args, options) => {
      const { keys } = args;

      logToolArgs("searchMemory", args, options);
      const result = await memoryApi.search(keys);
      logToolResult(result);
      return result;
    },
  });

  const writeMemory = tool({
    name: "writeMemory",
    description:
      "Write to memory, this let the agent communicate with id instead of passing the data in the prompt",
    inputSchema: z.object({
      values: z.array(
        z.object({
          key: z.string().describe("The key to write to"),
          value: z.string().describe("The value to write to"),
        })
      ),
    }),
    execute: async (args, options) => {
      const { values } = args;

      logToolArgs("writeMemory", args, options);
      const result = await memoryApi.write(values);
      logToolResult(result);
      return await memoryApi.write(values);
    },
  });

  const readMemory = tool({
    name: "readMemory",
    description:
      "Read from memory, this let the agent communicate with id instead of passing the data in the prompt",
    inputSchema: z.object({
      keys: z.array(z.string()).describe("The keys to read from"),
    }),
    execute: async (args, options) => {
      const { keys } = args;
      const memoryApi = createMemoryApi(openApiKey, "default");

      logToolArgs("readMemory", args, options);
      const result = await memoryApi.read(keys);
      logToolResult(result);
      return await memoryApi.read(keys);
    },
  });

  return {
    readMemory,
    writeMemory,
    searchMemory,
  };
};
