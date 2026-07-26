import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { classifyGesture, type Landmark } from "@/lib/vision";

const landmarkSchema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number().default(0),
});

export default defineTool({
  name: "classify_gesture",
  title: "Classify hand gesture",
  description:
    "Classify a set of 21 MediaPipe hand landmarks into a gesture such as fist, open palm, peace, point or OK.",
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
    const result = classifyGesture(landmarks as Landmark[]);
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
