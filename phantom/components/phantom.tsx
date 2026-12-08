"use client";
import type { Item } from "@/lib/domain";
import {
  Activity,
  ArrowUpRight,
  AudioLines,
  Bell,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Copy,
  FileText,
  Flame,
  Folder,
  GraduationCap,
  Headphones,
  HelpCircle,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  LoaderCircle,
  Menu,
  MessageSquare,
  NotebookPen,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  TrendingUp,
  User,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Analytics } from "./analytics";
import { Dashboard } from "./dashboard";
import { PhantomSigil } from "./brand";
import { FocusCoordinator } from "./focus";
import { Flashcards, Vault } from "./knowledge";
import { Academy, Assessments, Intelligence, Reading } from "./learning";
import { Onboarding, ResourceModal, SearchModal } from "./modals";
import { Development, Focus, Planner } from "./productivity";
import {
  Ctx,
  IconButton,
  request,
  type AppContext,
  type Config,
  type Modal,
  type Page,
} from "./shared";
import {
  AuthScreen,
  Help,
  Notifications,
  SettingsPage,
  VoiceStudio,
} from "./system";
import { Tutor } from "./tutor";
const groups = [
  {
    label: "OVERVIEW",
    links: [
      ["dashboard", "Dashboard", LayoutDashboard],
      ["plan", "Daily plan", CalendarDays],
      ["notifications", "Notifications", Bell],
    ],
  },
  {
    label: "INTELLIGENCE",
    links: [
      ["tutor", "KOJI AI Tutor", BrainCircuit],
      ["academy", "Learning Academy", GraduationCap],
      ["reading", "Reading Academy", BookOpen],
      ["intelligence", "Intelligence Development", Zap],
      ["assessment", "Assessment Center", ListChecks],
    ],
  },
  {
    label: "KNOWLEDGE",
    links: [
      ["vault", "Knowledge Vault", Folder],
      ["notes", "Notes", NotebookPen],
      ["flashcards", "Flashcards", Copy],
      ["conversations", "Saved Conversations", MessageSquare],
      ["documents", "Documents", FileText],
    ],
  },
  {
    label: "PRODUCTIVITY",
    links: [
      ["focus", "Focus Center", Headphones],
      ["goals", "Goals", Target],
      ["habits", "Habits", Flame],
      ["development", "Personal Development", TrendingUp],
    ],
  },
  {
    label: "ANALYTICS",
    links: [
      ["progress", "Learning Progress", ChartNoAxesCombined],
      ["performance", "Performance", Activity],
      ["reports", "Weekly Reports", CalendarDays],
    ],
  },
  {
    label: "SYSTEM",
    links: [
      ["profile", "Profile", User],
      ["settings", "Settings", Settings],
      ["voice", "Voice studio", AudioLines],
      ["help", "Help & Support", HelpCircle],
    ],
  },
];
const titles = Object.fromEntries(
  groups.flatMap((g) => g.links.map((l) => [l[0], l[1]])),
);
export default function Phantom() {
  const [items, setItems] = useState<Item[]>([]),
    [serverOffset, setServerOffset] = useState(0),
    [page, setPage] = useState<Page>("dashboard"),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [user, setUser] = useState<any>(null),
    [demo, setDemo] = useState(true),
    [config, setConfig] = useState<Config>({
      cloud: false,
      ai: false,
      voice: false,
    }),
    [auth, setAuth] = useState(false),
    [mobile, setMobile] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [modal, setModal] = useState<Modal>(null),
    [message, setMessage] = useState(""),
    [search, setSearch] = useState(false),
    [onboarding, setOnboarding] = useState(false),
    [pendingQuestion, setPendingQuestion] = useState(""),
    [speaking, setSpeaking] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null),
    audioURL = useRef<string | null>(null),
    speechGeneration = useRef(0);
  const prefs = items.find((x) => x.kind === "preferences")?.data || {};
  const refresh = useCallback(async () => {
    const data = await request("state");
    setItems(data.items);
    setServerOffset((data.serverTime || Date.now()) - Date.now());
    setDemo(data.demo);
    setUser(data.user);
    setConfig(data.config);
    setAuth(false);
    setError("");
  }, []);
  useEffect(() => {
    let mounted = true;
    request("config")
      .then((c) => mounted && setConfig(c))
      .catch(() => {});
    refresh()
      .catch((e) => {
        if (/Sign in/.test(e.message)) setAuth(true);
        else setError(e.message);
      })
      .finally(() => setLoading(false));
    const hash = location.hash.slice(1) as Page;
    if (titles[hash]) setPage(hash);
    if (new URLSearchParams(location.search).has("recovery")) {
      setPage("settings");
      setMessage(
        "Recovery sign-in complete. Set a new password in your profile settings.",
      );
    }
    const navigate = () => {
      const next = location.hash.slice(1) as Page;
      if (titles[next]) setPage(next);
    };
    window.addEventListener("hashchange", navigate);
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearch((s) => !s);
      }
      if (e.key === "Escape") {
        setSearch(false);
        setMobile(false);
        setModal(null);
      }
    };
    document.addEventListener("keydown", key);
    const onFocus = () => {
      refresh().catch(() => {});
    };
    window.addEventListener("focus", onFocus);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      mounted = false;
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("keydown", key);
      window.removeEventListener("hashchange", navigate);
    };
  }, [refresh]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 5500);
    return () => clearTimeout(t);
  }, [message]);
  function go(p: Page) {
    setPage(p);
    setMobile(false);
    location.hash = p;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function act(path: string, body?: any, method?: string) {
    try {
      const data = await request(path, body, method);
      await refresh();
      return data;
    } catch (e) {
      setMessage((e as Error).message);
      throw e;
    }
  }
  async function savePrefs(v: Record<string, any>) {
    const previous = items.find((x) => x.kind === "preferences");
    await act(
      previous ? "resources/" + previous.id : "resources",
      previous
        ? { data: v }
        : { kind: "preferences", title: "Learning preferences", data: v },
      previous ? "PATCH" : "POST",
    );
  }
  async function del(item: Item) {
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`))
      return false;
    await act("resources/" + item.id, undefined, "DELETE");
    setMessage("Deleted successfully.");
    return true;
  }
  function stopSpeaking() {
    speechGeneration.current++;
    audio.current?.pause();
    window.speechSynthesis?.cancel();
    if (audioURL.current) {
      URL.revokeObjectURL(audioURL.current);
      audioURL.current = null;
    }
    setSpeaking(false);
  }
  async function speak(text: string) {
    stopSpeaking();
    const generation = speechGeneration.current;
    setSpeaking(true);
    try {
      if (config.voice) {
        const r = await fetch("/api/speech", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: text.slice(0, 4000) }),
        });
        if (!r.ok) {
          const d = await r.json();
          throw new Error(d.error);
        }
        const blob = await r.blob();
        if (generation !== speechGeneration.current) return;
        audioURL.current = URL.createObjectURL(blob);
        const a = new Audio(audioURL.current);
        audio.current = a;
        a.onended = () => {
          setSpeaking(false);
          if (audioURL.current) URL.revokeObjectURL(audioURL.current);
        };
        await a.play();
      } else {
        if (!("speechSynthesis" in window))
          throw new Error(
            "This browser does not support speech. Use the recorded introduction in Voice studio.",
          );
        const utterance = new SpeechSynthesisUtterance(text);
        const voices = speechSynthesis.getVoices();
        utterance.voice =
          voices.find((v) => v.name === prefs.browserVoice) ||
          voices.find((v) => /david|daniel|george|male/i.test(v.name)) ||
          voices.find((v) => v.lang.startsWith("en")) ||
          null;
        utterance.rate = prefs.voiceRate || 0.85;
        utterance.pitch = prefs.voicePitch ?? 0.7;
        utterance.onend = () => setSpeaking(false);
        utterance.onerror = () => setSpeaking(false);
        speechSynthesis.speak(utterance);
      }
    } catch (e) {
      setSpeaking(false);
      setMessage((e as Error).message);
    }
  }
  const value: AppContext = {
    items,
    serverOffset,
    page,
    go,
    refresh,
    act,
    edit: (kind, item, data) => setModal({ kind, item, data }),
    del,
    toast: setMessage,
    prefs,
    savePrefs,
    config,
    speak,
    speaking,
    stopSpeaking,
    demo,
    ask: (text) => {
      setPendingQuestion(text);
      go("tutor");
    },
    pendingQuestion,
    setPendingQuestion,
  };
  const due =
    prefs.reminders === false
      ? 0
      : items.filter(
          (x) =>
            x.kind === "flashcards" && new Date(x.data.due || 0) <= new Date(),
        ).length;
  if (loading)
    return (
      <div className="boot">
        <div className="brand-mark">
          <AudioLines />
        </div>
        <h2>PHANTOM</h2>
        <LoaderCircle className="spin" />
        <p>Preparing your workspace</p>
      </div>
    );
  if (auth) return <AuthScreen onDone={refresh} />;
  if (error)
    return (
      <div className="boot">
        <ShieldCheck size={32} />
        <h2>Workspace unavailable</h2>
        <p>{error}</p>
        <button
          className="primary"
          onClick={() => {
            setLoading(true);
            refresh()
              .catch((e) => setError(e.message))
              .finally(() => setLoading(false));
          }}
        >
          Retry connection
        </button>
      </div>
    );
  return (
    <Ctx.Provider value={value}>
      <div className={"app-shell " + (collapsed ? "compact" : "")}>
        {mobile && (
          <div className="nav-backdrop" onClick={() => setMobile(false)} />
        )}
        <aside className={"sidebar " + (mobile ? "open" : "")}>
          <button className="brand" onClick={() => go("dashboard")}>
            <span className="brand-mark">
              <PhantomSigil />
            </span>
            <span>
              PHANTOM<small>THE LEARNING OS</small>
            </span>
          </button>
          <button className="workspace-switch" onClick={() => go("profile")}>
            <span className="workspace-icon">
              {(prefs.name || "L").slice(0, 1).toUpperCase()}
            </span>
            <span>
              Personal workspace
              <small>
                {demo ? "Private local demo" : "Your learning environment"}
              </small>
            </span>
            <ChevronsUpDown size={14} />
          </button>
          <nav>
            {groups.map((g) => (
              <div className="nav-group" key={g.label}>
                <button
                  className="nav-label"
                  onClick={() => {
                    const el = document.getElementById("group-" + g.label);
                    if (el) el.hidden = !el.hidden;
                  }}
                >
                  {g.label}
                  <ChevronDown size={11} />
                </button>
                <div id={"group-" + g.label}>
                  {g.links.map(([id, label, Icon]) => {
                    const I = Icon as any;
                    return (
                      <button
                        key={String(id)}
                        className={"nav-link " + (page === id ? "active" : "")}
                        onClick={() => go(id as Page)}
                      >
                        <I size={17} />
                        <span>{String(label)}</span>
                        {id === "tutor" && <span className="tiny-tag">AI</span>}
                        {id === "flashcards" && due > 0 && (
                          <span className="nav-count">{due}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <button className="koji-status" onClick={() => go("settings")}>
              <span className={"status-dot " + (!config.ai ? "amber" : "")} />
              <span>
                KOJI Intelligence
                <small>
                  {config.ai
                    ? "Provider configured"
                    : "AI configuration needed"}
                </small>
              </span>
              <SlidersHorizontal size={15} />
            </button>
            <button className="user-switch" onClick={() => go("profile")}>
              <span className="avatar">{(prefs.name || "L").slice(0, 1)}</span>
              <span>
                {prefs.name || "Learner"}
                <small>{demo ? "Demo workspace" : user?.email}</small>
              </span>
              <Settings size={16} />
            </button>
          </div>
        </aside>
        <div className="main-shell">
          <header className="topbar">
            <div className="breadcrumb">
              <IconButton
                label="Toggle navigation"
                onClick={() =>
                  window.innerWidth < 1000
                    ? setMobile(!mobile)
                    : setCollapsed(!collapsed)
                }
              >
                <Menu size={18} />
              </IconButton>
              <span className="breadcrumb-root">Workspace</span>
              <ChevronRight size={13} />
              <span>{titles[page]}</span>
            </div>
            <div className="topbar-actions">
              <button
                className="search-trigger"
                onClick={() => setSearch(true)}
              >
                <Search size={16} />
                <span>Search anything...</span>
                <kbd>⌘ K</kbd>
              </button>
              <span className="top-divider" />
              <IconButton
                label="Notifications"
                className="notification-btn"
                onClick={() => go("notifications")}
              >
                <Bell size={18} />
                {due > 0 && <i />}
              </IconButton>
              <button
                className="avatar small"
                onClick={() => go("profile")}
                aria-label="Your profile"
              >
                {(prefs.name || "L").slice(0, 1)}
              </button>
            </div>
          </header>
          <main className={"main-content page-" + page}>
            {demo && (
              <div className="demo-strip">
                <span>
                  <span className="status-dot amber" /> LOCAL DEMO{" "}
                  <span className="demo-description">
                    A private workspace on this server. Sample content is
                    labeled; your progress starts at zero.
                  </span>
                </span>
                <button onClick={() => go("settings")}>
                  Setup & privacy <ArrowUpRight size={12} />
                </button>
              </div>
            )}
            {page === "dashboard" ? (
              <Dashboard onOnboard={() => setOnboarding(true)} />
            ) : page === "tutor" || page === "conversations" ? (
              <Tutor />
            ) : page === "academy" ? (
              <Academy />
            ) : page === "reading" ? (
              <Reading />
            ) : page === "intelligence" ? (
              <Intelligence />
            ) : page === "assessment" ? (
              <Assessments />
            ) : page === "vault" || page === "notes" || page === "documents" ? (
              <Vault />
            ) : page === "flashcards" ? (
              <Flashcards />
            ) : page === "focus" ? (
              <Focus />
            ) : page === "plan" ? (
              <Planner />
            ) : page === "goals" ||
              page === "habits" ||
              page === "development" ? (
              <Development />
            ) : page === "progress" ||
              page === "performance" ||
              page === "reports" ? (
              <Analytics />
            ) : page === "notifications" ? (
              <Notifications />
            ) : page === "voice" ? (
              <VoiceStudio />
            ) : page === "help" ? (
              <Help />
            ) : (
              <SettingsPage
                user={user}
                onLogout={async () => {
                  try {
                    await request("auth/logout", {});
                    setAuth(true);
                  } catch (e) {
                    setMessage((e as Error).message);
                  }
                }}
                onOnboard={() => setOnboarding(true)}
              />
            )}
            <footer className="page-footer">
              <span>
                <span className="status-dot" /> Built for understanding. Not
                just answers.
              </span>
              <span>
                PHANTOM <span className="footer-version">/ 1.0</span>
              </span>
            </footer>
          </main>
        </div>
        <FocusCoordinator />
        {message && (
          <div className="toast" role="status">
            <Lightbulb size={18} />
            <span>{message}</span>
            <IconButton
              label="Dismiss notification"
              onClick={() => setMessage("")}
            >
              <X size={15} />
            </IconButton>
          </div>
        )}
        <div className="mobile-nav">
          {[
            ["dashboard", LayoutDashboard],
            ["tutor", BrainCircuit],
            ["academy", BookOpen],
            ["focus", Headphones],
          ].map(([id, I]) => {
            const Icon = I as any;
            return (
              <button
                key={String(id)}
                onClick={() => go(id as Page)}
                className={page === id ? "active" : ""}
              >
                <Icon size={20} />
                <small>
                  {id === "tutor"
                    ? "KOJI"
                    : String(id).replace("dashboard", "Home")}
                </small>
              </button>
            );
          })}
          <button onClick={() => setMobile(true)}>
            <Menu size={20} />
            <small>More</small>
          </button>
        </div>
        {modal && <ResourceModal modal={modal} close={() => setModal(null)} />}
        {search && <SearchModal close={() => setSearch(false)} />}
        {onboarding && <Onboarding close={() => setOnboarding(false)} />}
      </div>
    </Ctx.Provider>
  );
}
