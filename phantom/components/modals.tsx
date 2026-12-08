"use client";
import type { Item, Kind } from "@/lib/domain";
import {
  ArrowUpRight,
  Check,
  FileText,
  LoaderCircle,
  Search,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { IconButton, useApp, useDialog, type Modal, type Page } from "./shared";
export function ResourceModal({
  modal,
  close,
}: {
  modal: NonNullable<Modal>;
  close: () => void;
}) {
  useDialog(close);
  const { act, toast } = useApp();
  const { kind, item } = modal;
  const initial: Record<string, any> = {
    title: item?.title || modal.data?.title || "",
    ...item?.data,
    ...modal.data,
  };
  const [values, setValues] = useState<Record<string, any>>(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const field = (
    key: string,
    label: string,
    type = "text",
    required = false,
    placeholder = "",
    extra: any = {},
  ) => (
    <label key={key}>
      {label}
      {type === "textarea" ? (
        <textarea
          value={values[key] ?? ""}
          onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
          required={required}
          placeholder={placeholder}
          maxLength={350000}
          {...extra}
        />
      ) : (
        <input
          type={type}
          value={values[key] ?? ""}
          onChange={(e) =>
            setValues((v) => ({
              ...v,
              [key]:
                type === "number" ? Number(e.target.value) : e.target.value,
            }))
          }
          required={required}
          placeholder={placeholder}
          maxLength={key === "title" ? 200 : 10000}
          {...extra}
        />
      )}
    </label>
  );
  const [lessons, setLessons] = useState(
    (initial.lessons || [])
      .map((l: any) => l.title + "\n" + l.content)
      .join("\n---\n"),
  );
  const singular: Record<string, string> = {
    courses: "course",
    notes: "note",
    documents: "document",
    flashcards: "flashcard",
    tasks: "objective",
    goals: "goal",
    habits: "habit",
    learning_memory: "learning memory",
  };
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={`${item ? "Edit" : "Create"} ${singular[kind] || kind}`}
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">BUILD YOUR WORKSPACE</span>
            <h2>
              {item ? "Edit" : "Create"} {singular[kind] || kind}
            </h2>
          </div>
          <IconButton label="Close editor" onClick={close} disabled={busy}>
            <X size={19} />
          </IconButton>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              const { title, ...data } = values;
              if (kind === "courses") {
                data.lessons = lessons.trim()
                  ? lessons.split(/\n---\n/).map((block: string, i: number) => {
                      const [first, ...rest] = block.trim().split("\n");
                      return {
                        ...initial.lessons?.[i],
                        id: initial.lessons?.[i]?.id || crypto.randomUUID(),
                        title: first,
                        content: rest.join("\n"),
                      };
                    })
                  : [];
                if (data.lessons.some((x: any) => !x.content.trim()))
                  throw new Error(
                    "Each lesson needs a title on its first line and content below.",
                  );
              }
              if (kind === "flashcards" && !item) {
                data.due = new Date().toISOString();
                data.reviews = 0;
                data.interval = 0;
              }
              if (kind === "tasks" && !item) data.completed = false;
              if (
                kind === "goals" &&
                Number(data.progress) > Number(data.target)
              )
                throw new Error("Progress cannot exceed the target.");
              await act(
                item ? "resources/" + item.id : "resources",
                item ? { title, data } : { kind, title, data },
                item ? "PATCH" : "POST",
              );
              toast(`${singular[kind] || "Item"} saved.`);
              close();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {field(
            "title",
            kind === "flashcards" ? "Question" : "Title",
            "text",
            true,
          )}
          {["courses", "notes", "flashcards", "tasks", "documents"].includes(
            kind,
          ) && field("subject", "Subject", "text", false, "e.g. Mathematics")}
          {kind === "courses" && (
            <>
              {field("description", "Description", "textarea", true)}
              {field("objectives", "Learning objectives", "textarea")}
              {field(
                "difficulty",
                "Difficulty",
                "text",
                false,
                "Beginner, Intermediate, Advanced",
              )}
              <label>
                Lessons{" "}
                <small>
                  Each lesson starts with a title, then content on the next
                  line. Separate lessons with a line containing ---.
                </small>
                <textarea
                  className="lesson-editor"
                  value={lessons}
                  onChange={(e) => setLessons(e.target.value)}
                  placeholder={
                    "Lesson one title\nExplain the concept. Include an example and a practice exercise.\n---\nLesson two title\nContinue your learning path."
                  }
                />
              </label>
            </>
          )}
          {["notes", "documents", "learning_memory"].includes(kind) && (
            <>
              {field(
                "content",
                "Content · Markdown headings supported",
                "textarea",
                true,
              )}
              {field("tags", "Tags", "text", false, "Separate with commas")}
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={values.authorized === true}
                  onChange={(e) =>
                    setValues((v) => ({ ...v, authorized: e.target.checked }))
                  }
                />{" "}
                Allow KOJI to retrieve this source when knowledge context is
                enabled
              </label>
            </>
          )}
          {kind === "flashcards" && (
            <>
              {field("answer", "Answer", "textarea", true)}
              {field("explanation", "Explanation", "textarea")}
              {field("deck", "Deck", "text", true, "e.g. Algebra essentials")}
            </>
          )}
          {kind === "tasks" && (
            <div className="settings-grid">
              {field("minutes", "Estimated minutes", "number", true, "", {
                min: 1,
                max: 480,
              })}
              {field("date", "Scheduled date", "date")}
            </div>
          )}
          {kind === "goals" && (
            <>
              {field("description", "Why this matters", "textarea")}
              {field(
                "category",
                "Category",
                "text",
                false,
                "Education, Reading, Organization…",
              )}
              <div className="settings-grid">
                {field("target", "Target", "number", true, "", {
                  min: 1,
                  max: 100000,
                })}
                {field("progress", "Current progress", "number", false, "", {
                  min: 0,
                  max: 100000,
                })}
              </div>
              {field(
                "unit",
                "Unit",
                "text",
                false,
                "e.g. lessons, books, sessions",
              )}
              {field("deadline", "Target date", "date")}
            </>
          )}
          {kind === "habits" &&
            field("category", "Category", "text", false, "e.g. Reading")}
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          <div className="modal-footer">
            <button
              type="button"
              className="secondary"
              onClick={close}
              disabled={busy}
            >
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={15} />
              ) : (
                <Check size={15} />
              )}{" "}
              Save {singular[kind] || "item"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function SearchModal({ close }: { close: () => void }) {
  useDialog(close);
  const { items, go, edit } = useApp();
  const [query, setQuery] = useState(""),
    [kind, setKind] = useState("All"),
    [active, setActive] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const visible = items
    .filter(
      (x) =>
        ![
          "messages",
          "preferences",
          "habit_entries",
          "lesson_progress",
          "focus_sessions",
          "assessment_attempts",
          "ai_usage_records",
        ].includes(x.kind),
    )
    .filter((x) => kind === "All" || x.kind === kind)
    .filter((x) =>
      (x.title + " " + JSON.stringify(x.data))
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .slice(0, 20);
  function open(i: Item) {
    const pages: Partial<Record<Kind, Page>> = {
      courses: "academy",
      notes: "notes",
      documents: "documents",
      flashcards: "flashcards",
      conversations: "tutor",
      tasks: "plan",
      goals: "goals",
      habits: "habits",
      learning_memory: "settings",
    };
    go(pages[i.kind] || "vault");
    if (["notes", "documents", "flashcards", "goals", "tasks"].includes(i.kind))
      edit(i.kind, i);
    close();
  }
  return (
    <div className="modal-backdrop" onClick={close}>
      <section
        className="modal search-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Global search"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="global-search-input">
          <Search size={21} />
          <input
            ref={ref}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Find an idea, lesson, or next step…"
            aria-label="Search all workspace resources"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => Math.min(i + 1, visible.length - 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              }
              if (e.key === "Enter" && visible[active]) open(visible[active]);
            }}
          />
          <IconButton label="Close search" onClick={close}>
            <X size={18} />
          </IconButton>
        </div>
        <div className="search-filters">
          {[
            "All",
            "courses",
            "notes",
            "documents",
            "flashcards",
            "conversations",
            "goals",
          ].map((x) => (
            <button
              key={x}
              className={kind === x ? "active" : ""}
              onClick={() => {
                setKind(x);
                setActive(0);
              }}
            >
              {x}
            </button>
          ))}
        </div>
        <span className="eyebrow">
          {query ? "RESULTS" : "EXPLORE YOUR WORKSPACE"}
        </span>
        <div className="search-results">
          {visible.map((x, i) => (
            <button
              className={i === active ? "selected" : ""}
              key={x.id}
              onClick={() => open(x)}
            >
              <FileText size={17} />
              <span>
                {x.title}
                <small>{x.kind.replace("_", " ")}</small>
              </span>
              <ArrowUpRight size={15} />
            </button>
          ))}
          {!visible.length && (
            <p className="inline-empty">
              No matching resources. Try a different phrase.
            </p>
          )}
        </div>
        <div className="search-footer">
          ↑ ↓ to navigate <span>↵ to open</span>
          <span>esc to close</span>
        </div>
      </section>
    </div>
  );
}

export function Onboarding({ close }: { close: () => void }) {
  useDialog(close);
  const { prefs, savePrefs, go, toast } = useApp();
  const [v, setV] = useState({ ...prefs }),
    [busy, setBusy] = useState(false);
  return (
    <div className="modal-backdrop">
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Learning preferences"
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">LET’S MAKE THIS YOURS</span>
            <h2>A little context. A better start.</h2>
          </div>
          <IconButton label="Skip onboarding" onClick={close}>
            <X size={18} />
          </IconButton>
        </div>
        <p className="muted">
          Preferences guide the experience. Only assessment performance
          establishes ability.
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await savePrefs({ ...v, onboarded: true });
              toast(
                "Preferences saved. Take a diagnostic whenever you’re ready.",
              );
              close();
            } catch {
            } finally {
              setBusy(false);
            }
          }}
        >
          {[
            ["name", "Your name"],
            ["objectives", "What would you like to learn or improve?"],
            ["interests", "Subjects of interest"],
            ["difficulties", "Where do you tend to get stuck?"],
            ["level", "Academic or professional context"],
            ["development", "A personal development goal"],
          ].map(([k, l]) => (
            <label key={k}>
              {l}
              <input
                value={v[k] || ""}
                onChange={(e) => setV({ ...v, [k]: e.target.value })}
                maxLength={500}
              />
            </label>
          ))}
          <div className="settings-grid">
            <label>
              Study time per day (minutes)
              <input
                type="number"
                min={5}
                max={480}
                value={v.minutes || 30}
                onChange={(e) =>
                  setV({ ...v, minutes: Number(e.target.value) })
                }
              />
            </label>
            <label>
              Teaching approach
              <select
                value={v.approach || "Guided learning"}
                onChange={(e) => setV({ ...v, approach: e.target.value })}
              >
                {[
                  "Guided learning",
                  "Socratic questioning",
                  "Direct instruction",
                  "Beginner explanations",
                  "Advanced applications",
                  "Exam preparation",
                ].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="text-button"
              onClick={() => {
                close();
                go("assessment");
              }}
            >
              Try a diagnostic instead
            </button>
            <button className="primary" disabled={busy}>
              Save preferences <Check size={15} />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
