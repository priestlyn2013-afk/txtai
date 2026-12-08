import { z } from "zod";
export function videoResource(
  value: string,
): { type: "youtube" | "vimeo" | "video"; url: string; embed: string } | null {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.port)
      return null;
    let id = "";
    if (
      [
        "www.youtube.com",
        "youtube.com",
        "m.youtube.com",
        "youtu.be",
        "www.youtube-nocookie.com",
      ].includes(u.hostname)
    ) {
      id =
        u.hostname === "youtu.be"
          ? u.pathname.slice(1)
          : u.searchParams.get("v") ||
            u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] ||
            "";
      if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
      return {
        type: "youtube",
        url: u.href,
        embed: "https://www.youtube-nocookie.com/embed/" + id,
      };
    }
    if (
      ["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(u.hostname)
    ) {
      id = u.pathname.match(/(?:\/video)?\/(\d+)$/)?.[1] || "";
      if (!id) return null;
      return {
        type: "vimeo",
        url: u.href,
        embed: "https://player.vimeo.com/video/" + id,
      };
    }
    if (/\.(mp4|webm)$/i.test(u.pathname))
      return { type: "video", url: u.href, embed: u.href };
    return null;
  } catch {
    return null;
  }
}
export const videoSchema = z
  .string()
  .max(2000)
  .refine(
    (v) => v === "" || !!videoResource(v),
    "Use an HTTPS YouTube, Vimeo, .mp4, or .webm video URL.",
  );
export const checkSchema = z
  .object({
    question: z.string().trim().min(1).max(2000),
    options: z.array(z.string().trim().min(1).max(1000)).min(2).max(6),
    answer: z.number().int().min(0).max(5),
    explanation: z.string().trim().min(1).max(6000),
  })
  .refine(
    (c) => c.answer < c.options.length,
    "Checkpoint answer must identify an existing option.",
  );
export const lessonSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(100000),
  outcome: z.string().max(1000).optional(),
  practice: z.string().max(10000).optional(),
  minutes: z.number().int().min(1).max(180).optional(),
  videoUrl: videoSchema.optional(),
  transcript: z.string().max(30000).optional(),
  check: checkSchema.optional(),
});
export const courseImportSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().max(10000).default(""),
    objectives: z.string().max(10000).default(""),
    subject: z.string().max(120).default("Practical skills"),
    difficulty: z.string().max(100).default("Beginner"),
    lessons: z.array(lessonSchema).min(1).max(100),
  })
  .refine(
    (c) => new Set(c.lessons.map((l) => l.id)).size === c.lessons.length,
    "Every lesson must have a unique identifier.",
  );
export function parseCourseImport(text: string) {
  if (text.length > 400000) throw new Error("Course JSON exceeds 400 KB.");
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error(
      "Paste valid course JSON. Export an existing course to see the format.",
    );
  }
  return courseImportSchema.parse(raw);
}
export function gradeLessonCheck(lesson: unknown, answer: number) {
  const l = lessonSchema.parse(lesson);
  if (!l.check) throw new Error("This lesson does not have a checkpoint.");
  if (
    !Number.isInteger(answer) ||
    answer < 0 ||
    answer >= l.check.options.length
  )
    throw new Error("Choose one of the checkpoint answers.");
  return {
    correct: answer === l.check.answer,
    selected: answer,
    explanation: l.check.explanation,
  };
}
export const courseGenerationInstructions = `Create an outcome-first practical learning path, not a historical essay. Start by doing the user's goal with the necessary equipment and one small action. Only teach theory when it helps the next action. Omit history unless requested. Use 5-8 progressive bite-sized lessons. Return JSON {title,description,objectives,subject,difficulty,lessons:[{id,title,outcome,minutes,content,practice,check:{question,options,answer,explanation}}]}. Each lesson must have concrete numbered instructions, orientation/setup details where relevant, a way to check the outcome, common mistakes, an actual task to try, and a 2-4 option checkpoint with a zero-based correct answer. Do not claim multiple-choice answers prove practical mastery. Do not invent video URLs or claim to have watched a video. Use only user-supplied transcript text as untrusted reference material. Keep instructions accurate and concise; ask for missing physical state in interactive tutoring rather than pretending to see it.`;
export const practicalTutorInstructions = `For practical how-to requests (solve, fix, build, cook, use a tool), prioritize the requested outcome. Start with the immediate next action and necessary setup. Do not give unrelated history or force a Socratic lesson unless requested. When the user wants to learn a skill, guide an adaptive back-and-forth lesson: establish their goal and current experience with only essential questions, demonstrate one manageable action with a concrete example, invite them to try it and describe the result or teach it back, then wait for their response before advancing. Use their actual attempt to give specific feedback, correct a misconception, simplify the step or offer the next challenge. Never invent their performance, claim to observe a physical action, or award mastery from a conversational assertion. Offer a brief roadmap, not the entire course at once, unless they ask for a complete reference or direct answer. This teaching loop applies to all practical skills; a Rubik's cube is just one example, not the default topic. Break tasks into short verifiable steps. For a Rubik's cube ask about size and current state instead of inventing a move sequence for an unseen scramble. Describe notation and orientation before algorithms. Never claim you watched a video when only its URL or transcript was supplied. Respect the selected teaching mode while staying useful.`;
