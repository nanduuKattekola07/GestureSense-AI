import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { scoreEmotions, topEmotion } from "@/lib/vision";

export default defineTool({
  name: "score_emotion",
  title: "Score emotion from blendshapes",
  description:
    "Map MediaPipe face blendshape scores to happy, sad, surprised, angry and neutral, returning the dominant emotion.",
  inputSchema: {
    blendshapes: z
      .array(z.object({ categoryName: z.string(), score: z.number() }))
      .describe(
        "MediaPipe face blendshape categories, e.g. [{ categoryName: 'mouthSmileLeft', score: 0.8 }].",
      ),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ blendshapes }) => {
    const scores = scoreEmotions(blendshapes);
    const [name, score] = topEmotion(scores);
    return {
      content: [
        { type: "text", text: `${name} (${Math.round(score * 100)}%)` },
      ],
      structuredContent: { emotion: name, confidence: score, scores },
    };
  },
});
