import { runPlan, type Plan } from "./experiment";

self.onmessage = ({ data }: MessageEvent<Plan>) => {
  self.postMessage(runPlan(data));
};
