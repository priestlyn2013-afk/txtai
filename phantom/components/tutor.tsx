"use client";
import type { Item } from "@/lib/domain";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Copy,
  LoaderCircle,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import {
  Badge,
  Content,
  IconButton,
  Microphone,
  Orb,
  SectionTitle,
  useApp,
} from "./shared";
export function Tutor() {
  const {
    items,
    go,
    act,
    config,
    prefs,
    savePrefs,
    speak,
    speaking,
    stopSpeaking,
    toast,
    pendingQuestion,
    setPendingQuestion,
    edit,
    del,
  } = useApp();
  const conversations = items.filter((x) => x.kind === "conversations"),
    [selected, setSelected] = useState(conversations[0]?.id || ""),
    [text, setText] = useState(pendingQuestion),
    [mode, setMode] = useState(
      prefs.lastTeachingMode || prefs.approach || "Practical how-to",
    ),
    [subject, setSubject] = useState("General knowledge"),
    [knowledge, setKnowledge] = useState(false),
    [busy, setBusy] = useState(false),
    [stream, setStream] = useState(""),
    [question, setQuestion] = useState(""),
    [failure, setFailure] = useState(""),
    [query, setQuery] = useState(""),
    [attachments, setAttachments] = useState<Item[]>([]),
    [uploading, setUploading] = useState(false),
    [autoSend, setAutoSend] = useState(!!prefs.voiceAutoSend),
    [savingAutoSend, setSavingAutoSend] = useState(false);
  const bottom = useRef<HTMLDivElement>(null),
    compose = useRef<HTMLFormElement>(null),
    file = useRef<HTMLInputElement>(null),
    dictated = useRef(false);
  useEffect(() => setAutoSend(!!prefs.voiceAutoSend), [prefs.voiceAutoSend]);
  useEffect(() => {
    if (dictated.current && autoSend) {
      dictated.current = false;
      compose.current?.requestSubmit();
    }
  }, [text, autoSend]);
  useEffect(() => {
    if (pendingQuestion) {
      setText(pendingQuestion);
      setPendingQuestion("");
    }
  }, [pendingQuestion, setPendingQuestion]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [stream]);
  const messages = items
    .filter((x) => x.kind === "messages" && x.data.conversationId === selected)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy || uploading) return;
    const input = text;
    setBusy(true);
    setFailure("");
    setStream("");
    setQuestion(input);
    try {
      let id = selected;
      if (!id) {
        const c = await act("resources", {
          kind: "conversations",
          title: input.slice(0, 70),
          data: {},
        });
        id = c.id;
        setSelected(id);
      }
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: id,
          text: input,
          mode,
          subject,
          useKnowledge: knowledge,
          attachmentIds: attachments.map((x) => x.id),
        }),
      });
      if (!response.ok) {
        const d = await response.json();
        throw new Error(d.error);
      }
      setText("");
      const reader = response.body!.getReader(),
        decoder = new TextDecoder();
      let buffer = "",
        full = "",
        finished = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let index;
        while ((index = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, index);
          buffer = buffer.slice(index + 1);
          if (!line) continue;
          const d = JSON.parse(line);
          if (d.error) throw new Error(d.error);
          if (d.done) finished = true;
          if (d.text) {
            full += d.text;
            setStream(full);
          }
        }
      }
      if (!finished)
        throw new Error(
          "The response ended before completion was confirmed. Your question is preserved; retry when ready.",
        );
      await act("state");
      setAttachments([]);
      if (prefs.spoken && full) await speak(full);
      setStream("");
      setQuestion("");
    } catch (e) {
      setFailure((e as Error).message);
      setText(input);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <SectionTitle
        eyebrow="YOUR INTELLIGENCE COMPANION"
        title="Think it through with KOJI."
        description="A patient tutor. A thoughtful question. An understanding that’s yours."
        action={
          <Badge color={config.ai ? "green" : "orange"}>
            {config.ai ? "API CONFIGURED" : "API KEY REQUIRED"}
          </Badge>
        }
      />
      <div className="tutor-layout">
        <aside className="panel conversation-list">
          <button
            className="secondary full"
            disabled={busy}
            onClick={() => {
              setSelected("");
              setStream("");
              setFailure("");
            }}
          >
            <Plus size={15} /> New conversation
          </button>
          <div className="input-icon">
            <Search size={14} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations"
              aria-label="Search conversations"
            />
          </div>
          <span className="eyebrow">YOUR CONVERSATIONS</span>
          {conversations
            .filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))
            .map((c) => (
              <div
                className={
                  "conversation-link " + (selected === c.id ? "active" : "")
                }
                key={c.id}
              >
                <button
                  disabled={busy}
                  onClick={() => {
                    setSelected(c.id);
                    setFailure("");
                  }}
                >
                  <MessageSquare size={14} />
                  <span>{c.title}</span>
                </button>
                <IconButton
                  disabled={busy}
                  label="Delete conversation"
                  onClick={() => {
                    del(c)
                      .then((deleted) => {
                        if (deleted && selected === c.id) setSelected("");
                      })
                      .catch(() => {});
                  }}
                >
                  <Trash2 size={12} />
                </IconButton>
              </div>
            ))}
          <div className="privacy-note">
            <ShieldCheck size={16} />
            <p>
              Only authorized notes and documents are retrieved. Turn on
              knowledge context to include them.
            </p>
          </div>
        </aside>
        <section className="panel chat-panel">
          <div className="chat-toolbar">
            <div className="koji-mini">
              <span className="mini-orb">
                <AudioLines size={19} />
              </span>
              <span>
                <strong>KOJI</strong>
                <small>
                  {busy
                    ? "Thinking with you…"
                    : "Clarity starts with a question"}
                </small>
              </span>
            </div>
            <div className="button-row">
              <select
                aria-label="Teaching mode"
                value={mode}
                onChange={(e) => {
                  setMode(e.target.value);
                  savePrefs({ lastTeachingMode: e.target.value }).catch(
                    () => {},
                  );
                }}
              >
                {[
                  "Guided learning",
                  "Socratic questioning",
                  "Direct instruction",
                  "Exam preparation",
                  "Beginner explanations",
                  "Advanced applications",
                  "Practical how-to",
                ].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
              <IconButton
                label={
                  prefs.spoken
                    ? "Disable spoken replies"
                    : "Enable spoken replies"
                }
                onClick={() =>
                  savePrefs({ spoken: !prefs.spoken }).catch(() => {})
                }
              >
                {prefs.spoken ? <Volume2 size={17} /> : <VolumeX size={17} />}
              </IconButton>
            </div>
          </div>
          <div className="chat-messages">
            {!messages.length && !busy ? (
              <div className="chat-welcome">
                <Orb />
                <span className="eyebrow">THINK DEEPER. TOGETHER.</span>
                <h2>What are you curious about?</h2>
                <p>
                  Ask a question, explore a concept, or work through a
                  challenge.
                  <br />
                  I’ll help you build understanding, not just find the answer.
                </p>
                <div className="prompt-grid">
                  {[
                    "Help me do a real-world task",
                    "Quiz me on what I’ve learned",
                    "Help me practice independent reasoning",
                    "Build a study plan for my goals",
                  ].map((t) => (
                    <button key={t} onClick={() => setText(t)}>
                      {t}
                      <ArrowUpRight size={14} />
                    </button>
                  ))}
                </div>
                {!config.ai && (
                  <div className="inline-notice">
                    KOJI is not connected yet. Configure OPENAI_API_KEY in the
                    server environment to receive real AI responses. No
                    simulated replies.
                  </div>
                )}
              </div>
            ) : (
              <>
                {messages.map((m) => (
                  <div className={"chat-message " + m.data.role} key={m.id}>
                    <span className="message-avatar">
                      {m.data.role === "assistant" ? (
                        <AudioLines size={16} />
                      ) : (
                        <User size={16} />
                      )}
                    </span>
                    <div>
                      <span className="message-author">
                        {m.data.role === "assistant" ? "KOJI" : "You"}
                        <small>
                          {new Date(m.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </small>
                      </span>
                      <Content text={m.data.content} />
                      {m.data.sources?.length > 0 && (
                        <div className="source-links">
                          Context retrieved:{" "}
                          {m.data.sources.map((s: any) => (
                            <Badge color="neutral" key={s.id}>
                              {s.title}
                            </Badge>
                          ))}
                        </div>
                      )}
                      {m.data.role === "assistant" && (
                        <div className="message-actions">
                          <IconButton
                            label="Listen to response"
                            onClick={() =>
                              speaking ? stopSpeaking() : speak(m.data.content)
                            }
                          >
                            {speaking ? (
                              <Square size={13} />
                            ) : (
                              <Volume2 size={14} />
                            )}
                          </IconButton>
                          <IconButton
                            label="Copy response"
                            onClick={() =>
                              navigator.clipboard
                                .writeText(m.data.content)
                                .then(() => toast("Response copied."))
                                .catch(() =>
                                  toast(
                                    "Clipboard access denied. Select the text to copy it.",
                                  ),
                                )
                            }
                          >
                            <Copy size={14} />
                          </IconButton>
                          <button
                            className="text-link"
                            onClick={() =>
                              edit("notes", undefined, {
                                content: m.data.content,
                                title: "Saved KOJI explanation",
                                subject,
                              })
                            }
                          >
                            Save to vault
                          </button>
                          <button
                            className="text-link"
                            onClick={() =>
                              setText(
                                "Give me an independent practice exercise based on your last explanation.",
                              )
                            }
                          >
                            Practice this
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {busy && (
                  <>
                    <div className="chat-message user">
                      <span className="message-avatar">
                        <User size={16} />
                      </span>
                      <div>
                        <span className="message-author">You</span>
                        <Content text={question} />
                      </div>
                    </div>
                    <div className="chat-message assistant">
                      <span className="message-avatar">
                        <AudioLines size={16} />
                      </span>
                      <div>
                        <span className="message-author">KOJI</span>
                        {stream ? (
                          <Content text={stream} />
                        ) : (
                          <span className="thinking">
                            <i />
                            <i />
                            <i />
                          </span>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
            {failure && (
              <div className="error-banner" role="alert">
                {failure}
                <br />
                <small>
                  Your question is preserved below. Send it again to retry.
                </small>
              </div>
            )}
            <div ref={bottom} />
          </div>
          <form className="chat-compose" onSubmit={send} ref={compose}>
            <input
              type="file"
              hidden
              ref={file}
              accept=".pdf,.txt,.md,.csv"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploading(true);
                try {
                  const form = new FormData();
                  form.append("file", f);
                  const doc = await act("upload", form);
                  setAttachments((a) => [...a, doc].slice(0, 3));
                } catch {
                } finally {
                  setUploading(false);
                  if (file.current) file.current.value = "";
                }
              }}
            />
            {attachments.length > 0 && (
              <div className="chat-attachments">
                {attachments.map((a) => (
                  <span key={a.id}>
                    <Paperclip size={12} />
                    {a.title}
                    <IconButton
                      label={"Remove attachment " + a.title}
                      onClick={() =>
                        setAttachments((list) =>
                          list.filter((x) => x.id !== a.id),
                        )
                      }
                    >
                      <X size={12} />
                    </IconButton>
                  </span>
                ))}
                <small>
                  Attached text is shared with KOJI when you send this message.
                  Original documents stay in your vault.
                </small>
              </div>
            )}
            <div className="chat-practical-tools">
              <button
                type="button"
                className="text-link"
                onClick={() => go("academy")}
              >
                Need to solve a 3×3? Open the practical Academy →
              </button>
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={autoSend}
                  disabled={savingAutoSend}
                  onChange={async (e) => {
                    const value = e.target.checked;
                    setAutoSend(value);
                    setSavingAutoSend(true);
                    try {
                      await savePrefs({ voiceAutoSend: value });
                    } catch {
                      setAutoSend(!!prefs.voiceAutoSend);
                    } finally {
                      setSavingAutoSend(false);
                    }
                  }}
                />{" "}
                Send after speaking
              </label>
            </div>
            <div className="compose-options">
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={knowledge}
                  onChange={(e) => setKnowledge(e.target.checked)}
                />{" "}
                Use authorized knowledge
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                aria-label="Subject"
              >
                {[
                  "General knowledge",
                  "Practical skills",
                  "Mathematics",
                  "Biology",
                  "Reading",
                  "Critical thinking",
                  "Computer science",
                  "Finance",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="compose-input">
              <textarea
                disabled={busy}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={16000}
                placeholder="Ask a question. Explore an idea. Think out loud."
                aria-label="Message KOJI"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
              />
              <IconButton
                label="Attach text or PDF"
                disabled={busy || uploading || attachments.length >= 3}
                onClick={() => file.current?.click()}
              >
                {uploading ? (
                  <LoaderCircle className="spin" size={18} />
                ) : (
                  <Paperclip size={18} />
                )}
              </IconButton>
              <Microphone
                disabled={busy || uploading}
                onText={(s) => {
                  dictated.current = autoSend;
                  setText((t) => t + (t ? " " : "") + s);
                }}
              />
              <button
                className="send-button"
                aria-label="Send message"
                disabled={busy || uploading || !text.trim()}
              >
                {busy ? (
                  <LoaderCircle className="spin" size={18} />
                ) : (
                  <ArrowRight size={19} />
                )}
              </button>
            </div>
            <small className="compose-disclaimer">
              KOJI can make mistakes. Check important information.{" "}
              {prefs.spoken
                ? config.voice
                  ? "Spoken replies on · server voice."
                  : "Spoken replies on · browser voice fallback."
                : "Voice or text. Your choice."}
            </small>
          </form>
        </section>
      </div>
    </>
  );
}
