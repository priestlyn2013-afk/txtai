"use client";
import {
  ArrowDownToLine,
  ArrowRight,
  AudioLines,
  Bell,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  Check,
  Copy,
  HelpCircle,
  LoaderCircle,
  LogOut,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Target,
  Trash2,
  User,
  Volume2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Badge,
  Empty,
  IconButton,
  Microphone,
  Orb,
  PanelTitle,
  SectionTitle,
  request,
  useApp,
} from "./shared";
export function Notifications() {
  const { items, go, prefs, savePrefs } = useApp();
  const due =
      prefs.reminders === false
        ? 0
        : items.filter(
            (x) =>
              x.kind === "flashcards" &&
              new Date(x.data.due || 0) <= new Date(),
          ).length,
    goals =
      prefs.reminders === false
        ? []
        : items.filter(
            (x) =>
              x.kind === "goals" &&
              x.data.deadline &&
              new Date(x.data.deadline) < new Date(Date.now() + 3 * 86400000) &&
              (x.data.progress || 0) < (x.data.target || 1),
          ),
    tasks =
      prefs.reminders === false
        ? []
        : items.filter(
            (x) =>
              x.kind === "tasks" &&
              !x.data.completed &&
              x.data.date &&
              x.data.date <= new Date().toISOString().slice(0, 10),
          );
  return (
    <>
      <SectionTitle
        eyebrow="A GENTLE NUDGE"
        title="Stay in the loop."
        description="Useful reminders, grounded in your actual plan."
      />
      <section className="panel">
        {due > 0 && (
          <button className="notification-row" onClick={() => go("flashcards")}>
            <span className="resource-icon">
              <Copy size={21} />
            </span>
            <div>
              <h3>{due} cards are ready for recall</h3>
              <p>A short review is enough to keep ideas in motion.</p>
            </div>
            <ArrowRight size={16} />
          </button>
        )}
        {goals.map((g) => (
          <button
            className="notification-row"
            key={g.id}
            onClick={() => go("goals")}
          >
            <Target size={22} />
            <div>
              <h3>{g.title}</h3>
              <p>
                Target date: {g.data.deadline}. Adjust your plan if you need to.
              </p>
            </div>
            <ArrowRight size={16} />
          </button>
        ))}
        {tasks.map((t) => (
          <button
            className="notification-row"
            key={t.id}
            onClick={() => go("plan")}
          >
            <CalendarDays size={22} />
            <div>
              <h3>{t.title}</h3>
              <p>Scheduled for {t.data.date}</p>
            </div>
            <ArrowRight size={16} />
          </button>
        ))}
        {!due && !goals.length && !tasks.length && (
          <Empty
            icon={Bell}
            title={
              prefs.reminders === false
                ? "Reminders are paused"
                : "A quiet moment"
            }
          >
            You’re all caught up with your current reminders.
          </Empty>
        )}
      </section>
      <section className="panel history-panel">
        <PanelTitle icon={Bell} title="Notification preferences" />
        <label className="toggle-row">
          <div>
            <strong>In-app study reminders</strong>
            <p>
              Show review counts and planning reminders while you’re here. Email
              and push delivery are not connected.
            </p>
          </div>
          <input
            type="checkbox"
            checked={prefs.reminders !== false}
            onChange={(e) =>
              savePrefs({ reminders: e.target.checked }).catch(() => {})
            }
          />
        </label>
      </section>
    </>
  );
}

export function VoiceStudio() {
  const { config, prefs, savePrefs, speak, speaking, stopSpeaking, toast } =
    useApp();
  const [text, setText] = useState(
      "Phantom is online. One concept at a time. Let’s build understanding.",
    ),
    [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]),
    [recording, setRecording] = useState(false),
    [previewing, setPreviewing] = useState(false);
  const welcome = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const load = () =>
      setVoices(
        window.speechSynthesis
          ?.getVoices()
          .filter((v) => v.lang.startsWith("en")) || [],
      );
    load();
    window.speechSynthesis?.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis?.removeEventListener("voiceschanged", load);
      welcome.current?.pause();
    };
  }, []);
  return (
    <>
      <SectionTitle
        eyebrow="KOJI VOICE STUDIO"
        title="A voice. On your terms."
        description="Deep, deliberate, and restrained. Speak when you want. Type when you prefer."
      />
      <div className="two-columns">
        <section className="panel voice-panel">
          <div className="voice-profile">
            <Orb />
            <div>
              <Badge>SELECTED AI VOICE</Badge>
              <h2>KOJI / Low register</h2>
              <p>Masculine · Bass · Calm delivery</p>
            </div>
          </div>
          <div className="waveform">
            {Array.from({ length: 48 }, (_, i) => (
              <i
                key={i}
                style={{
                  height: 12 + Math.sin(i * 1.8) ** 2 * 28 + "px",
                  animationDelay: i * 0.03 + "s",
                }}
                className={previewing ? "playing" : ""}
              />
            ))}
          </div>
          <audio
            ref={welcome}
            src="/audio/koji-welcome.mp3"
            onEnded={() => setPreviewing(false)}
          />
          <button
            className="secondary full"
            onClick={async () => {
              if (previewing) {
                welcome.current?.pause();
                setPreviewing(false);
              } else {
                try {
                  await welcome.current?.play();
                  setPreviewing(true);
                } catch {
                  toast(
                    "Audio could not play. Check your browser’s sound permissions.",
                  );
                }
              }
            }}
          >
            {previewing ? <Pause size={16} /> : <Play size={16} />}{" "}
            {previewing ? "Pause introduction" : "Play selected AI voice"}
          </button>
          <p className="metric-note">
            This introduction uses the AI voice you selected. Live speech uses{" "}
            {config.voice
              ? "the configured OpenAI voice"
              : "your browser’s installed voice"}
            , which may sound different. Exact custom-voice cloning is not
            configured.
          </p>
          <label className="toggle-row">
            <div>
              <strong>Speak KOJI’s replies</strong>
              <p>Text responses remain visible and can always be copied.</p>
            </div>
            <input
              type="checkbox"
              checked={!!prefs.spoken}
              onChange={(e) =>
                savePrefs({ spoken: e.target.checked }).catch(() => {})
              }
            />
          </label>
        </section>
        <section className="panel voice-editor">
          <PanelTitle icon={AudioLines} title="Text to speech" />
          <label>
            Your text
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={4000}
              placeholder="Write something for KOJI to say…"
            />
          </label>
          <div className="compose-options">
            <small>{text.length} / 4,000</small>
            <Microphone onText={(s) => setText((t) => t + " " + s)} />
          </div>
          <div className="button-row">
            <button
              className="primary"
              disabled={!text.trim()}
              onClick={() => (speaking ? stopSpeaking() : speak(text))}
            >
              {speaking ? <Square size={15} /> : <Volume2 size={15} />}{" "}
              {speaking ? "Stop speaking" : "Listen"}
            </button>
            <button
              className="secondary"
              disabled={!config.voice || recording || !text.trim()}
              onClick={async () => {
                setRecording(true);
                try {
                  const r = await fetch("/api/speech", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ text }),
                  });
                  if (!r.ok) {
                    const d = await r.json();
                    throw new Error(d.error);
                  }
                  const url = URL.createObjectURL(await r.blob()),
                    a = document.createElement("a");
                  a.href = url;
                  a.download = "koji-voice.mp3";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 10000);
                } catch (e) {
                  toast((e as Error).message);
                } finally {
                  setRecording(false);
                }
              }}
            >
              <ArrowDownToLine size={15} /> Download MP3
            </button>
          </div>
          {!config.voice && (
            <p className="inline-notice">
              Browser speech is available without an API key. MP3 generation
              requires OPENAI_API_KEY. Voice input may use your browser’s speech
              service.
            </p>
          )}
        </section>
      </div>
      <section className="panel history-panel">
        <PanelTitle
          icon={SlidersHorizontal}
          title="Browser fallback controls"
        />
        <div className="settings-grid">
          <label>
            Installed voice
            <select
              value={prefs.browserVoice || ""}
              onChange={(e) =>
                savePrefs({ browserVoice: e.target.value }).catch(() => {})
              }
            >
              <option value="">Automatic · lower-register English</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.name}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Speaking rate · {prefs.voiceRate || 0.85}
            <input
              type="range"
              min="0.5"
              max="1.2"
              step="0.05"
              value={prefs.voiceRate || 0.85}
              onChange={(e) =>
                savePrefs({ voiceRate: Number(e.target.value) }).catch(() => {})
              }
            />
          </label>
          <label>
            Pitch · {prefs.voicePitch ?? 0.7}
            <input
              type="range"
              min="0.3"
              max="1.2"
              step="0.1"
              value={prefs.voicePitch ?? 0.7}
              onChange={(e) =>
                savePrefs({ voicePitch: Number(e.target.value) }).catch(
                  () => {},
                )
              }
            />
          </label>
        </div>
        <p className="metric-note">
          Pitch and rate apply to browser speech only. Voice availability
          depends on your operating system.
        </p>
      </section>
    </>
  );
}

export function SettingsPage({
  user,
  onLogout,
  onOnboard,
}: {
  user: any;
  onLogout: () => void;
  onOnboard: () => void;
}) {
  const {
    items,
    page,
    prefs,
    savePrefs,
    config,
    act,
    toast,
    edit,
    del,
    demo,
    go,
  } = useApp();
  const [name, setName] = useState(prefs.name || ""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false);
  const memory = items.filter(
    (x) => x.kind === "learning_memory" && x.data.type !== "usage",
  );
  return (
    <>
      <SectionTitle
        eyebrow={
          page === "profile" ? "YOUR LEARNING IDENTITY" : "WORKSPACE CONTROLS"
        }
        title={
          page === "profile"
            ? "Make yourself at home."
            : "Your environment. Your control."
        }
        description="Personalization should be useful, understandable, and yours to change."
      />
      <div className="two-columns">
        <section className="panel settings-panel">
          <PanelTitle icon={User} title="Your profile" />
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await savePrefs({ name });
                toast("Profile saved.");
              } catch {
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Display name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                required
                placeholder="What should KOJI call you?"
              />
            </label>
            <label>
              Email
              <input
                readOnly
                value={user?.email || "Local demo — no account connected"}
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={15} />
              ) : (
                <Check size={15} />
              )}{" "}
              Save profile
            </button>
          </form>
          <button className="secondary full" onClick={onOnboard}>
            Update learning preferences <ArrowRight size={14} />
          </button>
          <div className="privacy-note">
            <ShieldCheck size={19} />
            <p>
              {demo
                ? "This local demo is identified by a private browser cookie, not a verified account. Data persists on this server, but cannot sync between devices. Do not upload sensitive personal information."
                : "Your private records are scoped to your authenticated account using database row-level security."}
            </p>
          </div>
          {config.cloud && (
            <>
              <button className="secondary full" onClick={onLogout}>
                <LogOut size={15} /> Sign out
              </button>
              <form
                className="history-panel"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await request("auth/password", { password });
                    setPassword("");
                    toast("Password changed.");
                  } catch (e) {
                    toast((e as Error).message);
                  }
                }}
              >
                <label>
                  New password
                  <input
                    type="password"
                    minLength={10}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </label>
                <button className="secondary">Update password</button>
              </form>
            </>
          )}
        </section>
        <section className="panel settings-panel">
          <PanelTitle
            icon={SlidersHorizontal}
            title="Services & configuration"
          />
          {[
            {
              l: "Database",
              v: config.cloud
                ? "Supabase configured · RLS enforced"
                : "SQLite · private local demo",
              ok: true,
            },
            {
              l: "Authentication",
              v: config.cloud
                ? "Supabase Auth configured"
                : "Not configured · demo session only",
              ok: config.cloud,
            },
            {
              l: "KOJI language model",
              v: config.ai
                ? "OpenAI key present · request tested on use"
                : "Missing OPENAI_API_KEY",
              ok: config.ai,
            },
            {
              l: "Server text to speech",
              v: config.voice
                ? "OpenAI voice configured"
                : "Browser fallback · selected intro available",
              ok: config.voice,
            },
          ].map((x) => (
            <div className="service-row" key={x.l}>
              <span className={"status-dot " + (!x.ok ? "amber" : "")} />
              <div>
                <strong>{x.l}</strong>
                <small>{x.v}</small>
              </div>
            </div>
          ))}
          <p className="metric-note">
            Presence of credentials is not proof of a successful external
            request. Setup instructions are in phantom/README.md. Keys are read
            only on the server.
          </p>
          <button className="secondary full" onClick={() => go("voice")}>
            <AudioLines size={15} /> Configure voice preferences
          </button>
        </section>
      </div>
      <section className="panel history-panel">
        <PanelTitle
          icon={BrainCircuit}
          title="Learning memory & privacy"
          action={
            <button
              className="text-link"
              onClick={() => edit("learning_memory")}
            >
              <Plus size={14} /> Add memory
            </button>
          }
        />
        <label className="toggle-row">
          <div>
            <strong>Use learning preferences to personalize KOJI</strong>
            <p>
              Only relevant authorized notes, documents, and memory are
              retrieved. Turning this off also excludes learning memory from AI
              context.
            </p>
          </div>
          <input
            type="checkbox"
            checked={prefs.personalization !== false}
            onChange={(e) =>
              savePrefs({ personalization: e.target.checked }).catch(() => {})
            }
          />
        </label>
        {memory.map((m) => (
          <div className="history-row" key={m.id}>
            <BrainCircuit size={17} />
            <div>
              <h4>{m.title}</h4>
              <p>{m.data.content}</p>
            </div>
            <button
              className="text-link"
              onClick={() => edit("learning_memory", m)}
            >
              Correct
            </button>
            <IconButton
              label="Delete memory"
              onClick={() => del(m).catch(() => {})}
            >
              <Trash2 size={14} />
            </IconButton>
          </div>
        ))}
        {!memory.length && (
          <p className="inline-empty">
            No additional learning memory stored. Your preferences are visible
            in your profile.
          </p>
        )}
      </section>
      <section className="panel history-panel danger-zone">
        <PanelTitle icon={ShieldCheck} title="Your data belongs to you" />
        <p>
          Download a copy of your workspace, clear learning history, or erase
          all stored workspace resources. Account identity deletion must
          currently be requested through your Supabase administrator.
        </p>
        <div className="button-row">
          <a className="secondary" href="/api/export" download>
            <ArrowDownToLine size={15} /> Export workspace
          </a>
          <button
            className="secondary"
            onClick={async () => {
              if (
                !confirm(
                  "Delete your assessment history, reviews, learning progress, and focus sessions? Your notes and courses will remain.",
                )
              )
                return;
              try {
                for (const x of items.filter((x) =>
                  [
                    "assessment_attempts",
                    "lesson_progress",
                    "focus_sessions",
                  ].includes(x.kind),
                ))
                  await request("resources/" + x.id, undefined, "DELETE");
                for (const x of items.filter((x) => x.kind === "flashcards"))
                  await request(
                    "resources/" + x.id,
                    {
                      data: {
                        history: [],
                        reviews: 0,
                        correct: 0,
                        interval: 0,
                        due: new Date().toISOString(),
                      },
                    },
                    "PATCH",
                  );
                await act("state");
                toast("Supported learning history cleared.");
              } catch (e) {
                toast((e as Error).message);
              }
            }}
          >
            Clear learning history
          </button>
          <button
            className="danger"
            onClick={async () => {
              const answer = prompt(
                "Permanently erase ALL workspace records? Type DELETE to confirm.",
              );
              if (answer !== "DELETE") return;
              try {
                await act("clear", { confirm: answer });
                toast("Workspace cleared.");
              } catch {}
            }}
          >
            <Trash2 size={15} /> Erase workspace
          </button>
        </div>
      </section>
    </>
  );
}

export function Help() {
  const { go, config, act, toast } = useApp();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <SectionTitle
        eyebrow="A LITTLE CLARITY"
        title="Your PHANTOM field guide."
        description="What works, how it works, and what still needs configuration."
      />
      <div className="two-columns">
        <section className="panel help-panel">
          <PanelTitle icon={BookOpen} title="The learning loop" />
          {[
            [
              "01",
              "Assess",
              "Take a diagnostic. Your actual answers establish a baseline.",
            ],
            [
              "02",
              "Understand",
              "Read a lesson, explain it in your own words, or discuss it with KOJI.",
            ],
            [
              "03",
              "Practice",
              "Answer questions independently and review the explanations.",
            ],
            [
              "04",
              "Remember",
              "Rate flashcard recall honestly. Reviews use a configurable SM-2-style interval.",
            ],
            [
              "05",
              "Improve",
              "Use your evidence to adjust the next session, not to judge your potential.",
            ],
          ].map(([n, t, d]) => (
            <div className="help-step" key={n}>
              <span>{n}</span>
              <div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            </div>
          ))}
        </section>
        <section className="panel help-panel">
          <PanelTitle icon={HelpCircle} title="Good to know" />
          <details open>
            <summary>Is this a real AI tutor?</summary>
            <p>
              KOJI uses server-side OpenAI requests when configured. Right now,
              AI is{" "}
              {config.ai
                ? "configured; external calls are verified when used"
                : "not configured"}
              . Without a key, the app reports the missing configuration and
              never substitutes fake replies.
            </p>
          </details>
          <details>
            <summary>Where does my data live?</summary>
            <p>
              Without Supabase, records live in a SQLite database on this
              server, scoped to a private browser cookie. With Supabase
              configured, login is required and row-level security scopes
              resources to your account.
            </p>
          </details>
          <details>
            <summary>How does voice work?</summary>
            <p>
              The introduction is AI-generated using the selected voice. Live
              replies use OpenAI TTS if configured; otherwise the browser speech
              engine. Speech recognition depends on browser support and
              microphone permission.
            </p>
          </details>
          <details>
            <summary>What does mastery mean?</summary>
            <p>
              Mastery requires high accuracy, correct recall, understanding,
              independent application and evidence on three separate days. It is
              not an IQ score. Current automated assessments are multiple
              choice; free-form reasoning is not independently graded.
            </p>
          </details>
          <details>
            <summary>What isn’t connected yet?</summary>
            <p>
              Web browsing, OCR/image interpretation, push/email notifications,
              account self-deletion, a rich-text collaborative editor and
              managed file storage are not implemented. This release stores
              extracted document text, not original files. See the README for
              the full scope and deployment limits.
            </p>
          </details>
          <button className="secondary full" onClick={() => go("settings")}>
            Open setup & privacy <ArrowRight size={15} />
          </button>
          <button
            className="secondary full"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await act("seed", {});
                toast("Clearly labeled demo materials imported.");
              } catch {
              } finally {
                setBusy(false);
              }
            }}
          >
            Import sample content into empty workspace
          </button>
        </section>
      </div>
      <div className="callout">
        <ShieldCheck size={23} />
        <p>
          PHANTOM supports learning and practical skill development. AI may be
          wrong. It does not measure intelligence and does not replace qualified
          educators or professional advice.
        </p>
      </div>
    </>
  );
}

export function AuthScreen({ onDone }: { onDone: () => Promise<void> }) {
  const [mode, setMode] = useState("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <span className="brand-mark">
          <AudioLines />
        </span>
        <span>PHANTOM</span>
      </div>
      <section className="panel auth-panel">
        <span className="eyebrow">THINK DEEPER. BECOME CAPABLE.</span>
        <h1>
          {mode === "login"
            ? "Welcome back."
            : mode === "register"
              ? "Your next chapter starts here."
              : "Find your way back."}
        </h1>
        <p>
          {mode === "recover"
            ? "We’ll send a secure recovery link to your email."
            : "A private workspace for understanding, practice, and progress."}
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            setMessage("");
            setBusy(true);
            try {
              const d = await request("auth/" + mode, { email, password });
              if (mode === "login") await onDone();
              else setMessage(d.message);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {mode !== "recover" && (
            <label>
              Password · at least 10 characters
              <input
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={10}
                maxLength={128}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          {message && (
            <div className="success-banner" role="status">
              {message}
            </div>
          )}
          <button className="primary full" disabled={busy}>
            {busy ? (
              <LoaderCircle className="spin" size={16} />
            ) : (
              <ArrowRight size={16} />
            )}{" "}
            {mode === "login"
              ? "Sign in"
              : mode === "register"
                ? "Create account"
                : "Send recovery link"}
          </button>
        </form>
        <div className="auth-links">
          {["login", "register", "recover"]
            .filter((x) => x !== mode)
            .map((x) => (
              <button
                className="text-link"
                key={x}
                onClick={() => {
                  setMode(x);
                  setError("");
                  setMessage("");
                }}
              >
                {x === "login"
                  ? "Back to sign in"
                  : x === "register"
                    ? "Create an account"
                    : "Forgot password?"}
              </button>
            ))}
        </div>
        <small className="metric-note">
          Your learning history stays private. Protected by Supabase Auth and
          database row-level security.
        </small>
      </section>
    </div>
  );
}
