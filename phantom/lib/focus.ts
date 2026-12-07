import { z } from "zod";
import { timerRemaining } from "./domain";
export const focusActionSchema = z.object({
  action: z.enum([
    "start",
    "pause",
    "resume",
    "finish",
    "cancel",
    "distraction",
    "next",
  ]),
  id: z.string().uuid().optional(),
  taskId: z.string().uuid().optional(),
  minutes: z.number().int().min(1).max(180).optional(),
  breakMinutes: z.number().int().min(1).max(60).optional(),
  autoBreak: z.boolean().optional(),
  title: z.string().trim().min(1).max(200).optional(),
});
export function startFocus(
  minutes = 25,
  breakMinutes = 5,
  autoBreak = true,
  now = Date.now(),
) {
  return {
    status: "running",
    phase: "work",
    duration: minutes * 60,
    phaseDuration: minutes * 60,
    workDuration: minutes * 60,
    breakDuration: breakMinutes * 60,
    autoBreak,
    workElapsed: 0,
    completedWorkIntervals: 0,
    endsAt: now + minutes * 60000,
    startedAt: now,
    remaining: minutes * 60,
    distractions: 0,
  };
}
export function transitionFocus(
  previous: Record<string, any>,
  action: string,
  now = Date.now(),
) {
  if (!["running", "paused"].includes(previous.status))
    throw new Error("This focus session is no longer active.");
  const data = { ...previous },
    remaining = timerRemaining(data, now),
    phase = data.phase || "work",
    phaseDuration = data.phaseDuration || data.duration;
  if (action === "pause") {
    if (data.status !== "running" || remaining === 0)
      throw new Error(
        "Only a running interval with time remaining can be paused.",
      );
    data.status = "paused";
    data.remaining = remaining;
  } else if (action === "resume") {
    if (data.status !== "paused")
      throw new Error("Only a paused interval can be resumed.");
    data.status = "running";
    data.endsAt = now + remaining * 1000;
  } else if (action === "next") {
    if (data.status !== "running" || remaining > 0)
      throw new Error("Finish this interval before starting the next one.");
    if (phase === "work") {
      data.workElapsed = (data.workElapsed || 0) + phaseDuration;
      data.completedWorkIntervals = (data.completedWorkIntervals || 0) + 1;
      data.phase = "break";
      data.phaseDuration = data.breakDuration || 300;
      // A break starts at the actual work deadline, not when a throttled tab wakes up.
      data.endsAt = data.endsAt + data.phaseDuration * 1000;
    } else {
      data.phase = "work";
      data.phaseDuration = data.workDuration || data.duration;
      data.duration += data.phaseDuration;
      data.endsAt = now + data.phaseDuration * 1000;
    }
    data.remaining = data.phaseDuration;
  } else if (action === "finish" || action === "cancel") {
    data.elapsed =
      (data.workElapsed || 0) +
      (phase === "work" ? Math.max(0, phaseDuration - remaining) : 0);
    data.status = action === "finish" ? "completed" : "cancelled";
    data.workElapsed = data.elapsed;
    if (phase === "work" && remaining === 0)
      data.completedWorkIntervals = (data.completedWorkIntervals || 0) + 1;
    data.finishedAt = now;
    data.remaining = remaining;
  } else if (action === "distraction")
    data.distractions = (data.distractions || 0) + 1;
  else throw new Error("Unknown focus action.");
  return data;
}
