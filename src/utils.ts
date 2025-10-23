import { ModelMessage, StepResult, ToolSet, UIMessage } from "ai";

export const convertStepResultToUIMessage = <TOOLS extends ToolSet>(
  step: StepResult<TOOLS>
): UIMessage => {
  const uiMessage: UIMessage = {
    id: step.response.id,
    role: "assistant",
    parts: [],
  };

  for (const x of step.content) {
    if (x.type === "text") {
      uiMessage.parts.push({
        type: "text",
        text: x.text,
      });
    } else if (x.type === "reasoning") {
      uiMessage.parts.push({
        type: "reasoning",
        text: x.text,
      });
    } else if (x.type === "tool-result") {
      const toolResult = step.toolResults?.find(
        (r) => r.toolCallId === x.toolCallId
      );
      if (toolResult) {
        uiMessage.parts.push({
          type: `tool-${x.toolName}`,
          toolCallId: x.toolCallId,
          state: "output-available",
          input: x.input,
          output: toolResult?.output,
        });
      } else {
        uiMessage.parts.push({
          type: `tool-${x.toolName}`,
          toolCallId: x.toolCallId,
          state: "input-available",
          input: x.input,
        });
      }
    } else if (x.type === "tool-error") {
      uiMessage.parts.push({
        type: `tool-${x.toolName}`,
        toolCallId: x.toolCallId,
        input: x.input,
        state: "output-error",
        errorText:
          x.error instanceof Error
            ? x.error.message
            : typeof x.error === "string"
            ? x.error
            : "Unknown error",
        providerExecuted: x.providerExecuted,
      });
    }
  }

  return uiMessage;
};
