import { tavily } from "@tavily/core";
import { tool } from "ai";
import { z } from "zod";
import { log, logToolArgs, logToolResult } from "./logger";

export const calculatorTool = tool({
  name: "calculator",
  description: "A tool for calculating numbers",
  inputSchema: z.object({
    num1: z.number(),
    num2: z.number(),
    op: z.enum(["add", "sub", "mul", "div", "sqrt"]),
  }),
  execute: async (args, options) => {
    const { num1, num2, op } = args;

    logToolArgs("calculator", args, options);

    const fn = () => {
      switch (op) {
        case "add":
          return num1 + num2;
        case "sub":
          return num1 - num2;
        case "mul":
          return num1 * num2;
        case "div":
          return num1 / num2;
        default:
          throw new Error(`Invalid operation: ${op}`);
      }
    };

    const result = fn();

    logToolResult(result);
    return result;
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
