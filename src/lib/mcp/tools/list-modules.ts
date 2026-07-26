import { defineTool } from "@lovable.dev/mcp-js";

const MODULES = [
  {
    id: "gesture",
    name: "Gesture Recognition",
    path: "/gesture",
    description:
      "21-point hand tracking classified into fist, palm, peace, point, OK and more.",
  },
  {
    id: "emotion",
    name: "Emotion Detection",
    path: "/emotion",
    description:
      "52 facial blendshapes mapped to happy, sad, surprised, angry and neutral.",
  },
  {
    id: "sign",
    name: "Sign Language",
    path: "/sign-language",
    description: "Static finger-spelling shapes assembled into words with a dwell timer.",
  },
  {
    id: "mouse",
    name: "Virtual Mouse",
    path: "/virtual-mouse",
    description: "Move a cursor with the index finger and pinch to click.",
  },
] as const;

export default defineTool({
  name: "list_modules",
  title: "List vision modules",
  description:
    "List the GestureSense vision modules, their routes and what each one recognizes.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: () => ({
    content: [
      {
        type: "text",
        text: MODULES.map((m) => `${m.name} (${m.path}) — ${m.description}`).join("\n"),
      },
    ],
    structuredContent: { modules: MODULES },
  }),
});
