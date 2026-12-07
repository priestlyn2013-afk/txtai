"use client";
import { timerRemaining } from "@/lib/domain";
import {
  ArrowRight,
  Check,
  Coffee,
  Headphones,
  History,
  Pause,
  Play,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge, PanelTitle, SectionTitle, useApp } from "./shared";
const activeStatuses = ["running", "paused"];
function formatTime(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
export function FocusCoordinator() {
  const { items, page, act, go, refresh, serverOffset } = useApp(),
    [now, setNow] = useState(Date.now()),
    working = useRef(false),
    retryAfter = useRef(0);
  const active = items.find(
    (x) =>
      x.kind === "focus_sessions" && activeStatuses.includes(x.data.status),
  );
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const remaining = active
    ? timerRemaining(active.data, now + serverOffset)
    : 0;
  useEffect(() => {
    if (
      active &&
      active.data.status === "running" &&
      (active.data.phase || "work") === "work" &&
      active.data.autoBreak &&
      remaining === 0 &&
      !working.current &&
      Date.now() > retryAfter.current
    ) {
      working.current = true;
      act("focus", { action: "next", id: active.id })
        .catch((error) => {
          retryAfter.current =
            Date.now() +
            (/another tab|Finish this interval/.test(error.message)
              ? 1500
              : 30000);
          refresh().catch(() => {});
        })
        .finally(() => {
          working.current = false;
        });
    }
  }, [
    active?.id,
    active?.data.status,
    active?.data.phase,
    active?.data.endsAt,
    remaining,
  ]);
  if (!active || page === "focus") return null;
  return (
    <button
      className="focus-dock"
      onClick={() => go("focus")}
      aria-label="Return to active focus timer"
    >
      {active.data.phase === "break" ? (
        <Coffee size={17} />
      ) : (
        <Headphones size={17} />
      )}
      <span>
        {active.data.status === "paused"
          ? "Paused"
          : active.data.phase === "break"
            ? "Break"
            : "Focus"}
        <strong>{formatTime(remaining)}</strong>
      </span>
      <ArrowRight size={15} />
    </button>
  );
}
export function Focus() {
  const { items, act, prefs, savePrefs, toast, serverOffset } = useApp();
  const [minutes, setMinutes] = useState(prefs.focusMinutes || 25),
    [breakMinutes, setBreakMinutes] = useState(prefs.breakMinutes || 5),
    [autoBreak, setAutoBreak] = useState(prefs.focusAutoBreak !== false),
    [objective, setObjective] = useState(""),
    [taskId, setTaskId] = useState(""),
    [now, setNow] = useState(Date.now()),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const active = items.find(
      (x) =>
        x.kind === "focus_sessions" && activeStatuses.includes(x.data.status),
    ),
    history = items.filter(
      (x) =>
        x.kind === "focus_sessions" &&
        ["completed", "cancelled"].includes(x.data.status),
    ),
    phase = active?.data.phase || "work",
    remaining = active
      ? timerRemaining(active.data, now + serverOffset)
      : minutes * 60,
    phaseDuration =
      active?.data.phaseDuration || active?.data.duration || minutes * 60,
    ratio = active
      ? Math.max(0, Math.min(1, (phaseDuration - remaining) / phaseDuration))
      : 0;
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  async function action(action: string) {
    setBusy(true);
    setError("");
    try {
      await act("focus", {
        action,
        id: active?.id,
        minutes,
        breakMinutes,
        autoBreak,
        taskId: taskId || undefined,
        title: objective || "Focused learning",
      });
      if (action === "start")
        await savePrefs({
          focusMinutes: minutes,
          breakMinutes,
          focusAutoBreak: autoBreak,
        });
      if (action === "finish")
        toast(
          "Session saved. Only focused work time counts toward learning minutes; breaks are excluded.",
        );
    } catch (error) {
      setError(
        (error as Error).message ||
          "The timer could not be updated. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <SectionTitle
        eyebrow="PHANTOM FOCUS"
        title="Work. Rest. Return with intention."
        description="One task. A clear mind. Your work and breaks, kept in sync."
      />
      <div className="focus-layout">
        <section
          className={
            "panel timer-panel " + (phase === "break" ? "break-phase" : "")
          }
        >
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          <Badge color={active?.data.status === "running" ? "green" : "purple"}>
            {!active
              ? "READY WHEN YOU ARE"
              : remaining === 0
                ? phase === "break"
                  ? "BREAK COMPLETE"
                  : "WORK COMPLETE"
                : active.data.status === "paused"
                  ? "PAUSED"
                  : phase === "break"
                    ? "IN BREAK"
                    : "IN FOCUS"}
          </Badge>
          <div className="focus-mode-label">
            <span className={phase === "work" ? "selected" : ""}>
              Deep focus
            </span>
            <span className={phase === "break" ? "selected" : ""}>
              Rest & recharge
            </span>
          </div>
          <div
            className="timer-circle"
            style={{ "--progress": ratio * 360 + "deg" } as React.CSSProperties}
          >
            <div>
              <span className="timer-digits">{formatTime(remaining)}</span>
              <small>
                {active
                  ? phase === "break"
                    ? "Rest. No learning minutes are counted."
                    : active.title
                  : "Make room for one useful task."}
              </small>
            </div>
          </div>
          <div
            className="interval-dots"
            aria-label={`${active?.data.completedWorkIntervals || 0} completed work intervals`}
          >
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={
                  i < Math.min(4, active?.data.completedWorkIntervals || 0)
                    ? "complete"
                    : ""
                }
              />
            ))}
          </div>
          {!active ? (
            <>
              <button
                className="primary"
                disabled={busy}
                onClick={() => action("start")}
              >
                <Play size={15} /> Begin focus session
              </button>
              <div className="interval-options">
                {[15, 25, 45, 60].map((m) => (
                  <button
                    key={m}
                    className={minutes === m ? "active" : ""}
                    onClick={() => setMinutes(m)}
                  >
                    {m} min
                  </button>
                ))}
              </div>
              <label className="timer-objective">
                Choose a daily objective (optional)
                <select
                  value={taskId}
                  onChange={(e) => {
                    setTaskId(e.target.value);
                    const task = items.find((t) => t.id === e.target.value);
                    if (task) setObjective(task.title);
                  }}
                >
                  <option value="">A custom focus intention</option>
                  {items
                    .filter((t) => t.kind === "tasks" && !t.data.completed)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </select>
              </label>
              <label className="timer-objective">
                Session intention
                <input
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  maxLength={200}
                  placeholder="What will you give your attention to?"
                />
              </label>
              <div className="focus-duration-fields">
                <label>
                  Work (minutes)
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={minutes}
                    onChange={(e) =>
                      setMinutes(
                        Math.min(180, Math.max(1, Number(e.target.value) || 1)),
                      )
                    }
                  />
                </label>
                <label>
                  Break (minutes)
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={breakMinutes}
                    onChange={(e) =>
                      setBreakMinutes(
                        Math.min(60, Math.max(1, Number(e.target.value) || 1)),
                      )
                    }
                  />
                </label>
              </div>
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={autoBreak}
                  onChange={(e) => setAutoBreak(e.target.checked)}
                />{" "}
                Start my break automatically when work ends
              </label>
            </>
          ) : (
            <>
              <p className="focus-cycle-summary">
                {active.data.completedWorkIntervals || 0} work intervals
                completed · {Math.floor((active.data.workElapsed || 0) / 60)}{" "}
                banked work minutes
              </p>
              <div className="button-row center">
                {remaining > 0 && (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      action(
                        active.data.status === "paused" ? "resume" : "pause",
                      )
                    }
                  >
                    {active.data.status === "paused" ? (
                      <Play size={15} />
                    ) : (
                      <Pause size={15} />
                    )}{" "}
                    {active.data.status === "paused" ? "Resume" : "Pause"}
                  </button>
                )}
                {remaining === 0 && (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => action("next")}
                  >
                    {phase === "work" ? (
                      <Coffee size={15} />
                    ) : (
                      <Play size={15} />
                    )}{" "}
                    {phase === "work"
                      ? "Start break"
                      : "Start next work interval"}
                  </button>
                )}
                <button
                  className={remaining === 0 ? "secondary" : "primary"}
                  disabled={busy}
                  onClick={() => action("finish")}
                >
                  <Check size={15} /> Complete session
                </button>
              </div>
              <button
                className="text-link"
                disabled={busy || phase === "break"}
                onClick={() => action("distraction")}
              >
                Log a distraction ({active.data.distractions || 0})
              </button>
              <button
                className="text-button muted"
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "Cancel this session? It will not count as completed learning time.",
                    )
                  )
                    action("cancel");
                }}
              >
                Cancel session
              </button>
            </>
          )}
          <p className="timer-footnote">
            Saved on the server. Automatic breaks catch up to the original
            deadline when a tab wakes. The next work interval always waits for
            your confirmation. No background alarm is promised when the app is
            closed.
          </p>
        </section>
        <div>
          <section className="panel">
            <PanelTitle icon={Headphones} title="One practical objective" />
            {[
              "Choose an action you can actually finish—not just a topic to read.",
              "Work until the interval ends. Pause when you really need to step away.",
              "Take your break. Rest time never inflates learning-time reports.",
              "Start another work interval deliberately, or complete and save your session.",
            ].map((t, i) => (
              <div className="reading-prompt" key={t}>
                <span>{i + 1}</span>
                <p>{t}</p>
              </div>
            ))}
          </section>
          <section className="panel history-panel">
            <PanelTitle icon={History} title="Recent sessions" />
            {history.slice(0, 8).map((s) => (
              <div className="history-row" key={s.id}>
                <span className="resource-icon">
                  <Headphones size={17} />
                </span>
                <div>
                  <h4>{s.title}</h4>
                  <small>
                    {new Date(s.created_at).toLocaleDateString()} ·{" "}
                    {Math.floor((s.data.elapsed || 0) / 60)} min focused ·
                    breaks excluded
                  </small>
                </div>
                <Badge
                  color={s.data.status === "completed" ? "green" : "neutral"}
                >
                  {s.data.status}
                </Badge>
              </div>
            ))}
            {!history.length && (
              <p className="inline-empty">
                Your completed work intervals will appear here.
              </p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
