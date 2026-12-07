export const practicalCubeCourse = {
  title: "Solve your first 3×3 cube",
  subject: "Practical skills",
  difficulty: "Beginner",
  description:
    "A cube in your hands. One useful step at a time. No history lecture.",
  objectives:
    "Enter a real 3×3 cube accurately, understand turn notation, and follow a locally verified solution. This is guided execution, not a claim of independent mastery.",
  lessons: [
    {
      id: "hold",
      title: "Set up your cube",
      minutes: 3,
      outcome: "Hold a 3×3 in a consistent orientation.",
      content:
        "1. Pick a fixed front face and a fixed top face. Keep those two faces in the same orientation while entering stickers and following the solution.\n2. Centers define the faces: U = up, R = right, F = front, D = down, L = left, B = back. A sticker letter means the face whose CENTER has that color.\n3. Look directly at each face to enter its 3 × 3 grid, left to right and top to bottom. For the back and bottom, look directly at those faces—not through the cube. Return to your chosen top/front orientation afterward.\n4. Do not peel stickers or twist individual corners. Use legal face turns only.",
      practice:
        "Point to all six centers and name their face letters. Keep the chosen top and front fixed.",
      check: {
        question: "What determines the name of a face?",
        options: [
          "Its center sticker in your chosen orientation",
          "Whichever color is most common on that face",
          "The last face you turned",
        ],
        answer: 0,
        explanation:
          "Centers define the faces. An edge or corner may move, but it does not redefine which direction is front or up.",
      },
    },
    {
      id: "notation",
      title: "Make your first controlled turn",
      minutes: 4,
      outcome: "Read a move and perform its inverse.",
      content:
        "1. R means turn the right face 90° clockwise AS IF you were looking directly at that face. It does not mean turn the whole cube.\n2. R' means a 90° counterclockwise right-face turn. R2 means a 180° right-face turn. The same suffix rules apply to U, F, D, L and B.\n3. Try R, then R'. The stickers should return exactly where they started.\n4. Try U four times. The cube should return to its previous state. If not, stop and check which direction you are turning before using a solution.",
      practice:
        "Do R then R'. Explain the difference between U, U' and U2 without looking.",
      check: {
        question: "What does R' mean?",
        options: [
          "Rotate the whole cube to the right",
          "Turn only the right face 90° counterclockwise, viewed directly",
          "Turn the right face twice",
        ],
        answer: 1,
        explanation:
          "A prime mark reverses the quarter-turn. Clockwise and counterclockwise are viewed directly at the face being turned.",
      },
    },
    {
      id: "capture",
      title: "Enter your actual stickers",
      minutes: 5,
      outcome: "Describe a legal cube state without guessing.",
      content:
        "1. Open the 3×3 solver below the learning path (or from the Academy). Select a center-color letter in the palette and paint every matching sticker on all six grids. Centers are already fixed.\n2. Use nine stickers for each face letter, including its center. Unknown stickers must be filled; do not assume an unseen side is solved.\n3. Check the back and bottom carefully. Click Solve this cube. The worker checks counts, cubie combinations, corner twists, edge flips, and permutation parity before solving.\n4. If validation fails, re-enter the state rather than following a guessed sequence. The practice scramble is explicitly an example, not a scan of your cube.",
      practice:
        "Enter all six faces from your physical cube. Use the local verification result to catch input mistakes.",
      check: {
        question: "The solver reports an impossible state. What should you do?",
        options: [
          "Follow a random algorithm anyway",
          "Recheck sticker entry and face orientation",
          "Pretend the back is solved",
        ],
        answer: 1,
        explanation:
          "A legal scramble always has a legal state. Input mistakes, especially back/bottom orientation, are common. A physically twisted piece can also make a state impossible.",
      },
    },
    {
      id: "execute",
      title: "Follow, check, and repeat",
      minutes: 10,
      outcome: "Execute a verified sequence and compare the result.",
      content:
        "1. Keep the same top and front orientation you used for entry. Start with the first move, not a move in the middle.\n2. Follow one instruction at a time. Use Listen to move if you prefer spoken directions. The grid is a simulation, not a live camera reading.\n3. After each turn, compare your physical cube with the predicted state. If they differ, undo the last move before continuing. If you are unsure where the mismatch began, enter the current state and solve again.\n4. At the end, each face should have one center color. Save the solution to your notes if useful.\n5. To learn independently rather than only follow instructions, scramble again and practice notation without looking. Ask KOJI for a beginner-method course once live AI is configured; the two-phase solution here is a solving tool, not a memorization-friendly beginner algorithm.",
      practice:
        "Solve a real cube with the checked sequence. Then repeat a notation drill without assistance.",
      check: {
        question:
          "The simulated grid and your cube no longer match. What is safest?",
        options: [
          "Continue faster",
          "Turn the whole cube and keep going",
          "Undo and verify the last move, or re-enter the current state",
        ],
        answer: 2,
        explanation:
          "A solution applies to exactly the entered state and orientation. Continuing after a mismatch compounds the error.",
      },
    },
  ],
};
