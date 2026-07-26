import { defineMcp } from "@lovable.dev/mcp-js";
import classifyGestureTool from "./tools/classify-gesture";
import classifySignTool from "./tools/classify-sign";
import scoreEmotionTool from "./tools/score-emotion";
import listModulesTool from "./tools/list-modules";

export default defineMcp({
  name: "gesturesense-mcp",
  title: "GestureSense MCP",
  version: "0.1.0",
  instructions:
    "Tools for GestureSense, an on-device gesture and emotion vision app. Use `list_modules` to see the available vision modules, `classify_gesture` and `classify_sign` to interpret 21-point MediaPipe hand landmarks, and `score_emotion` to map face blendshapes to an emotion. All tools are stateless and read-only.",
  tools: [listModulesTool, classifyGestureTool, classifySignTool, scoreEmotionTool],
});
