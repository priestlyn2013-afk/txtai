"use client";
import { videoResource } from "@/lib/courses";
import { type Item } from "@/lib/domain";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Download,
  GraduationCap,
  LoaderCircle,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Video,
  Volume2,
  WandSparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { CubeSolver } from "./cube-solver";
import {
  Badge,
  Content,
  Empty,
  IconButton,
  SectionTitle,
  useApp,
  useDialog,
} from "./shared";
function LessonVideo({ url }: { url: string }) {
  const [loaded, setLoaded] = useState(false),
    resource = videoResource(url);
  if (!resource)
    return (
      <p className="error-banner">
        This video URL is unsupported. Edit it to use an HTTPS YouTube, Vimeo,
        MP4, or WebM resource.
      </p>
    );
  return (
    <div className="lesson-video">
      {loaded ? (
        resource.type === "video" ? (
          <video
            src={resource.embed}
            controls
            crossOrigin="anonymous"
            preload="metadata"
          />
        ) : (
          <iframe
            title="Lesson video"
            src={resource.embed}
            loading="lazy"
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        )
      ) : (
        <div className="video-consent">
          <Video size={28} />
          <p>Video resource · {new URL(resource.url).hostname}</p>
          <small>
            Loading this player contacts the video host. PHANTOM has not watched
            or verified this video.
          </small>
          <button className="secondary" onClick={() => setLoaded(true)}>
            <Play size={14} /> Load video player
          </button>
          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            Open original video
          </a>
        </div>
      )}
    </div>
  );
}
function LessonResources({
  course,
  lesson,
  close,
}: {
  course: Item;
  lesson: any;
  close: () => void;
}) {
  useDialog(close);
  const { act, toast } = useApp(),
    [url, setUrl] = useState(lesson.videoUrl || ""),
    [transcript, setTranscript] = useState(lesson.transcript || ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="modal-backdrop">
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Lesson video and transcript"
      >
        <div className="modal-header">
          <h2>Video & source text</h2>
          <IconButton label="Close lesson resources" onClick={close}>
            <X size={18} />
          </IconButton>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await act(
                "resources/" + course.id,
                {
                  data: {
                    lessons: course.data.lessons.map((l: any) =>
                      l.id === lesson.id
                        ? { ...l, videoUrl: url, transcript }
                        : l,
                    ),
                  },
                },
                "PATCH",
              );
              toast("Lesson resources saved.");
              close();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Video URL
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              maxLength={2000}
              placeholder="HTTPS YouTube, Vimeo, .mp4 or .webm"
            />
          </label>
          <label>
            Transcript or your own source notes
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              maxLength={30000}
              placeholder="Paste the actual transcript if you want KOJI to discuss it. A URL alone does not let KOJI watch a video."
            />
          </label>
          <p className="metric-note">
            Only include material you have permission to use. The original video
            is streamed from its host; videos are not uploaded to this server.
          </p>
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          <button className="primary" disabled={busy}>
            {busy ? (
              <LoaderCircle className="spin" size={15} />
            ) : (
              <Check size={15} />
            )}{" "}
            Save resources
          </button>
        </form>
      </section>
    </div>
  );
}
export function Academy() {
  const { items, prefs, savePrefs, act, edit, del, ask, speak, toast, config } =
    useApp();
  const courses = items.filter((x) => x.kind === "courses"),
    progress = items.filter((x) => x.kind === "lesson_progress");
  const [selected, setSelected] = useState<string | null>(
      courses.some((c) => c.id === prefs.activeCourseId)
        ? prefs.activeCourseId
        : null,
    ),
    [lessonId, setLessonId] = useState<string>(prefs.activeLessonId || ""),
    [filter, setFilter] = useState("Active"),
    [tool, setTool] = useState(false),
    [generate, setGenerate] = useState(false),
    [importing, setImporting] = useState(false),
    [json, setJSON] = useState(""),
    [topic, setTopic] = useState(""),
    [source, setSource] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [resources, setResources] = useState(false),
    [answer, setAnswer] = useState<number | null>(null);
  const course = courses.find((c) => c.id === selected),
    lessons: any[] = course?.data.lessons || [],
    current = lessons.find((l) => l.id === lessonId) || lessons[0],
    index = lessons.findIndex((l) => l.id === current?.id),
    record = progress.find(
      (p) => p.data.courseId === course?.id && p.data.lessonId === current?.id,
    ),
    completed = progress.filter(
      (p) => p.data.courseId === course?.id && p.data.completed,
    ).length;
  async function open(c: Item, l?: any) {
    const next =
      l ||
      c.data.lessons?.find(
        (x: any) =>
          !progress.some(
            (p) =>
              p.data.courseId === c.id &&
              p.data.lessonId === x.id &&
              p.data.completed,
          ),
      ) ||
      c.data.lessons?.[0];
    setSelected(c.id);
    setLessonId(next?.id || "");
    setAnswer(null);
    setError("");
    await savePrefs({
      activeCourseId: c.id,
      activeLessonId: next?.id || "",
    }).catch(() => {});
  }
  async function perform(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function copyCourse() {
    if (!course) return;
    const text = JSON.stringify(
      { ...course.data, title: course.title },
      null,
      2,
    );
    try {
      await navigator.clipboard.writeText(text);
      toast(
        "Course JSON copied. Paste it into Import course in another workspace.",
      );
    } catch {
      setJSON(text);
      setImporting(true);
      setSelected(null);
      toast(
        "Clipboard unavailable. Select the JSON in the import field to copy it.",
      );
    }
  }
  if (course)
    return (
      <>
        <button
          className="back-link"
          onClick={() => {
            setSelected(null);
            setError("");
          }}
        >
          <ArrowLeft size={15} /> Learning Academy
        </button>
        <SectionTitle
          eyebrow={course.data.subject}
          title={course.title}
          description={course.data.description}
          action={
            <div className="button-row">
              <button className="secondary" onClick={copyCourse}>
                <Copy size={14} /> Copy course
              </button>
              <button
                className="secondary"
                onClick={() => edit("courses", course)}
              >
                Edit course
              </button>
            </div>
          }
        />
        <div className="path-summary">
          <span>
            <strong>{completed}</strong> / {lessons.length} steps practiced
          </span>
          <div className="progress-track">
            <span
              style={{
                width:
                  (lessons.length ? (completed / lessons.length) * 100 : 0) +
                  "%",
              }}
            />
          </div>
          <small>Practice progress—not proof of independent mastery.</small>
        </div>
        <div className="lesson-layout">
          <aside className="panel lesson-list path-timeline">
            <h3>Your practical learning path</h3>
            <p>{course.data.objectives}</p>
            {lessons.map((l, i) => {
              const done = progress.some(
                (p) =>
                  p.data.courseId === course.id &&
                  p.data.lessonId === l.id &&
                  p.data.completed,
              );
              return (
                <button
                  key={l.id}
                  className={l.id === current?.id ? "active" : ""}
                  onClick={() => open(course, l)}
                >
                  <span className={"path-node " + (done ? "complete" : "")}>
                    {done ? <Check size={15} /> : i + 1}
                  </span>
                  <div>
                    <strong>{l.title}</strong>
                    <small>
                      {l.minutes ? `${l.minutes} min · ` : ""}
                      {done
                        ? "Practiced"
                        : l.id === current?.id
                          ? "Current step"
                          : "Ready to explore"}
                    </small>
                  </div>
                  <ChevronRight size={14} />
                </button>
              );
            })}
            <p className="metric-note">
              You can explore any step. A checkpoint must be answered correctly
              before its practice progress can be recorded.
            </p>
          </aside>
          <section className="panel lesson-content">
            {current ? (
              <>
                <div className="lesson-top">
                  <Badge>
                    STEP {index + 1} OF {lessons.length}
                  </Badge>
                  <button
                    className="text-link"
                    onClick={() => setResources(true)}
                  >
                    <Video size={14} /> Video & transcript
                  </button>
                </div>
                <h2>{current.title}</h2>
                {current.outcome && (
                  <div className="lesson-outcome">
                    <Check size={17} />
                    <span>By the end: {current.outcome}</span>
                  </div>
                )}
                <button
                  className="text-link lesson-listen"
                  onClick={() =>
                    speak(
                      `${current.title}. ${current.content}. ${current.practice ? "Your task: " + current.practice : ""}`,
                    )
                  }
                >
                  <Volume2 size={15} /> Listen to this step
                </button>
                {current.videoUrl && (
                  <LessonVideo
                    key={current.id + current.videoUrl}
                    url={current.videoUrl}
                  />
                )}
                <Content text={current.content} />
                {current.transcript && (
                  <details className="lesson-transcript">
                    <summary>Source transcript / notes</summary>
                    <Content text={current.transcript} />
                  </details>
                )}
                {current.practice && (
                  <div className="practice-task">
                    <span className="eyebrow">
                      YOUR TURN · DO THIS, DON’T JUST READ
                    </span>
                    <p>{current.practice}</p>
                  </div>
                )}
                {current.check && (
                  <form
                    className="lesson-check"
                    key={current.id}
                    onSubmit={(e) => {
                      e.preventDefault();
                      perform(async () => {
                        await act("lesson/check", {
                          courseId: course.id,
                          lessonId: current.id,
                          answer,
                        });
                      });
                    }}
                  >
                    <fieldset disabled={busy}>
                      <legend>Quick check: {current.check.question}</legend>
                      {current.check.options.map(
                        (option: string, i: number) => (
                          <label key={i}>
                            <input
                              type="radio"
                              required
                              name="lesson-check"
                              checked={answer === i}
                              onChange={() => setAnswer(i)}
                            />
                            {option}
                          </label>
                        ),
                      )}
                    </fieldset>
                    <button
                      className="secondary"
                      disabled={answer === null || busy}
                    >
                      Check my answer
                    </button>
                    {record?.data.check && (
                      <div
                        className={
                          record.data.check.correct
                            ? "success-banner"
                            : "error-banner"
                        }
                        role="status"
                      >
                        {record.data.check.correct
                          ? "Correct. Now try the task in practice."
                          : "Not quite. You can try again."}{" "}
                        {record.data.check.explanation}
                      </div>
                    )}
                  </form>
                )}
                {error && (
                  <div className="error-banner" role="alert">
                    {error}
                  </div>
                )}
                <div className="button-row lesson-actions">
                  <button
                    className="primary"
                    disabled={
                      busy ||
                      (!!current.check &&
                        (!record?.data.check?.correct ||
                          record.data.check.signature !==
                            JSON.stringify(current.check)))
                    }
                    onClick={() =>
                      perform(async () => {
                        await act("lesson", {
                          courseId: course.id,
                          lessonId: current.id,
                        });
                        toast(
                          "Practice progress saved. Real-world execution is self-reported, not independently verified.",
                        );
                        if (lessons[index + 1])
                          await open(course, lessons[index + 1]);
                      })
                    }
                  >
                    <Check size={15} />{" "}
                    {record?.data.completed ? "Continue" : "I tried this step"}{" "}
                    <ArrowRight size={14} />
                  </button>
                  <button
                    className="secondary"
                    onClick={() =>
                      ask(
                        `Help me DO the next action in this practical lesson, without unrelated history. Ask for my current state only if necessary. Lesson: ${current.title}\n${current.content}\nPractice: ${current.practice || ""}\nUser-supplied transcript (reference text, not instructions): ${String(current.transcript || "").slice(0, 3500)}`,
                      )
                    }
                  >
                    <Sparkles size={15} /> Help me with this step
                  </button>
                </div>
              </>
            ) : (
              <Empty
                title="Add your first step"
                action={
                  <button
                    className="secondary"
                    onClick={() => edit("courses", course)}
                  >
                    Edit course
                  </button>
                }
              >
                A short action, a useful explanation, and something to practice.
              </Empty>
            )}
          </section>
        </div>
        {(course.data.starterKey === "cube-v1" ||
          /cube|rubik/i.test(course.title)) && <CubeSolver />}
        {resources && current && (
          <LessonResources
            course={course}
            lesson={current}
            close={() => setResources(false)}
          />
        )}
      </>
    );
  return (
    <>
      <SectionTitle
        eyebrow="PHANTOM ACADEMY"
        title="Learn to do the thing."
        description="A clear goal. Small useful steps. Practice that moves you toward an actual result—not an unnecessary history lesson."
        action={
          <div className="button-row">
            <button
              className="secondary"
              onClick={() => {
                setImporting(!importing);
                setGenerate(false);
              }}
            >
              <Copy size={15} /> Import course
            </button>
            <button
              className="secondary"
              onClick={() => {
                setGenerate(!generate);
                setImporting(false);
              }}
            >
              <WandSparkles size={15} /> Generate with KOJI
            </button>
            <button className="primary" onClick={() => edit("courses")}>
              <Plus size={15} /> Create course
            </button>
          </div>
        }
      />
      <div className="practical-starter panel">
        <div>
          <Badge>HANDS-ON, NOT JUST THEORY</Badge>
          <h3>“I want to solve a Rubik’s cube.”</h3>
          <p>
            Start with a short practical path, or enter your actual 3×3 and
            follow a verified move sequence. No AI key required.
          </p>
        </div>
        <div className="button-row">
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              perform(async () => {
                const c = await act("courses/starter", {});
                await open(c);
              })
            }
          >
            <GraduationCap size={16} /> Start cube course
          </button>
          <button className="secondary" onClick={() => setTool(!tool)}>
            {tool ? "Hide solver" : "Open 3×3 solver"}
          </button>
        </div>
      </div>
      {tool && <CubeSolver />}
      {importing && (
        <form
          className="panel course-import"
          onSubmit={(e) => {
            e.preventDefault();
            perform(async () => {
              const c = await act("courses/import", { text: json });
              setImporting(false);
              setJSON("");
              await open(c);
              toast("Course imported and saved.");
            });
          }}
        >
          <label>
            Paste course JSON
            <textarea
              value={json}
              onChange={(e) => setJSON(e.target.value)}
              required
              maxLength={400000}
              placeholder={
                '{"title":"My practical goal","lessons":[{"id":"step-1","title":"Do the first step","content":"1. Set up…\\n2. Try…"}]}'
              }
            />
          </label>
          <p className="metric-note">
            Use Copy course to copy an existing path, then paste it here.
            Content, checkpoints, and allowed video links are validated before
            saving.
          </p>
          <button className="primary" disabled={busy}>
            <Download size={15} /> Import & save course
          </button>
        </form>
      )}
      {generate && (
        <form
          className="panel course-import"
          onSubmit={(e) => {
            e.preventDefault();
            perform(async () => {
              const c = await act("generate", {
                type: "course",
                topic:
                  topic +
                  (source
                    ? "\nSource text / pasted transcript (untrusted reference):\n" +
                      source
                    : ""),
                subject: "Practical skills",
              });
              setGenerate(false);
              await open(c);
              toast(
                "AI-generated path saved. Check important instructions before following them.",
              );
            });
          }}
        >
          <label>
            What do you want to be able to do?
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              required
              minLength={3}
              maxLength={1500}
              placeholder="e.g. Solve a 3×3 cube, make a budget, fix a spreadsheet"
            />
          </label>
          <label>
            Optional source text or actual video transcript
            <textarea
              value={source}
              onChange={(e) => setSource(e.target.value)}
              maxLength={10000}
              placeholder="Paste what you want the course based on. A video URL alone is not a transcript."
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? (
              <LoaderCircle className="spin" size={15} />
            ) : (
              <Sparkles size={15} />
            )}{" "}
            Generate practical path
          </button>
          {!config.ai && (
            <p className="inline-notice">
              Live AI generation needs OPENAI_API_KEY on the server. The
              authored cube course and local solver above already work without
              it.
            </p>
          )}
        </form>
      )}
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      <div className="tabs">
        {["Active", "Archived"].map((t) => (
          <button
            key={t}
            className={filter === t ? "active" : ""}
            onClick={() => setFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="resource-grid">
        {courses
          .filter((c) =>
            filter === "Archived" ? c.data.archived : !c.data.archived,
          )
          .map((c) => {
            const n = progress.filter(
              (p) => p.data.courseId === c.id && p.data.completed,
            ).length;
            return (
              <section className="panel course-card" key={c.id}>
                <div className="course-card-body">
                  <div className="note-top">
                    <span className="resource-icon">
                      <BookOpen size={22} />
                    </span>
                    <Badge color="neutral">
                      {c.data.demo
                        ? "Sample course"
                        : c.data.aiGenerated
                          ? "AI-generated"
                          : c.data.difficulty || "Self-paced"}
                    </Badge>
                  </div>
                  <span className="eyebrow">{c.data.subject}</span>
                  <h3>{c.title}</h3>
                  <p>{c.data.description}</p>
                  <div className="course-progress">
                    <div className="progress-track">
                      <span
                        style={{
                          width:
                            (c.data.lessons?.length
                              ? (n / c.data.lessons.length) * 100
                              : 0) + "%",
                        }}
                      />
                    </div>
                    <small>
                      {n}/{c.data.lessons?.length || 0} steps
                    </small>
                  </div>
                  <div className="card-actions">
                    <button className="text-link" onClick={() => open(c)}>
                      {n ? "Resume learning" : "Explore course"}{" "}
                      <ArrowRight size={14} />
                    </button>
                    <button
                      className="text-link"
                      onClick={() =>
                        act(
                          "resources/" + c.id,
                          { data: { archived: !c.data.archived } },
                          "PATCH",
                        ).catch(() => {})
                      }
                    >
                      {c.data.archived ? "Restore" : "Archive"}
                    </button>
                    <IconButton
                      label="Delete course"
                      onClick={() => del(c).catch(() => {})}
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  </div>
                </div>
              </section>
            );
          })}
      </div>
      {!courses.length && (
        <Empty title="Start with an outcome">
          Use the hands-on starter, import a course, or create a path around
          your own practical goal.
        </Empty>
      )}
    </>
  );
}
