"use client";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  Check,
  Clock,
  Copy,
  GraduationCap,
  Headphones,
  Lightbulb,
  ListChecks,
  MessageSquare,
  NotebookPen,
  Play,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";
import { Badge, DateLine, Empty, PanelTitle, useApp } from "./shared";
import { KojiPortrait, PhantomSigil } from "./brand";
export function Dashboard({ onOnboard }: { onOnboard: () => void }) {
  const { items, go, prefs, edit, act, ask, config } = useApp();
  const tasks = items.filter(
      (x) =>
        x.kind === "tasks" &&
        !x.data.archived &&
        (!x.data.date || x.data.date <= new Date().toISOString().slice(0, 10)),
    ),
    done = tasks.filter((x) => x.data.completed).length,
    courses = items.filter((x) => x.kind === "courses" && !x.data.archived),
    sessions = items.filter(
      (x) => x.kind === "focus_sessions" && x.data.status === "completed",
    ),
    minutes = Math.floor(
      sessions.reduce((s, x) => s + (x.data.elapsed || 0), 0) / 60,
    ),
    attempts = items.filter((x) => x.kind === "assessment_attempts"),
    correct = attempts.reduce((s, x) => s + x.data.correct, 0),
    total = attempts.reduce((s, x) => s + x.data.total, 0),
    due = items.filter(
      (x) => x.kind === "flashcards" && new Date(x.data.due || 0) <= new Date(),
    ).length,
    progress = items.filter(
      (x) => x.kind === "lesson_progress" && x.data.completed,
    );
  const hour = new Date().getHours(),
    greeting =
      hour < 12
        ? "Good morning"
        : hour < 17
          ? "Good afternoon"
          : "Good evening";
  const objectivePercent = tasks.length
    ? Math.round((done / tasks.length) * 100)
    : 0;
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const daily = sessions.filter(
      (s) =>
        new Date(s.updated_at || s.created_at).toDateString() ===
        date.toDateString(),
    );
    return {
      label: date.toLocaleDateString("en", { weekday: "short" }),
      minutes: Math.floor(
        daily.reduce((n, s) => n + (s.data.elapsed || 0), 0) / 60,
      ),
      today: i === 6,
    };
  });
  const peak = Math.max(30, ...week.map((d) => d.minutes));
  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <div className="date-eyebrow">
            <span className="mini-line" />
            <DateLine />
          </div>
          <h1>
            {greeting}, {prefs.name || "Learner"}
            <span className="purple">.</span>
          </h1>
          <p>
            Every small step builds a more capable you. Let’s make today count.
          </p>
        </div>
        <button className="secondary" onClick={() => go("plan")}>
          <CalendarDays size={15} /> My daily plan <ArrowRight size={14} />
        </button>
      </div>
      <div className="hero-grid">
        <section className="hero-card">
          <div className="hero-image-shade" />
          <div className="hero-content">
            <div className="hero-label">
              <span className="status-dot" /> YOUR POTENTIAL. IN PROGRESS.
            </div>
            <h2>
              Build yourself.
              <br />
              Become <span>unstoppable.</span>
            </h2>
            <p>
              Choose something you want to be able to do.
              <br className="desktop-only" /> Your next breakthrough starts
              right here.
            </p>
            <div className="button-row">
              <button className="primary" onClick={() => go("academy")}>
                <Play size={14} fill="currentColor" /> Start learning{" "}
                <ArrowRight size={15} />
              </button>
              <button className="text-button" onClick={() => go("progress")}>
                View your progress <ArrowUpRight size={15} />
              </button>
            </div>
            <div className="learning-cycle">
              <span>UNDERSTAND</span>
              <i />
              <span>PRACTICE</span>
              <i />
              <span>REMEMBER</span>
              <i />
              <span>APPLY</span>
            </div>
          </div>
        </section>
        <section className="koji-card">
          <div className="koji-card-top">
            <span className="eyebrow">YOUR INTELLIGENCE COMPANION</span>
            <span className="status-pill">
              <i />
              {config.ai ? "ONLINE" : "STANDBY"}
            </span>
          </div>
          <div className="koji-card-main">
            <KojiPortrait />
            <div>
              <h2>
                KOJI<span>✦</span>
              </h2>
              <p>
                Your mind. Upgraded.
                <br />
                Your personal learning companion.
              </p>
            </div>
          </div>
          <div className="koji-quote">
            <span>“</span>Let’s find the gaps, connect the dots,
            <br />
            and build understanding that lasts.
          </div>
          <button className="koji-button" onClick={() => go("tutor")}>
            <AudioLines size={17} /> Talk to KOJI <ArrowUpRight size={15} />
          </button>
        </section>
      </div>
      <section className="daily-overview" aria-label="Daily objective progress">
        <div className="daily-copy">
          <span className="eyebrow">YOUR DAILY MOMENTUM</span>
          <h2>
            A little better. <br />
            <span>Every single day.</span>
          </h2>
          <p>
            {tasks.length
              ? `${done} of ${tasks.length} objectives complete. Keep showing up for yourself.`
              : "Start with one objective. Make today yours."}
          </p>
          <button className="text-link" onClick={() => go("plan")}>
            Open your daily plan <ArrowRight size={14} />
          </button>
        </div>
        <div
          className="daily-ring"
          role="img"
          aria-label={`${objectivePercent}% of daily objectives complete`}
          style={
            {
              "--completion": `${objectivePercent * 3.6}deg`,
            } as React.CSSProperties
          }
        >
          <div>
            <PhantomSigil />
            <strong>
              {objectivePercent}
              <small>%</small>
            </strong>
            <span>DAILY OBJECTIVES</span>
          </div>
        </div>
      </section>
      <div className="stats-grid">
        {[
          {
            label: "Learning time",
            value: `${minutes}`,
            unit: "min",
            icon: Clock,
            note: sessions.length
              ? `${sessions.length} completed focus sessions`
              : "Your first session starts the story",
            color: "purple",
          },
          {
            label: "Lessons explored",
            value: String(progress.length),
            unit: "",
            icon: BookOpen,
            note: `${courses.length} courses ready to explore`,
            color: "blue",
          },
          {
            label: "Assessment accuracy",
            value: total ? String(Math.round((correct / total) * 100)) : "—",
            unit: total ? "%" : "",
            icon: Target,
            note: total
              ? `${total} questions answered`
              : "Take a diagnostic to find your baseline",
            color: "green",
          },
          {
            label: "Reviews ready",
            value: String(due),
            unit: "cards",
            icon: Copy,
            note: due
              ? "Strengthen what you’re learning"
              : "All caught up. Nicely done.",
            color: "orange",
          },
        ].map((s) => (
          <section className="stat-card" key={s.label}>
            <div>
              <span>{s.label}</span>
              <span className={"stat-icon " + s.color}>
                <s.icon size={16} />
              </span>
            </div>
            <h2>
              {s.value}
              <small>{s.unit}</small>
            </h2>
            <p>{s.note}</p>
          </section>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-left">
          <section className="panel objectives">
            <PanelTitle
              icon={ListChecks}
              title="Today’s objectives"
              action={
                <span className="muted small-text">
                  {done} of {tasks.length} complete
                </span>
              }
            />
            <div className="progress-track">
              <span
                style={{
                  width: `${tasks.length ? (done / tasks.length) * 100 : 0}%`,
                }}
              />
            </div>
            {tasks.slice(0, 4).map((t) => (
              <div
                className={"task-row " + (t.data.completed ? "is-done" : "")}
                key={t.id}
              >
                <button
                  className={"checkbox " + (t.data.completed ? "checked" : "")}
                  aria-label={
                    "Mark " +
                    t.title +
                    (t.data.completed ? " incomplete" : " complete")
                  }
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
                  <span>{t.title}</span>
                  <small>
                    {t.data.subject || "Personal objective"}
                    {t.data.demo && " · Sample objective"}
                  </small>
                </div>
                <span className="time-tag">
                  <Clock size={11} />
                  {t.data.minutes || 15} min
                </span>
              </div>
            ))}
            {!tasks.length && (
              <p className="inline-empty">
                Give today a little direction. Add your first objective.
              </p>
            )}
            <button className="add-task" onClick={() => edit("tasks")}>
              <Plus size={14} /> Add an objective
            </button>
          </section>
          <section className="panel continue-panel">
            <PanelTitle
              icon={BookOpen}
              title="Continue learning"
              action={
                <button className="text-link" onClick={() => go("academy")}>
                  View academy <ArrowRight size={13} />
                </button>
              }
            />
            {courses.slice(0, 2).map((c, i) => {
              const completed = progress.filter(
                  (p) => p.data.courseId === c.id,
                ).length,
                all = c.data.lessons?.length || 0;
              return (
                <button
                  className="course-row"
                  key={c.id}
                  onClick={() => go("academy")}
                >
                  <div
                    className={"course-symbol " + (i % 2 ? "green" : "purple")}
                  >
                    {i % 2 ? <Activity size={25} /> : <span>ƒx</span>}
                  </div>
                  <div className="course-row-info">
                    <span className="course-subject">
                      {c.data.subject}
                      {c.data.demo && " · SAMPLE COURSE"}
                    </span>
                    <h4>{c.title}</h4>
                    <div className="course-progress">
                      <div className="progress-track">
                        <span
                          style={{
                            width: `${all ? (completed / all) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <small>
                        {completed}/{all} lessons
                      </small>
                    </div>
                  </div>
                  <span className="resume-arrow">
                    <Play size={13} />
                  </span>
                </button>
              );
            })}
            {!courses.length && (
              <Empty
                title="Make your first learning path"
                action={
                  <button className="secondary" onClick={() => edit("courses")}>
                    Create a course
                  </button>
                }
              >
                Build a course around something you’re curious about.
              </Empty>
            )}
          </section>
        </div>
        <div className="dashboard-right">
          <section className="panel weekly-panel">
            <PanelTitle
              icon={Activity}
              title="Your focus, in motion"
              action={<span className="week-label">LAST 7 DAYS</span>}
            />
            <div className="weekly-summary">
              <strong>
                {week.reduce((n, d) => n + d.minutes, 0)}
                <small>min</small>
              </strong>
              <span>
                Completed focus time
                <br />
                <small>Breaks never count.</small>
              </span>
            </div>
            <div
              className="week-chart"
              role="img"
              aria-label={week
                .map((d) => `${d.label}: ${d.minutes} minutes`)
                .join(", ")}
            >
              {week.map((d, i) => (
                <div
                  className={"week-column " + (d.today ? "today" : "")}
                  key={i}
                >
                  <span className="week-value">{d.minutes || ""}</span>
                  <div className="week-bar-track">
                    <span style={{ height: `${(d.minutes / peak) * 100}%` }} />
                  </div>
                  <small>{d.label}</small>
                </div>
              ))}
            </div>
            {!week.some((d) => d.minutes) && (
              <p className="chart-empty">
                Your first completed session will light up this week.
              </p>
            )}
          </section>
          <section className="panel recommendations">
            <PanelTitle icon={Sparkles} title="A little guidance from KOJI" />
            <div className="recommendation">
              <span className="recommend-icon">
                <Lightbulb size={19} />
              </span>
              <div>
                <Badge color="purple">YOUR NEXT BEST STEP</Badge>
                <h4>
                  {attempts.length
                    ? "Keep understanding in motion"
                    : "Start with what you know"}
                </h4>
                <p>
                  {attempts.length
                    ? `${due} cards are ready for active recall. Try explaining each answer before revealing it.`
                    : "A short diagnostic helps establish your baseline. No grades, no pressure. Just a clearer starting point."}
                </p>
                <button
                  className="text-link"
                  onClick={() =>
                    go(attempts.length ? "flashcards" : "assessment")
                  }
                >
                  {attempts.length
                    ? "Review flashcards"
                    : "Take a 3-question diagnostic"}{" "}
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
            <div className="recommendation small-recommend">
              <span className="recommend-icon green">
                <BrainCircuit size={17} />
              </span>
              <div>
                <h4>Make it your learning environment</h4>
                <p>Tell KOJI what you want to work toward.</p>
                <button className="text-link" onClick={onOnboard}>
                  Personalize your experience <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </section>
          <section className="focus-promo">
            <div>
              <span className="eyebrow">LESS NOISE. MORE DEPTH.</span>
              <h3>One thing at a time.</h3>
              <p>A focused mind is a powerful thing.</p>
              <button className="secondary" onClick={() => go("focus")}>
                <Headphones size={14} /> Enter Focus Center{" "}
                <ArrowUpRight size={13} />
              </button>
            </div>
            <div className="focus-rings">
              <Headphones size={27} />
            </div>
          </section>
        </div>
      </div>
      <section className="quick-actions">
        <span className="eyebrow">MAKE YOUR NEXT MOVE</span>
        <div>
          {[
            {
              icon: NotebookPen,
              label: "Capture a thought",
              sub: "Create a note",
              click: () => edit("notes"),
            },
            {
              icon: Copy,
              label: "Make it memorable",
              sub: "Create flashcards",
              click: () => edit("flashcards"),
            },
            {
              icon: GraduationCap,
              label: "Learn a practical skill",
              sub: "Try a hands-on path",
              click: () => go("academy"),
            },
            {
              icon: MessageSquare,
              label: "Think it through",
              sub: "Ask KOJI",
              click: () =>
                ask(
                  "Help me identify what I understand and where I need practice.",
                ),
            },
          ].map((x) => (
            <button key={x.label} onClick={x.click}>
              <span className="quick-icon">
                <x.icon size={19} />
              </span>
              <span>
                <strong>{x.label}</strong>
                <small>{x.sub}</small>
              </span>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
