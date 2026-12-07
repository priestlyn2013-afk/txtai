"use client";
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  Check,
  Copy,
  Flame,
  NotebookPen,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import {
  Badge,
  Content,
  Empty,
  IconButton,
  PanelTitle,
  SectionTitle,
  useApp,
} from "./shared";
export function Planner() {
  const { items, act, edit, del } = useApp();
  const tasks = items.filter((x) => x.kind === "tasks"),
    [filter, setFilter] = useState("All");
  return (
    <>
      <SectionTitle
        eyebrow="MAKE SPACE FOR WHAT MATTERS"
        title="Your daily plan"
        description="Small, intentional steps. A day you can actually follow."
        action={
          <button className="primary" onClick={() => edit("tasks")}>
            <Plus size={16} /> Add objective
          </button>
        }
      />
      <div className="tabs">
        {["All", "To do", "Completed"].map((x) => (
          <button
            key={x}
            className={filter === x ? "active" : ""}
            onClick={() => setFilter(x)}
          >
            {x}
          </button>
        ))}
      </div>
      <section className="panel">
        {tasks
          .filter(
            (t) =>
              filter === "All" ||
              (filter === "Completed" ? t.data.completed : !t.data.completed),
          )
          .map((t) => (
            <div className="task-row" key={t.id}>
              <button
                className={"checkbox " + (t.data.completed ? "checked" : "")}
                aria-label="Toggle completion"
                onClick={() =>
                  act(
                    "resources/" + t.id,
                    { data: { completed: !t.data.completed } },
                    "PATCH",
                  ).catch(() => {})
                }
              >
                {t.data.completed && <Check size={12} />}
              </button>
              <div>
                <h4>{t.title}</h4>
                <small>
                  {t.data.subject || "Personal objective"} ·{" "}
                  {t.data.minutes || 15} min {t.data.date && "· " + t.data.date}
                </small>
              </div>
              <button className="text-link" onClick={() => edit("tasks", t)}>
                Edit
              </button>
              <IconButton
                label="Delete objective"
                onClick={() => del(t).catch(() => {})}
              >
                <Trash2 size={15} />
              </IconButton>
            </div>
          ))}
        {!tasks.length && (
          <Empty icon={CalendarDays} title="A clear day ahead">
            Add an objective to start planning.
          </Empty>
        )}
      </section>
      <ReviewSummary />
    </>
  );
}

export function ReviewSummary() {
  const { items, go } = useApp();
  const due = items.filter(
    (x) => x.kind === "flashcards" && new Date(x.data.due || 0) <= new Date(),
  );
  return (
    <div className="callout">
      <Copy size={22} />
      <div>
        <h4>{due.length} cards ready for review</h4>
        <p>
          Active recall strengthens retrieval. Add a short review to your plan.
        </p>
      </div>
      <button className="secondary" onClick={() => go("flashcards")}>
        Review now <ArrowRight size={14} />
      </button>
    </div>
  );
}

export { Focus } from "./focus";

export function Development() {
  const { items, page, edit, act, del, toast } = useApp();
  const [reflection, setReflection] = useState("");
  const goals = items.filter((x) => x.kind === "goals" && !x.data.archived),
    habits = items.filter((x) => x.kind === "habits"),
    entries = items.filter((x) => x.kind === "habit_entries"),
    today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <SectionTitle
        eyebrow="SMALL ACTIONS. LASTING CHANGE."
        title={
          page === "habits"
            ? "Build a rhythm, not a streak."
            : page === "goals"
              ? "Direction for your development."
              : "Become, one day at a time."
        }
        description="Choose meaningful goals. Practice consistently. Reflect without judgment."
        action={
          <button
            className="primary"
            onClick={() => edit(page === "habits" ? "habits" : "goals")}
          >
            <Plus size={15} /> {page === "habits" ? "New habit" : "New goal"}
          </button>
        }
      />
      {page !== "habits" && (
        <div className="resource-grid">
          {goals.map((g) => {
            const percentage = Math.min(
              100,
              Math.round(
                ((g.data.progress || 0) / Math.max(1, g.data.target || 1)) *
                  100,
              ),
            );
            return (
              <section className="panel goal-card" key={g.id}>
                <div className="note-top">
                  <span className="resource-icon">
                    <Target size={22} />
                  </span>
                  <Badge color={percentage === 100 ? "green" : "purple"}>
                    {percentage === 100
                      ? "Complete"
                      : g.data.category || "Personal development"}
                  </Badge>
                </div>
                <h3>{g.title}</h3>
                <p>{g.data.description}</p>
                <div className="progress-track">
                  <span style={{ width: percentage + "%" }} />
                </div>
                <div className="goal-numbers">
                  <span>
                    {g.data.progress || 0} / {g.data.target || 1}{" "}
                    {g.data.unit || "steps"}
                  </span>
                  <strong>{percentage}%</strong>
                </div>
                {g.data.deadline && (
                  <small className="muted">Target: {g.data.deadline}</small>
                )}
                <div className="card-actions">
                  <button
                    className="text-link"
                    onClick={() => edit("goals", g)}
                  >
                    Update progress <ArrowRight size={14} />
                  </button>
                  <IconButton
                    label="Archive goal"
                    onClick={() =>
                      act(
                        "resources/" + g.id,
                        { data: { archived: true } },
                        "PATCH",
                      ).catch(() => {})
                    }
                  >
                    <Bookmark size={14} />
                  </IconButton>
                  <IconButton
                    label="Delete goal"
                    onClick={() => del(g).catch(() => {})}
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </section>
            );
          })}
          {!goals.length && (
            <Empty
              icon={Target}
              title="What would you like to work toward?"
              action={
                <button className="secondary" onClick={() => edit("goals")}>
                  Create goal
                </button>
              }
            >
              Choose a goal you can break into small, measurable steps.
            </Empty>
          )}
        </div>
      )}
      {page !== "goals" && (
        <section className="panel history-panel">
          <PanelTitle
            icon={Flame}
            title="Your daily rhythm"
            action={
              <button className="text-link" onClick={() => edit("habits")}>
                <Plus size={14} /> Add habit
              </button>
            }
          />
          {habits.map((h) => {
            const checked = entries.some(
              (x) => x.data.habitId === h.id && x.data.date === today,
            );
            return (
              <div className="task-row" key={h.id}>
                <button
                  className={"checkbox " + (checked ? "checked" : "")}
                  aria-label={"Check in " + h.title}
                  onClick={() => act("habit", { id: h.id }).catch(() => {})}
                >
                  {checked && <Check size={12} />}
                </button>
                <div>
                  <h4>{h.title}</h4>
                  <small>
                    {entries.filter((x) => x.data.habitId === h.id).length}{" "}
                    recorded days · Every return counts
                  </small>
                </div>
                <button className="text-link" onClick={() => edit("habits", h)}>
                  Edit
                </button>
                <IconButton
                  label="Delete habit"
                  onClick={() => del(h).catch(() => {})}
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
            );
          })}
          {!habits.length && (
            <p className="inline-empty">
              Add a small action you would like to return to regularly.
            </p>
          )}
        </section>
      )}
      {page === "development" && (
        <section className="panel reflection-panel">
          <PanelTitle
            icon={NotebookPen}
            title="A weekly moment of reflection"
          />
          <p>
            What improved? What felt difficult? What will you change next week?
          </p>
          <textarea
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="No judgment. Just useful observations."
            maxLength={10000}
          />
          <button
            className="primary"
            disabled={!reflection.trim()}
            onClick={async () => {
              try {
                await act("resources", {
                  kind: "reflections",
                  title: "Weekly reflection · " + today,
                  data: { content: reflection },
                });
                setReflection("");
                toast("Reflection saved.");
              } catch {}
            }}
          >
            Save reflection
          </button>
          {items
            .filter((x) => x.kind === "reflections")
            .map((r) => (
              <div className="feedback" key={r.id}>
                <div>
                  <h4>{r.title}</h4>
                  <Content text={r.data.content} />
                </div>
                <IconButton
                  label="Delete reflection"
                  onClick={() => del(r).catch(() => {})}
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
            ))}
        </section>
      )}
    </>
  );
}
