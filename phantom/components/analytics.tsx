"use client";
import { mastery } from "@/lib/domain";
import {
  BrainCircuit,
  ChartNoAxesCombined,
  History,
  Target,
} from "lucide-react";
import { useState } from "react";
import { Badge, Empty, PanelTitle, SectionTitle, useApp } from "./shared";
export function Analytics() {
  const { items, page, go } = useApp();
  const [range, setRange] = useState(7);
  const after = Date.now() - range * 86400000,
    filtered = items.filter((x) => new Date(x.created_at).getTime() >= after),
    sessions = filtered.filter(
      (x) => x.kind === "focus_sessions" && x.data.status === "completed",
    ),
    attempts = filtered.filter((x) => x.kind === "assessment_attempts"),
    total = attempts.reduce((s, x) => s + x.data.total, 0),
    correct = attempts.reduce((s, x) => s + x.data.correct, 0),
    minutes = Math.floor(
      sessions.reduce((s, x) => s + (x.data.elapsed || 0), 0) / 60,
    ),
    subjects = [
      ...new Set(
        items
          .filter(
            (x) => x.kind === "courses" || x.kind === "assessment_attempts",
          )
          .map((x) => x.data.subject)
          .filter(Boolean),
      ),
    ];
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    const date = d.toISOString().slice(0, 10);
    return {
      label: d.toLocaleDateString("en-US", { weekday: "short" }),
      value: Math.floor(
        sessions
          .filter((x) => x.created_at.slice(0, 10) === date)
          .reduce((s, x) => s + (x.data.elapsed || 0), 0) / 60,
      ),
      date,
    };
  });
  const max = Math.max(30, ...days.map((x) => x.value));
  return (
    <>
      <SectionTitle
        eyebrow="EVIDENCE OF YOUR EFFORT"
        title={
          page === "reports"
            ? "Your week, in perspective."
            : "Progress you can understand."
        }
        description="Activity is not mastery. See what you’ve practiced, understood, and retained."
        action={
          <select
            value={range}
            onChange={(e) => setRange(Number(e.target.value))}
            aria-label="Analytics date range"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        }
      />
      <div className="stats-grid">
        {[
          {
            l: "Focused learning",
            v: minutes + " min",
            d: "Completed focus sessions only",
          },
          {
            l: "Assessment accuracy",
            v: total ? Math.round((correct / total) * 100) + "%" : "—",
            d: total
              ? `${correct} of ${total} questions correct`
              : "Not enough evidence yet",
          },
          {
            l: "Lessons explored",
            v: filtered.filter(
              (x) => x.kind === "lesson_progress" && x.data.completed,
            ).length,
            d: "Activity, not demonstrated mastery",
          },
          {
            l: "Focus sessions",
            v: sessions.length,
            d: "Showing up is a useful start",
          },
        ].map((x) => (
          <section className="stat-card" key={x.l}>
            <span>{x.l}</span>
            <h2>{x.v}</h2>
            <p>{x.d}</p>
          </section>
        ))}
      </div>
      <div className="two-columns">
        <section className="panel activity-chart">
          <PanelTitle
            icon={ChartNoAxesCombined}
            title="Weekly focus activity"
            action={<Badge color="neutral">MINUTES</Badge>}
          />
          <div
            className="bar-chart"
            aria-label="Focus minutes over the last seven days"
          >
            {days.map((d) => (
              <div className="chart-column" key={d.date}>
                <span>{d.value || ""}</span>
                <div className="bar-track">
                  <div
                    style={{
                      height:
                        Math.max((d.value / max) * 100, d.value ? 2 : 0) + "%",
                    }}
                  />
                </div>
                <small>{d.label}</small>
              </div>
            ))}
          </div>
          {!sessions.length && (
            <p className="chart-note">
              Your first completed focus session will appear here.
            </p>
          )}
        </section>
        <section className="panel">
          <PanelTitle icon={BrainCircuit} title="Demonstrated understanding" />
          {subjects.map((s) => {
            const m = mastery(
              items.filter((x) => x.kind === "assessment_attempts"),
              s,
            );
            return (
              <div className="mastery-row" key={s}>
                <div>
                  <h4>{s}</h4>
                  <small>{m.evidence} assessment observations</small>
                </div>
                <Badge
                  color={m.label === "Not assessed" ? "neutral" : "purple"}
                >
                  {m.label}
                </Badge>
              </div>
            );
          })}
          {!subjects.length && (
            <p className="inline-empty">
              Take a diagnostic assessment to begin.
            </p>
          )}
          <p className="metric-note">
            Mastery requires recall, understanding, application, and evidence
            across at least three separate days. Completing lessons alone does
            not establish mastery.
          </p>
        </section>
      </div>
      <section className="panel history-panel">
        <PanelTitle icon={Target} title="Where to go from here" />
        {attempts.length ? (
          <>
            <p className="inline-empty">
              {attempts.filter((x) => x.data.score < 70).length} recent
              assessments scored below 70%. Review feedback, revisit the
              relevant lesson, and try an unfamiliar application.
            </p>
            <button className="secondary" onClick={() => go("assessment")}>
              Review assessment evidence
            </button>
          </>
        ) : (
          <Empty
            icon={Target}
            title="A starting point, not a judgment"
            action={
              <button className="primary" onClick={() => go("assessment")}>
                Take a short diagnostic
              </button>
            }
          >
            There isn’t enough evidence to identify your strengths or recurring
            mistakes yet.
          </Empty>
        )}
      </section>
      <Retention />
    </>
  );
}

export function Retention() {
  const { items } = useApp();
  const reviews = items
      .filter((x) => x.kind === "flashcards")
      .flatMap((x) => x.data.history || []),
    days = new Set(reviews.map((x) => x.at.slice(0, 10)));
  return (
    <div className="callout">
      <History size={22} />
      <div>
        <h4>Retention over time</h4>
        <p>
          {days.size < 2
            ? "Not yet available. Review cards on at least two different days to begin observing recall over time."
            : `${reviews.length} reviews across ${days.size} days. ${Math.round((reviews.filter((x) => x.rating !== "again").length / reviews.length) * 100)}% self-rated successful recalls. Self-ratings are not independently verified.`}
        </p>
      </div>
    </div>
  );
}
