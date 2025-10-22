import { tavily } from "@tavily/core";
import { tool } from "ai";
import { z } from "zod";
import { log, logToolArgs, logToolResult, logToolError } from "../logger";

export const calculatorTool = tool({
  name: "calculator",
  description: "A tool for calculating numbers",
  inputSchema: z.object({
    num1: z.number(),
    num2: z.number().optional(),
    op: z.enum(["add", "sub", "mul", "div", "sqrt"]),
  }),
  execute: async (args, options) => {
    const { num1, num2, op } = args;

    logToolArgs("calculator", args, options);

    try {
      const fn = () => {
        switch (op) {
          case "add":
            return num1 + (num2 ?? 0);
          case "sub":
            return num1 - (num2 ?? 0);
          case "mul":
            return num1 * (num2 ?? 0);
          case "div":
            return num1 / (num2 ?? 0);
          default:
            throw new Error(`Operation not implemented: ${op}`);
        }
      };

      const result = fn();

      logToolResult(result);
      return result;
    } catch (error) {
      logToolError(error);
      throw error;
    }
  },
});

export const searchTool = tool({
  name: "search",
  description: "A tool for searching the web",
  inputSchema: z.object({
    query: z.string(),
  }),
  execute: async (args, options) => {
    logToolArgs("search", args, options);

    const tvly = await tavily({ apiKey: process.env.TAVILY_API_KEY });

    const results = await tvly.search(args.query);
    logToolResult(results);

    return results;
  },
});
