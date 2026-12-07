import type { Kind } from "./domain";
export const demoSeed: {
  kind: Kind;
  title: string;
  data: Record<string, any>;
}[] = [
  {
    kind: "courses",
    title: "The foundations of algebra",
    data: {
      subject: "Mathematics",
      difficulty: "Beginner",
      description:
        "Build a strong foundation. Understand the why behind every equation.",
      objectives:
        "Solve linear equations and translate everyday problems into algebra.",
      demo: true,
      lessons: [
        {
          id: "variables",
          title: "Thinking in variables",
          content:
            "A variable is a symbol for a value. In x + 3 = 8, x represents 5. Variables let us describe relationships without knowing every number in advance.\n\nExample: if a notebook costs p dollars, three notebooks cost 3p.\n\nPractice: Write an expression for the price of four notebooks and a $2 pen.",
        },
        {
          id: "equations",
          title: "Keeping equations in balance",
          content:
            "An equation is a statement of equality. Think of a balanced scale: changing both sides in the same way keeps it balanced.\n\nExample: 2x + 4 = 12. Subtract 4 from both sides: 2x = 8. Divide both sides by 2: x = 4.\n\nPractice: Solve 3x + 7 = 22. Explain why each step preserves equality.",
        },
        {
          id: "application",
          title: "From words to mathematical models",
          content:
            "Start by identifying the unknown. Define a variable, express the relationship, solve, and check your answer against the original situation.\n\nExample: A service charges $5 plus $2 per hour. With $17, you can buy 6 hours: 5 + 2h = 17.\n\nPractice: A taxi costs $4 plus $3 per mile. How far can you travel for $25?",
        },
      ],
    },
  },
  {
    kind: "courses",
    title: "The remarkable world of cells",
    data: {
      subject: "Biology",
      difficulty: "Beginner",
      description: "Explore the structures that make life possible.",
      objectives:
        "Describe cell structures and explain how plants transform light into stored energy.",
      demo: true,
      lessons: [
        {
          id: "cells",
          title: "Inside a living cell",
          content:
            "Cells are the basic units of life. A cell membrane regulates movement in and out. The cytoplasm contains structures that perform essential functions. In eukaryotic cells, the nucleus contains most of the genetic material.\n\nCompare: How is a membrane different from a rigid wall?",
        },
        {
          id: "energy",
          title: "How plants capture energy",
          content:
            "Photosynthesis uses light energy to help turn carbon dioxide and water into sugars, releasing oxygen. It occurs in chloroplasts. Plants also perform cellular respiration, releasing usable energy from sugars.\n\nPractice: Predict what happens when a plant has water and carbon dioxide but no light.",
        },
      ],
    },
  },
  {
    kind: "notes",
    title: "The Feynman technique",
    data: {
      subject: "Learning science",
      content:
        "1. Choose a concept you want to understand.\n2. Explain it using simple language.\n3. Notice where your explanation becomes vague.\n4. Return to the source, then explain again.\n\nA useful self-check: Can I give a new example without looking at my notes?",
      tags: "learning, understanding",
      authorized: true,
      demo: true,
    },
  },
  {
    kind: "notes",
    title: "Equations are balanced relationships",
    data: {
      subject: "Mathematics",
      content:
        "An equation is not an instruction to calculate. It states that two expressions have the same value. Apply the same valid operation to both sides to preserve equality.\n\nRelated: The Feynman technique — explain why the operation works, not just the steps.",
      tags: "algebra, foundations",
      authorized: true,
      demo: true,
    },
  },
  {
    kind: "flashcards",
    title: "What does a variable represent?",
    data: {
      answer:
        "A symbol that stands for a value, which may be unknown or may change.",
      explanation: "For example, x in x + 3 = 8 represents 5.",
      subject: "Mathematics",
      deck: "Algebra essentials",
      due: new Date(0).toISOString(),
      interval: 0,
      reviews: 0,
      demo: true,
    },
  },
  {
    kind: "flashcards",
    title: "Why apply the same operation to both sides?",
    data: {
      answer: "To preserve equality between the two expressions.",
      explanation: "Think of a balanced scale: equal changes keep it balanced.",
      subject: "Mathematics",
      deck: "Algebra essentials",
      due: new Date(0).toISOString(),
      interval: 0,
      reviews: 0,
      demo: true,
    },
  },
  {
    kind: "flashcards",
    title: "Where does photosynthesis occur?",
    data: {
      answer: "In chloroplasts.",
      explanation: "Chloroplasts contain chlorophyll, which absorbs light.",
      subject: "Biology",
      deck: "Living systems",
      due: new Date(0).toISOString(),
      interval: 0,
      reviews: 0,
      demo: true,
    },
  },
  {
    kind: "tasks",
    title: "Explore your first algebra lesson",
    data: { completed: false, subject: "Mathematics", minutes: 15, demo: true },
  },
  {
    kind: "tasks",
    title: "Practice active recall with 3 flashcards",
    data: { completed: false, subject: "Memory", minutes: 5, demo: true },
  },
  {
    kind: "tasks",
    title: "Set a learning intention for this week",
    data: {
      completed: false,
      subject: "Personal development",
      minutes: 5,
      demo: true,
    },
  },
  {
    kind: "goals",
    title: "Build a consistent learning practice",
    data: {
      description: "Understand one new idea at a time. Small sessions count.",
      category: "Education",
      target: 5,
      progress: 0,
      unit: "study sessions",
      deadline: "",
      demo: true,
    },
  },
  {
    kind: "habits",
    title: "Read with intention for 10 minutes",
    data: { category: "Reading", demo: true },
  },
  { kind: "conversations", title: "Welcome to PHANTOM", data: { demo: true } },
  {
    kind: "preferences",
    title: "Learning preferences",
    data: {
      name: "Learner",
      minutes: 30,
      approach: "Guided learning",
      level: "Self-directed learner",
      interests: "Mathematics, Biology",
      objectives: "Build deeper understanding",
      personalization: true,
      onboarded: false,
      spoken: false,
      voiceRate: 0.85,
      voicePitch: 0.7,
    },
  },
];
