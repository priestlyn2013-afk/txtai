"use client";
import type { Item, Kind } from "@/lib/domain";
import { BookOpen, Mic, MicOff } from "lucide-react";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
export type Page =
  | "dashboard"
  | "plan"
  | "notifications"
  | "tutor"
  | "academy"
  | "reading"
  | "intelligence"
  | "assessment"
  | "vault"
  | "notes"
  | "flashcards"
  | "conversations"
  | "documents"
  | "focus"
  | "goals"
  | "habits"
  | "development"
  | "progress"
  | "performance"
  | "reports"
  | "profile"
  | "settings"
  | "help"
  | "voice";
export type Config = { cloud: boolean; ai: boolean; voice: boolean };
export type Modal = {
  kind: Kind;
  item?: Item;
  data?: Record<string, any>;
} | null;
export type AppContext = {
  items: Item[];
  serverOffset: number;
  page: Page;
  go: (p: Page) => void;
  refresh: () => Promise<void>;
  act: (path: string, body?: any, method?: string) => Promise<any>;
  edit: (kind: Kind, item?: Item, data?: Record<string, any>) => void;
  del: (item: Item) => Promise<boolean>;
  toast: (s: string) => void;
  prefs: Record<string, any>;
  savePrefs: (v: Record<string, any>) => Promise<void>;
  config: Config;
  speak: (text: string) => Promise<void>;
  speaking: boolean;
  stopSpeaking: () => void;
  demo: boolean;
  ask: (text: string) => void;
  pendingQuestion: string;
  setPendingQuestion: (s: string) => void;
};
export const Ctx = createContext<AppContext>(null!);
export const useApp = () => useContext(Ctx);
export async function request(path: string, body?: any, method?: string) {
  const response = await fetch("/api/" + path, {
    method: method || (body ? "POST" : "GET"),
    headers:
      body instanceof FormData
        ? undefined
        : body
          ? { "Content-Type": "application/json" }
          : undefined,
    body:
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed. Try again.");
  return data;
}
export function IconButton({
  label,
  children,
  onClick,
  className = "",
  disabled = false,
}: {
  label: string;
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={"icon-btn " + className}
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
export function Badge({
  children,
  color = "purple",
}: {
  children: React.ReactNode;
  color?: string;
}) {
  return <span className={"badge " + color}>{children}</span>;
}
export function Empty({
  icon: Icon = BookOpen,
  title,
  children,
  action,
}: {
  icon?: any;
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon size={25} />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}
export function SectionTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function PanelTitle({
  icon: Icon,
  title,
  action,
}: {
  icon?: any;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="panel-title">
      <h3>
        {Icon && <Icon size={17} />} {title}
      </h3>
      {action}
    </div>
  );
}
export function Orb({ small = false }: { small?: boolean }) {
  return (
    <div className={"orb " + (small ? "orb-small" : "")} aria-hidden="true">
      <div className="orb-core" />
      <div className="orb-ring r1" />
      <div className="orb-ring r2" />
      <div className="orb-ring r3" />
      <span />
    </div>
  );
}
export function Content({ text }: { text: string }) {
  return (
    <div className="prose">
      {text
        .split("\n")
        .map((line, i) =>
          line.startsWith("# ") ? (
            <h2 key={i}>{line.slice(2)}</h2>
          ) : line.startsWith("## ") ? (
            <h3 key={i}>{line.slice(3)}</h3>
          ) : (
            <p key={i}>{line || "\u00a0"}</p>
          ),
        )}
    </div>
  );
}
export function DateLine() {
  return (
    <span>
      {new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date())}
    </span>
  );
}
export function Microphone({
  onText,
  disabled = false,
}: {
  onText: (text: string) => void;
  disabled?: boolean;
}) {
  const [active, setActive] = useState(false);
  const { toast } = useApp();
  const recognition = useRef<any>(null);
  useEffect(() => () => recognition.current?.abort(), []);
  useEffect(() => {
    if (disabled) {
      recognition.current?.abort();
      setActive(false);
    }
  }, [disabled]);
  function toggle() {
    if (active) {
      recognition.current?.stop();
      setActive(false);
      return;
    }
    const Recognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      toast(
        "Speech recognition is unavailable in this browser. Try Chrome or Edge over HTTPS, or type instead.",
      );
      return;
    }
    const r = new Recognition();
    recognition.current = r;
    r.lang = "en-US";
    r.interimResults = false;
    r.onresult = (e: any) => onText(e.results[0][0].transcript);
    r.onend = () => setActive(false);
    r.onerror = (e: any) => {
      setActive(false);
      if (e.error === "aborted") return;
      toast(
        e.error === "not-allowed"
          ? "Microphone access denied. Allow microphone access in browser settings, or type instead."
          : "Voice input failed (" + e.error + "). You can still type.",
      );
    };
    try {
      r.start();
      setActive(true);
    } catch {
      setActive(false);
      toast(
        "Voice input could not start. Check microphone permissions or type instead.",
      );
    }
  }
  return (
    <IconButton
      disabled={disabled}
      label={active ? "Stop microphone" : "Speak your message"}
      className={active ? "listening" : ""}
      onClick={toggle}
    >
      {active ? <MicOff size={19} /> : <Mic size={19} />}
    </IconButton>
  );
}

/** Minimal accessible modal behavior: focus entry, Tab containment, Escape and restoration. */
export function useDialog(close: () => void, enabled = true) {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!enabled) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]');
    const dialog = dialogs[dialogs.length - 1];
    if (!dialog) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]',
        ),
      ).filter((x) => x.offsetParent !== null);
    (
      dialog.querySelector<HTMLElement>(
        "input:not([type=checkbox]),textarea",
      ) || focusables()[0]
    )?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
      }
      if (e.key === "Tab") {
        const all = focusables(),
          first = all[0],
          last = all[all.length - 1];
        if (!first) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [enabled]);
}
