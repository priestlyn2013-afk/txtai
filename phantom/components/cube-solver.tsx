"use client";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  LoaderCircle,
  RotateCcw,
  Save,
  Volume2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge, PanelTitle, useApp } from "./shared";
const faces = ["U", "R", "F", "D", "L", "B"];
const names = ["Up", "Right", "Front", "Down", "Left", "Back"];
const empty = () => faces.map((f) => "????" + f + "????").join("");
export function describeMove(move: string) {
  const face = names[faces.indexOf(move[0])]?.toLowerCase() || "unknown";
  return `Turn only the ${face} face ${move.endsWith("2") ? "one hundred and eighty degrees" : move.endsWith("'") ? "ninety degrees counterclockwise" : "ninety degrees clockwise"}, as viewed looking directly at that face. Keep the whole cube in the same orientation.`;
}
export function CubeSolver() {
  const { prefs, savePrefs, edit, speak, toast } = useApp();
  const [state, setState] = useState<string>(
      typeof prefs.cubeDraft === "string" && prefs.cubeDraft.length === 54
        ? prefs.cubeDraft
        : empty(),
    ),
    [paint, setPaint] = useState("U"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [example, setExample] = useState(prefs.cubeDraftExample === true),
    [solution, setSolution] = useState<{
      moves: string[];
      states: string[];
      algorithm: string;
    } | null>(null),
    [step, setStep] = useState(0);
  const worker = useRef<Worker | null>(null),
    deadline = useRef<ReturnType<typeof setTimeout> | null>(null),
    requestId = useRef(0);
  useEffect(
    () => () => {
      worker.current?.terminate();
      if (deadline.current) clearTimeout(deadline.current);
    },
    [],
  );
  function run(action: "solve" | "example") {
    worker.current?.terminate();
    if (deadline.current) clearTimeout(deadline.current);
    setError("");
    setBusy(true);
    const id = ++requestId.current,
      w = new Worker("/cube-worker.js");
    worker.current = w;
    const stop = () => {
      if (deadline.current) clearTimeout(deadline.current);
      w.terminate();
      setBusy(false);
    };
    w.onmessage = (e) => {
      const d = e.data;
      if (d.id !== id || id !== requestId.current || d.loading) return;
      stop();
      if (d.error) {
        setError(d.error);
        return;
      }
      if (action === "example") {
        setState(d.state);
        setExample(true);
        setSolution(null);
        setStep(0);
      } else {
        setSolution(d);
        setStep(0);
        savePrefs({ cubeDraft: state, cubeDraftExample: example }).catch(
          () => {},
        );
      }
    };
    w.onerror = () => {
      stop();
      setError(
        "The local solver could not start. Reload and retry; no cube state was sent to an AI service.",
      );
    };
    deadline.current = setTimeout(() => {
      stop();
      setError(
        "The solver took longer than 30 seconds and was stopped. Recheck your stickers and retry.",
      );
    }, 30000);
    w.postMessage({ id, action, state });
  }
  const display = solution ? solution.states[step] : state,
    filled = [...state].filter((c) => c !== "?").length;
  return (
    <section className="panel cube-tool" id="cube-solver">
      <PanelTitle
        title="Solve a real 3×3"
        action={<Badge color="green">LOCAL · NO API KEY</Badge>}
      />
      <p>
        Enter your cube’s actual stickers. The solver checks the state and
        verifies the solution before showing it. This is a deterministic solving
        tool, not a camera or an AI guess.
      </p>
      <details className="cube-instructions">
        <summary>How to enter the faces correctly</summary>
        <p>
          Choose a fixed top (U) and front (F). Each letter represents the color
          of that face’s center. Enter each grid as if looking directly at that
          face: left to right, top to bottom. Look directly at the back and
          bottom rather than through the cube, then return to your original
          top/front orientation. The swatches below are a standard example color
          scheme; map letters to your own centers if your cube differs.
        </p>
      </details>
      <div className="cube-palette" aria-label="Sticker palette">
        {faces.map((f, i) => (
          <button
            key={f}
            className={paint === f ? "selected" : ""}
            aria-pressed={paint === f}
            onClick={() => setPaint(f)}
            disabled={!!solution || busy}
          >
            <i className={"sticker-color color-" + f} />
            {names[i]} ({f})
          </button>
        ))}
      </div>
      <div className="cube-faces">
        {faces.map((f, i) => (
          <div className="cube-face" key={f}>
            <h4>
              {names[i]} ({f})
            </h4>
            <div className="sticker-grid">
              {Array.from({ length: 9 }, (_, j) => {
                const index = i * 9 + j;
                return (
                  <button
                    key={j}
                    className={"sticker-color color-" + display[index]}
                    disabled={j === 4 || busy || !!solution}
                    aria-label={`${names[i]} sticker ${j + 1}: ${display[index] === "?" ? "unknown" : display[index]}`}
                    onClick={() => {
                      setState(
                        (s) => s.slice(0, index) + paint + s.slice(index + 1),
                      );
                      setError("");
                    }}
                  >
                    {display[index] === "?" ? "?" : display[index]}
                    {j === 4 && <small>center</small>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {example && (
        <div className="inline-notice">
          PRACTICE EXAMPLE — this scramble is generated locally. It does not
          represent your physical cube.
        </div>
      )}
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      {!solution ? (
        <>
          <div className="button-row cube-actions">
            <button
              className="primary"
              disabled={busy || filled < 54}
              onClick={() => run("solve")}
            >
              {busy ? (
                <LoaderCircle size={16} className="spin" />
              ) : (
                <Check size={16} />
              )}{" "}
              {busy ? "Computing & checking…" : "Solve this cube"}
            </button>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => run("example")}
            >
              Load practice scramble
            </button>
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                savePrefs({ cubeDraft: state, cubeDraftExample: example })
                  .then(() => toast("Cube entry saved."))
                  .catch(() => {})
              }
            >
              <Save size={14} /> Save entry
            </button>
            <button
              className="text-button"
              disabled={busy}
              onClick={() => {
                setState(empty());
                setExample(false);
                setError("");
              }}
            >
              Clear entry
            </button>
          </div>
          <small>
            {filled} / 54 stickers entered. Computation runs in a separate
            browser worker; the rest of PHANTOM stays usable.
          </small>
        </>
      ) : (
        <div className="cube-solution">
          <Badge color="green">SOLUTION VERIFIED BY SIMULATION</Badge>
          <h3>
            {solution.moves.length
              ? step === solution.moves.length
                ? "Sequence complete. Compare your physical cube."
                : `Move ${step + 1} of ${solution.moves.length}: ${solution.moves[step]}`
              : "This entered cube is already solved."}
          </h3>
          {step < solution.moves.length && (
            <>
              <p>{describeMove(solution.moves[step])}</p>
              <button
                className="secondary"
                onClick={() => speak(describeMove(solution.moves[step]))}
              >
                <Volume2 size={15} /> Listen to move
              </button>
            </>
          )}
          <p className="algorithm">
            {solution.moves.map((m, i) => (
              <span
                className={i === step ? "active" : i < step ? "done" : ""}
                key={i}
              >
                {m}{" "}
              </span>
            ))}
          </p>
          <div className="button-row cube-actions">
            <button
              className="secondary"
              disabled={!step}
              onClick={() => setStep((s) => s - 1)}
            >
              <ArrowLeft size={14} /> Previous state
            </button>
            <button
              className="primary"
              disabled={step >= solution.moves.length}
              onClick={() => setStep((s) => s + 1)}
            >
              I made that move <ArrowRight size={14} />
            </button>
            <button
              className="secondary"
              onClick={() => {
                edit("notes", undefined, {
                  title: example ? "Practice cube solution" : "My 3×3 solution",
                  subject: "Practical skills",
                  content: `${example ? "PRACTICE EXAMPLE\n" : ""}Entered state (URFDLB):\n${state}\n\nVerified sequence:\n${solution.algorithm || "Already solved"}\n\nKeep the same top and front orientation. This is a simulation, not camera verification of physical execution.`,
                });
              }}
            >
              <Copy size={14} /> Save to notes
            </button>
            <button
              className="text-button"
              onClick={() => {
                setSolution(null);
                setStep(0);
              }}
            >
              <RotateCcw size={14} /> Edit / enter a new state
            </button>
          </div>
          <small>
            The grids show the predicted state after {step} moves, not a live
            observation. If your cube differs, stop and correct or re-enter its
            actual state.
          </small>
        </div>
      )}
    </section>
  );
}
