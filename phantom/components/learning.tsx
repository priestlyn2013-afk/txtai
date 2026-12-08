"use client";
import type { Item } from "@/lib/domain";
import { assessments } from "@/lib/domain";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCheck,
  ChevronRight,
  CircleCheck,
  FileText,
  HelpCircle,
  History,
  Lightbulb,
  ListChecks,
  LoaderCircle,
  Search,
  Sparkles,
  Target,
  Upload,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { Badge, PanelTitle, SectionTitle, useApp } from "./shared";
export { Academy } from "./academy";
export function Assessments({ initial }: { initial?: string }) {
  const { items, act, toast, go } = useApp();
  const [selected, setSelected] = useState<string | null>(initial || null),
    [answers, setAnswers] = useState<number[]>([]),
    [result, setResult] = useState<Item | null>(null),
    [busy, setBusy] = useState(false);
  const current = assessments.find((x) => x.id === selected),
    attempts = items.filter((x) => x.kind === "assessment_attempts");
  if (current)
    return (
      <>
        <button
          className="back-link"
          onClick={() => {
            setSelected(null);
            setResult(null);
            setAnswers([]);
          }}
        >
          <ArrowLeft size={15} /> Assessment Center
        </button>
        <SectionTitle
          eyebrow="EVIDENCE, NOT ASSUMPTIONS"
          title={current.title}
          description={current.description}
        />
        {result ? (
          <section className="panel assessment-result">
            <Badge color={result.data.score >= 70 ? "green" : "orange"}>
              ASSESSMENT COMPLETE
            </Badge>
            <h2>
              {result.data.correct} / {result.data.total}
            </h2>
            <p>
              {result.data.score}% accuracy. This is one observation, not a
              measure of intelligence.
            </p>
            {result.data.feedback.map((f: any, i: number) => (
              <div className="feedback" key={i}>
                <span className={f.correct ? "green-text" : "orange-text"}>
                  {f.correct ? (
                    <CircleCheck size={18} />
                  ) : (
                    <HelpCircle size={18} />
                  )}
                </span>
                <div>
                  <h4>{f.question}</h4>
                  <strong>
                    {f.correct ? "Correct" : "Review this"} · {f.answer}
                  </strong>
                  <p>{f.explanation}</p>
                </div>
              </div>
            ))}
            <div className="button-row">
              <button className="primary" onClick={() => go("academy")}>
                Continue learning <ArrowRight size={14} />
              </button>
              <button
                className="secondary"
                onClick={() => {
                  setSelected(null);
                  setResult(null);
                  setAnswers([]);
                }}
              >
                Explore assessments
              </button>
            </div>
          </section>
        ) : (
          <form
            className="panel quiz-panel"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                const r = await act("assessment", { id: current.id, answers });
                setResult(r);
                toast(
                  "Assessment saved. Mastery uses evidence across multiple attempts and days.",
                );
              } catch {
              } finally {
                setBusy(false);
              }
            }}
          >
            {"passage" in current && (
              <blockquote>{String(current.passage)}</blockquote>
            )}
            <p className="muted">
              Choose one answer for every question. Work independently before
              asking for help.
            </p>
            {current.questions.map((q, i) => (
              <fieldset className="quiz-question" key={q.q}>
                <legend>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {q.q}
                </legend>
                {q.options.map((option, j) => (
                  <label key={j} className={answers[i] === j ? "selected" : ""}>
                    <input
                      type="radio"
                      required
                      name={"question-" + i}
                      checked={answers[i] === j}
                      onChange={() =>
                        setAnswers((a) => {
                          const b = [...a];
                          b[i] = j;
                          return b;
                        })
                      }
                    />
                    {option}
                  </label>
                ))}
              </fieldset>
            ))}
            <button className="primary" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={15} />
              ) : (
                <CheckCheck size={15} />
              )}{" "}
              Submit assessment
            </button>
          </form>
        )}
      </>
    );
  return (
    <>
      <SectionTitle
        eyebrow="ASSESSMENT CENTER"
        title="Find your starting point."
        description="Understand your gaps. See your progress. Know what to work on next."
      />
      <div className="resource-grid">
        {assessments.map((a) => (
          <section className="panel assessment-card" key={a.id}>
            <span className="resource-icon">
              <ListChecks size={23} />
            </span>
            <Badge color="neutral">{a.subject}</Badge>
            <h3>{a.title}</h3>
            <p>{a.description}</p>
            <div className="card-actions">
              <small>{a.questions.length} questions · Self-paced</small>
              <button
                className="text-link"
                onClick={() => {
                  setSelected(a.id);
                  setAnswers([]);
                  setResult(null);
                }}
              >
                Begin <ArrowRight size={14} />
              </button>
            </div>
          </section>
        ))}
      </div>
      <section className="panel history-panel">
        <PanelTitle icon={History} title="Your assessment history" />
        {attempts.length ? (
          attempts.map((a) => (
            <button
              className="history-row"
              key={a.id}
              onClick={() => {
                setSelected(a.data.assessmentId);
                setResult(a);
              }}
            >
              <span className="resource-icon">
                <ListChecks size={18} />
              </span>
              <div>
                <h4>{a.title}</h4>
                <small>{new Date(a.created_at).toLocaleString()}</small>
              </div>
              <Badge color={a.data.score >= 70 ? "green" : "orange"}>
                {a.data.score}%
              </Badge>
              <ChevronRight size={15} />
            </button>
          ))
        ) : (
          <p className="inline-empty">
            No assessments yet. Your first attempt establishes a baseline, not a
            label.
          </p>
        )}
      </section>
    </>
  );
}

export function Reading() {
  const { items, go, edit, ask } = useApp();
  const [quiz, setQuiz] = useState(false),
    [text, setText] = useState(""),
    [summary, setSummary] = useState("");
  if (quiz) return <Assessments initial="reading" />;
  return (
    <>
      <SectionTitle
        eyebrow="READING ACADEMY"
        title="Read beyond the words."
        description="Understand the meaning. Examine the evidence. Form your own interpretation."
        action={
          <button className="primary" onClick={() => setQuiz(true)}>
            <BookOpen size={15} /> Start comprehension practice
          </button>
        }
      />
      <div className="two-columns">
        <section className="panel reading-workspace">
          <PanelTitle icon={BookOpen} title="Your reading workspace" />
          <label>
            Passage
            <textarea
              className="reading-textarea"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste a passage to read closely, or choose an uploaded document below."
              maxLength={20000}
            />
          </label>
          <label>
            Explain the main idea in your own words
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What is the author's central claim? Which evidence supports it?"
            />
          </label>
          <div className="button-row">
            <button
              className="secondary"
              disabled={!text || !summary}
              onClick={() =>
                edit("notes", undefined, {
                  title: "Reading reflection",
                  content: `PASSAGE\n${text}\n\nMY INTERPRETATION\n${summary}`,
                  subject: "Reading",
                })
              }
            >
              Save reflection
            </button>
            <button
              className="primary"
              disabled={!text || !summary}
              onClick={() =>
                ask(
                  `Evaluate my reading comprehension. Identify supported conclusions and uncertainty. Passage: ${text.slice(0, 9000)}\nMy summary: ${summary.slice(0, 3000)}`,
                )
              }
            >
              <Sparkles size={15} /> Discuss with KOJI
            </button>
          </div>
        </section>
        <div>
          <section className="panel">
            <PanelTitle icon={Lightbulb} title="Read with a purpose" />
            {[
              "What is the main idea?",
              "What evidence supports it?",
              "What is stated, and what is inferred?",
              "Which assumptions should be questioned?",
              "How would I explain this to someone else?",
            ].map((t, i) => (
              <div className="reading-prompt" key={t}>
                <span>{i + 1}</span>
                <p>{t}</p>
              </div>
            ))}
          </section>
          <section className="panel history-panel">
            <PanelTitle icon={FileText} title="Read from your documents" />
            {items
              .filter((x) => x.kind === "documents")
              .map((d) => (
                <button
                  className="history-row"
                  key={d.id}
                  onClick={() => setText(d.data.content || "")}
                >
                  <FileText size={16} />
                  <span>{d.title}</span>
                  <ChevronRight size={14} />
                </button>
              ))}
            <button className="add-task" onClick={() => go("documents")}>
              <Upload size={14} /> Open document library
            </button>
          </section>
        </div>
      </div>
    </>
  );
}

export function Intelligence() {
  const [practice, setPractice] = useState(false);
  if (practice) return <Assessments initial="reasoning" />;
  return (
    <>
      <SectionTitle
        eyebrow="PRACTICAL THINKING SKILLS"
        title="Train how you think."
        description="Reason carefully. Challenge assumptions. Make better-informed decisions. Not an IQ test."
      />
      <div className="resource-grid">
        {[
          {
            i: BrainCircuit,
            t: "Logical reasoning",
            d: "Deduction, conditional reasoning, and identifying assumptions.",
            p: "Practice a logical reasoning exercise with me. Give one problem, wait for my answer, then explain the solution.",
          },
          {
            i: Lightbulb,
            t: "Critical thinking",
            d: "Separate evidence from opinion. Evaluate arguments and credibility.",
            p: "Give me an argument to evaluate. Ask me to identify its evidence, assumptions and possible fallacies.",
          },
          {
            i: Target,
            t: "Strategic thinking",
            d: "Explore constraints, risk, trade-offs, and long-term consequences.",
            p: "Give me a realistic decision-making scenario involving limited resources and trade-offs. Wait for my analysis before providing feedback.",
          },
          {
            i: Search,
            t: "Observation",
            d: "Practice noticing details and comparing information accurately.",
            p: "Create a short text comparison exercise. Ask me to identify differences between two passages, then evaluate my answer.",
          },
          {
            i: Zap,
            t: "Problem solving",
            d: "Break complex challenges into manageable, testable steps.",
            p: "Give me a practical multi-step problem with constraints. Ask me to propose and justify a solution, then critique it.",
          },
        ].map((m, i) => (
          <ThinkingCard
            key={m.t}
            m={m}
            onPractice={() => setPractice(true)}
            index={i}
          />
        ))}
      </div>
      <div className="inline-notice">
        Interactive KOJI exercises require an AI connection. The evidence &
        assumptions assessment is available offline from AI and saves verified
        scores.
      </div>
    </>
  );
}

export function ThinkingCard({
  m,
  onPractice,
  index,
}: {
  m: any;
  onPractice: () => void;
  index: number;
}) {
  const { ask } = useApp();
  return (
    <section className="panel thinking-card">
      <div className="note-top">
        <span className="resource-icon">
          <m.i size={25} />
        </span>
        <span className="mono muted">0{index + 1}</span>
      </div>
      <h3>{m.t}</h3>
      <p>{m.d}</p>
      <button className="text-link" onClick={() => ask(m.p)}>
        Train with KOJI <ArrowRight size={14} />
      </button>
      {index < 2 && (
        <button className="secondary full" onClick={onPractice}>
          Take the reasoning assessment
        </button>
      )}
    </section>
  );
}
