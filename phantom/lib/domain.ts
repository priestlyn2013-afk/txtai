import { z } from "zod";
import { lessonSchema } from "./courses";
export const kinds = [
  "courses",
  "notes",
  "documents",
  "flashcards",
  "tasks",
  "goals",
  "habits",
  "habit_entries",
  "focus_sessions",
  "conversations",
  "messages",
  "assessment_attempts",
  "learning_memory",
  "ai_usage_records",
  "reflections",
  "preferences",
  "lesson_progress",
] as const;
export type Kind = (typeof kinds)[number];
export type Item = {
  id: string;
  kind: Kind;
  title: string;
  data: Record<string, any>;
  created_at: string;
  updated_at: string;
};
export const itemSchema = z.object({
  kind: z.enum(kinds),
  title: z.string().trim().min(1).max(200),
  data: z.record(z.string(), z.unknown()).default({}),
});
export const patchSchema = itemSchema.omit({ kind: true }).partial();
export const reviewSchema = z.object({
  rating: z.enum(["again", "hard", "good", "easy"]),
});
export const chatSchema = z.object({
  conversationId: z.string().uuid(),
  text: z.string().trim().min(1).max(16000),
  mode: z.enum([
    "Guided learning",
    "Socratic questioning",
    "Direct instruction",
    "Exam preparation",
    "Beginner explanations",
    "Advanced applications",
    "Practical how-to",
  ]),
  subject: z.string().max(120),
  useKnowledge: z.boolean(),
  attachmentIds: z.array(z.string().uuid()).max(3).optional(),
});
export function scheduleReview(
  data: Record<string, any>,
  rating: "again" | "hard" | "good" | "easy",
  now = new Date(),
) {
  const old = Number(data.interval) || 0,
    ease = Math.max(1.3, Number(data.ease) || 2.5);
  const interval =
    rating === "again"
      ? 0
      : rating === "hard"
        ? Math.max(1, Math.round(old * 1.2))
        : rating === "easy"
          ? Math.max(4, Math.round(old * ease * 1.3))
          : Math.max(1, Math.round(old * ease));
  return {
    ...data,
    interval,
    ease: Math.max(
      1.3,
      ease +
        (rating === "again"
          ? -0.2
          : rating === "hard"
            ? -0.15
            : rating === "easy"
              ? 0.15
              : 0),
    ),
    reviews: (Number(data.reviews) || 0) + 1,
    correct: (Number(data.correct) || 0) + (rating === "again" ? 0 : 1),
    due: new Date(
      now.getTime() + (interval ? interval * 86400000 : 600000),
    ).toISOString(),
    history: [
      ...(data.history || []).slice(-199),
      { at: now.toISOString(), rating, interval },
    ],
  };
}
export function mastery(attempts: Item[], subject: string) {
  const a = attempts.filter(
      (x) => x.kind === "assessment_attempts" && x.data.subject === subject,
    ),
    total = a.reduce((s, x) => s + (x.data.total || 0), 0),
    correct = a.reduce((s, x) => s + (x.data.correct || 0), 0),
    accuracy = total ? correct / total : null;
  if (!a.length) return { label: "Not assessed", accuracy: null, evidence: 0 };
  const types = new Set(a.flatMap((x) => x.data.evidence || []));
  const dates = new Set(a.map((x) => x.created_at.slice(0, 10)));
  const label =
    accuracy! >= 0.9 &&
    types.has("independent_application") &&
    types.has("recall") &&
    types.has("understanding") &&
    dates.size >= 3
      ? "Mastered"
      : accuracy! >= 0.8 && a.length >= 3
        ? "Proficient"
        : accuracy! >= 0.65
          ? "Practicing"
          : accuracy! >= 0.4
            ? "Developing"
            : "Introduced";
  return { label, accuracy, evidence: a.length };
}
export const assessments = [
  {
    id: "algebra",
    title: "Algebra foundations",
    subject: "Mathematics",
    description:
      "A short diagnostic of equations, patterns, and applied problems.",
    questions: [
      {
        q: "Solve for x: 3x + 7 = 22.",
        options: ["3", "5", "7", "9"],
        answer: 1,
        explanation: "Subtract 7 from both sides: 3x = 15. Divide by 3: x = 5.",
        type: "recall",
      },
      {
        q: "Why must the same operation be applied to both sides of an equation?",
        options: [
          "To make the numbers smaller",
          "To preserve equality",
          "To remove every variable",
          "Only for multiplication",
        ],
        answer: 1,
        explanation:
          "An equation states that two expressions are equal. Doing the same valid operation to both sides preserves that relationship.",
        type: "understanding",
      },
      {
        q: "A taxi costs $4 plus $3 per mile. You paid $25. How many miles did you travel?",
        options: ["5", "6", "7", "8"],
        answer: 2,
        explanation:
          "Model the fare as 4 + 3m = 25. Subtract 4, then divide by 3 to obtain 7 miles.",
        type: "application",
      },
    ],
  },
  {
    id: "reading",
    title: "Read between the lines",
    subject: "Reading",
    description:
      "Read a short passage, then assess understanding and evidence.",
    passage:
      "A town replaced a vacant lot with a community garden. In its first year, forty residents volunteered. The local shop reported selling more seeds, but no sales figures were collected before the garden opened. The council called the project a success and proposed three more gardens.",
    questions: [
      {
        q: "Which statement is directly supported by the passage?",
        options: [
          "Every resident supported the garden",
          "Forty residents volunteered in year one",
          "The garden doubled local sales",
          "Three new gardens have been built",
        ],
        answer: 1,
        explanation:
          "The passage explicitly gives forty volunteers. The other statements go beyond the evidence.",
        type: "recall",
      },
      {
        q: "What weakens the claim that the garden increased seed sales?",
        options: [
          "The town has a council",
          "The lot was vacant",
          "There are no baseline sales figures",
          "Residents volunteered",
        ],
        answer: 2,
        explanation:
          "Without before-and-after data, a causal or quantitative comparison cannot be verified.",
        type: "understanding",
      },
      {
        q: "What is the best next step before expanding?",
        options: [
          "Assume the same results everywhere",
          "Collect baseline data and resident feedback",
          "Ignore costs",
          "Close the garden",
        ],
        answer: 1,
        explanation:
          "Baseline data and feedback help evaluate benefits, costs, and whether findings transfer to other locations.",
        type: "application",
      },
    ],
  },
  {
    id: "reasoning",
    title: "Evidence over assumptions",
    subject: "Critical thinking",
    description:
      "Practice logic, credibility, and decision-making. This is skill practice, not an IQ test.",
    questions: [
      {
        q: "All mammals are animals. All whales are mammals. Therefore…",
        options: [
          "All animals are whales",
          "All whales are animals",
          "Some whales are not mammals",
          "No conclusion is possible",
        ],
        answer: 1,
        explanation:
          "Whales belong to mammals, and mammals belong to animals. This is valid deductive reasoning.",
        type: "recall",
      },
      {
        q: "A product has 500 positive reviews. What would most strengthen their credibility?",
        options: [
          "They all use identical wording",
          "They are independently verified purchases",
          "The product has a colorful label",
          "The seller deleted criticism",
        ],
        answer: 1,
        explanation:
          "Independent verification reduces the risk of fabricated endorsements. It does not guarantee quality.",
        type: "understanding",
      },
      {
        q: "You have two hours and three urgent tasks. What is the most useful first step?",
        options: [
          "Start the easiest without checking",
          "Assess deadlines, impact, and dependencies",
          "Attempt all at the same time",
          "Wait for motivation",
        ],
        answer: 1,
        explanation:
          "Evaluate constraints and trade-offs before allocating a limited resource: your time.",
        type: "application",
      },
    ],
  },
  {
    id: "biology",
    title: "Cells & energy",
    subject: "Biology",
    description: "Check your understanding of cells and photosynthesis.",
    questions: [
      {
        q: "Which organelle is the main site of photosynthesis?",
        options: ["Nucleus", "Chloroplast", "Ribosome", "Mitochondrion"],
        answer: 1,
        explanation:
          "Chloroplasts contain chlorophyll and the machinery for photosynthesis.",
        type: "recall",
      },
      {
        q: "Why is sunlight needed in photosynthesis?",
        options: [
          "It supplies energy for chemical reactions",
          "It provides carbon atoms",
          "It replaces water",
          "It produces soil",
        ],
        answer: 0,
        explanation:
          "Light energy drives reactions that ultimately help convert carbon dioxide and water into sugars.",
        type: "understanding",
      },
      {
        q: "A healthy plant receives water and CO₂ but is kept in darkness for weeks. What is most likely?",
        options: [
          "Sugar production rises",
          "It can photosynthesize normally",
          "It relies on stored energy and eventually weakens",
          "It no longer needs respiration",
        ],
        answer: 2,
        explanation:
          "Without light, photosynthesis cannot replenish sugars. Cellular respiration continues to consume stored energy.",
        type: "application",
      },
    ],
  },
];
export function gradeAssessment(id: string, answers: number[]) {
  const a = assessments.find((x) => x.id === id);
  if (!a) throw new Error("Assessment not found");
  if (
    answers.length !== a.questions.length ||
    answers.some(
      (x, i) =>
        !Number.isInteger(x) || x < 0 || x >= a.questions[i].options.length,
    )
  )
    throw new Error("Answer every question before submitting.");
  const correct = a.questions.filter((q, i) => q.answer === answers[i]).length;
  return {
    subject: a.subject,
    assessmentId: id,
    answers,
    correct,
    total: a.questions.length,
    evidence: a.questions
      .filter((q, i) => q.answer === answers[i])
      .map((q) => (q.type === "application" ? "application_choice" : q.type)),
    feedback: a.questions.map((q, i) => ({
      question: q.q,
      correct: q.answer === answers[i],
      answer: q.options[q.answer],
      explanation: q.explanation,
    })),
    score: Math.round((correct / a.questions.length) * 100),
  };
}
export function timerRemaining(data: Record<string, any>, now = Date.now()) {
  if (data.status === "completed") return 0;
  if (data.status === "paused") return Math.max(0, Number(data.remaining) || 0);
  return Math.max(0, Math.ceil((Number(data.endsAt) - now) / 1000));
}
export function relevantContext(items: Item[], query: string, limit = 5) {
  const words = query
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 2);
  return items
    .filter(
      (x) =>
        ["notes", "documents", "learning_memory", "courses"].includes(x.kind) &&
        x.data.authorized !== false,
    )
    .map((x) => ({
      item: x,
      score: words.reduce(
        (s, w) =>
          s +
          (x.title.toLowerCase().includes(w) ? 4 : 0) +
          (JSON.stringify(x.data).toLowerCase().includes(w) ? 1 : 0),
        0,
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => ({
      id: x.item.id,
      title: x.item.title,
      content: JSON.stringify(x.item.data).slice(0, 5000),
    }));
}

// Domain validation is shared by manual CRUD and server-generated content.
// Workflow-owned evidence is not accepted through generic CRUD routes.
export function validateData(
  kind: Kind,
  data: Record<string, unknown>,
  partial = false,
): Record<string, any> {
  const subject = z.string().trim().max(120).optional();
  const text = z.string().max(350000);
  const schemas: Partial<Record<Kind, z.ZodObject<any>>> = {
    notes: z.object({
      content: text,
      subject,
      tags: z.string().max(1000).optional(),
      authorized: z.boolean().optional(),
      archived: z.boolean().optional(),
    }),
    documents: z.object({
      content: text,
      subject,
      authorized: z.boolean().optional(),
      archived: z.boolean().optional(),
    }),
    learning_memory: z.object({
      content: z.string().max(20000),
      authorized: z.boolean().optional(),
    }),
    courses: z.object({
      subject,
      description: z.string().max(10000).optional(),
      objectives: z.string().max(10000).optional(),
      difficulty: z.string().max(100).optional(),
      archived: z.boolean().optional(),
      lessons: z.array(lessonSchema).max(100).optional(),
    }),
    flashcards: z.object({
      answer: z.string().min(1).max(20000),
      explanation: z.string().max(20000).optional(),
      deck: z.string().max(120).optional(),
      subject,
      due: z.string().datetime().optional(),
      interval: z.number().min(0).max(36500).optional(),
      reviews: z.number().int().min(0).optional(),
    }),
    tasks: z.object({
      subject,
      minutes: z.number().int().min(1).max(480).optional(),
      completed: z.boolean().optional(),
      date: z
        .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
        .optional(),
    }),
    goals: z.object({
      description: z.string().max(10000).optional(),
      target: z.number().min(1).max(100000),
      progress: z.number().min(0).max(100000).optional(),
      category: z.string().max(120).optional(),
      unit: z.string().max(120).optional(),
      deadline: z
        .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
        .optional(),
    }),
    preferences: z.object({
      focusMinutes: z.number().int().min(1).max(180).optional(),
      breakMinutes: z.number().int().min(1).max(60).optional(),
      focusAutoBreak: z.boolean().optional(),
      voiceAutoSend: z.boolean().optional(),
      cubeDraftExample: z.boolean().optional(),
      cubeDraft: z
        .string()
        .regex(/^[URFDLB?]{54}$/)
        .optional(),

      name: z.string().trim().max(60).optional(),
      minutes: z.number().min(5).max(480).optional(),
      personalization: z.boolean().optional(),
      spoken: z.boolean().optional(),
      voiceRate: z.number().min(0.5).max(1.2).optional(),
      voicePitch: z.number().min(0.3).max(1.2).optional(),
    }),
    habits: z.object({ category: z.string().max(120).optional() }),
    reflections: z.object({ content: z.string().min(1).max(10000) }),
  };
  const schema = schemas[kind];
  const result = schema
    ? (partial ? schema.partial() : schema).passthrough().parse(data)
    : data;
  if (
    kind === "goals" &&
    typeof result.progress === "number" &&
    typeof result.target === "number" &&
    result.progress > result.target
  )
    throw new Error("Progress cannot exceed the target.");
  if (
    kind === "courses" &&
    Array.isArray(result.lessons) &&
    new Set(result.lessons.map((l: any) => l.id)).size !== result.lessons.length
  )
    throw new Error("Every lesson must have a unique identifier.");
  return result;
}
