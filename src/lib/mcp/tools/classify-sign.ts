import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { classifySign, type Landmark } from "@/lib/vision";

const landmarkSchema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number().default(0),
});

export default defineTool({
  name: "classify_sign",
  title: "Classify finger-spelling sign",
  description:
    "Classify 21 MediaPipe hand landmarks into a static finger-spelling letter shape (A, B, D, I, U, V, Y, open hand).",
  inputSchema: {
    landmarks: z
      .array(landmarkSchema)
      .describe("21 normalized MediaPipe hand landmarks, in MediaPipe index order."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ landmarks }) => {
    if (landmarks.length !== 21) {
      return {
        content: [{ type: "text", text: "Expected exactly 21 hand landmarks." }],
        isError: true,
      };
    }
    const result = classifySign(landmarks as Landmark[]);
    return {
      content: [
        {
          type: "text",
          text: `${result.name} (${Math.round(result.confidence * 100)}%) — ${result.hint}`,
        },
      ],
      structuredContent: result,
    };
  },
});
