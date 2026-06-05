import { useState, useEffect, useCallback, useRef } from "react";
import {
  MessageSquare, RefreshCw, Send, Image as ImageIcon, FileText,
  Layers, Trash2, Cpu, Zap, Brain, ChevronDown, Copy, Check,
  Hash, Sparkles, Upload, AlertTriangle, Mic, PenTool,
  Settings, Sliders, Grid, List, Diamond, Globe, Paperclip,
  ArrowUp, Target, BookOpen, X, Bot, User,
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { useCPTheme } from "./useCPTheme";

/* ─── Brand ───────────────────────────────────────────────────── */
const GROQ = "#F58A24";
const GROQ_DIM = "rgba(245,138,36,0.12)";
const GROQ_GRAD = `linear-gradient(135deg, ${GROQ} 0%, #e0721a 100%)`;

const STYLE_OPTIONS = ["brief", "standard", "detailed", "bullets"];
const MODEL_CATEGORIES = {
  text: { icon: MessageSquare, label: "Text", color: "#3b82f6" },
  vision: { icon: ImageIcon, label: "Vision", color: GROQ },
  audio: { icon: Mic, label: "Audio", color: "#8b5cf6" },
};

const MODE_PRESETS = {
  instant: { label: "Instant", icon: Zap, model: "llama-3.1-8b-instant", desc: "Ultra-fast responses" },
  expert: { label: "Expert", icon: Diamond, model: "llama-3.3-70b-versatile", desc: "Deeper reasoning" },
};

/* ─── Primitives ──────────────────────────────────────────────── */
function GroqStyles() {
  return (
    <style>{`
      @keyframes groq-spin { to { transform: rotate(360deg); } }
      @keyframes groq-fade-up {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes groq-pulse-dot {
        0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
        40% { opacity: 1; transform: scale(1); }
      }
      .groq-page { animation: groq-fade-up 0.35s ease; }
      .groq-msg { animation: groq-fade-up 0.3s ease; }
      .groq-composer:focus-within {
        border-color: ${GROQ}66 !important;
        box-shadow: 0 8px 32px rgba(245,138,36,0.12), 0 0 0 3px ${GROQ_DIM} !important;
      }
      .groq-composer--compact {
        padding: 10px 14px 10px !important;
      }
      .groq-composer textarea {
        overflow-y: hidden;
        transition: height 0.12s ease;
      }
      .groq-thread-fade {
        pointer-events: none;
        position: sticky;
        bottom: 0;
        height: 32px;
        margin-top: -32px;
        background: linear-gradient(to bottom, transparent, var(--groq-fade-bg, #fff));
      }
      .groq-scroll::-webkit-scrollbar { width: 5px; }
      .groq-scroll::-webkit-scrollbar-thumb { background: rgba(245,138,36,0.25); border-radius: 99px; }
      .groq-pill-btn:hover { background: rgba(245,138,36,0.08) !important; }
      .groq-send:hover:not(:disabled) { transform: scale(1.05); box-shadow: 0 6px 20px rgba(245,138,36,0.45) !important; }
      .groq-send:active:not(:disabled) { transform: scale(0.97); }
    `}</style>
  );
}

function CopyBtn({ text, cp }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button type="button" onClick={copy} style={{
      display: "flex", alignItems: "center", gap: 5, padding: "5px 10px",
      borderRadius: 20, border: `1px solid ${cp.cardBorder}`, background: cp.bgElevated,
      color: cp.textMuted, fontSize: 11, cursor: "pointer", fontFamily: "inherit",
    }}>
      {copied ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function TypingIndicator({ cp }) {
  return (
    <div className="groq-msg" style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "4px 0" }}>
      <div style={{
        width: 36, height: 36, borderRadius: 12, flexShrink: 0,
        background: GROQ_DIM, display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Bot size={18} color={GROQ} />
      </div>
      <div style={{
        padding: "14px 18px", borderRadius: "18px 18px 18px 4px",
        background: cp.bgElevated, border: `1px solid ${cp.cardBorder}`,
        display: "flex", gap: 5, alignItems: "center",
      }}>
        {[0, 1, 2].map(i => (
          <span key={i} style={{
            width: 7, height: 7, borderRadius: "50%", background: GROQ,
            animation: `groq-pulse-dot 1.2s ease ${i * 0.2}s infinite`,
          }} />
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ role, content, meta, cp, image }) {
  const isUser = role === "user";
  const Icon = isUser ? User : Bot;
  return (
    <div className="groq-msg" style={{
      display: "flex", gap: 12, alignItems: "flex-start",
      flexDirection: isUser ? "row-reverse" : "row",
      padding: "6px 0",
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: 12, flexShrink: 0,
        background: isUser ? `${cp.accent}18` : GROQ_DIM,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={17} color={isUser ? cp.accent : GROQ} />
      </div>
      <div style={{
        maxWidth: isUser ? "70%" : "94%",
        minWidth: 0,
        flex: isUser ? "0 1 auto" : "1 1 auto",
      }}>
        {image && (
          <div style={{ marginBottom: 8, borderRadius: 14, overflow: "hidden", border: `1px solid ${cp.cardBorder}` }}>
            <img src={image} alt="" style={{ maxWidth: "100%", maxHeight: 240, objectFit: "cover", display: "block" }} />
          </div>
        )}
        <div style={{
          padding: "14px 18px",
          borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
          background: isUser ? `${cp.accent}12` : cp.bgElevated,
          border: `1px solid ${isUser ? cp.accent + "33" : cp.cardBorder}`,
        }}>
          <pre style={{
            margin: 0, fontSize: 14, color: cp.text, lineHeight: 1.65,
            whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: "inherit",
          }}>
            {content}
          </pre>
        </div>
        {meta && (
          <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap", justifyContent: isUser ? "flex-end" : "flex-start" }}>
            {meta.map(([k, v]) => (
              <span key={k} style={{
                fontSize: 10, fontWeight: 600, padding: "3px 9px", borderRadius: 20,
                background: cp.bgElevated, border: `1px solid ${cp.cardBorder}`, color: cp.textMuted,
              }}>
                {k}: {v}
              </span>
            ))}
            {!isUser && content && <CopyBtn text={content} cp={cp} />}
          </div>
        )}
      </div>
    </div>
  );
}

function ErrorBubble({ message, cp }) {
  return (
    <div className="groq-msg" style={{
      display: "flex", gap: 10, padding: "12px 16px", borderRadius: 14,
      background: `${cp.danger}10`, border: `1px solid ${cp.danger}33`, alignItems: "flex-start",
    }}>
      <AlertTriangle size={16} color={cp.danger} style={{ flexShrink: 0, marginTop: 2 }} />
      <span style={{ fontSize: 13, color: cp.danger, lineHeight: 1.5 }}>{message}</span>
    </div>
  );
}

function EmptyState({ icon: Icon, title, subtitle, cp }) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", gap: 16, padding: "64px 24px", textAlign: "center",
      minHeight: 200,
    }}>
      <div style={{
        width: 72, height: 72, borderRadius: 24,
        background: `linear-gradient(135deg, ${GROQ_DIM} 0%, transparent 100%)`,
        border: `1px solid ${GROQ}33`, display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={32} color={GROQ} />
      </div>
      <div>
        <h3 style={{ fontSize: 20, fontWeight: 700, color: cp.text, margin: "0 0 8px" }}>{title}</h3>
        <p style={{ fontSize: 14, color: cp.textMuted, margin: 0, maxWidth: 520, lineHeight: 1.6 }}>{subtitle}</p>
      </div>
    </div>
  );
}

/* ─── Mode Toggle (Instant / Expert) ──────────────────────────── */
function SpeedToggle({ mode, onChange, cp }) {
  return (
    <div style={{
      display: "inline-flex", padding: 4, borderRadius: 99,
      background: cp.bgElevated, border: `1px solid ${cp.cardBorder}`,
    }}>
      {Object.entries(MODE_PRESETS).map(([key, preset]) => {
        const Icon = preset.icon;
        const active = mode === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            style={{
              display: "flex", alignItems: "center", gap: 7,
              padding: "8px 20px", borderRadius: 99, border: "none",
              background: active ? (key === "instant" ? `${GROQ}18` : cp.card) : "transparent",
              color: active ? (key === "instant" ? GROQ : cp.text) : cp.textMuted,
              fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
              transition: "all 0.2s",
              boxShadow: active && key === "expert" ? `inset 0 0 0 1px ${cp.cardBorder}` : "none",
            }}
          >
            <Icon size={14} />
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}

/* ─── Settings Drawer ─────────────────────────────────────────── */
function SettingsPanel({ open, onClose, cp, children }) {
  if (!open) return null;
  return (
    <div style={{
      position: "absolute", bottom: "calc(100% + 12px)", left: 0, right: 0,
      background: cp.card, border: `1px solid ${cp.cardBorder}`, borderRadius: 20,
      padding: 20, boxShadow: "0 -8px 32px rgba(0,0,0,0.12)", zIndex: 20,
      animation: "groq-fade-up 0.2s ease",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: cp.text }}>Advanced Settings</span>
        <button type="button" onClick={onClose} style={{
          background: "none", border: "none", cursor: "pointer", color: cp.textMuted, padding: 4,
        }}>
          <X size={16} />
        </button>
      </div>
      {children}
    </div>
  );
}

function ModelPicker({ models, type, value, onChange, cp }) {
  const [open, setOpen] = useState(false);
  const list = models?.[type] || {};
  return (
    <div style={{ position: "relative" }}>
      <button type="button" onClick={() => setOpen(!open)} style={{
        width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "10px 14px", borderRadius: 12, border: `1px solid ${cp.cardBorder}`,
        background: cp.bgElevated, color: cp.text, fontSize: 12, cursor: "pointer", fontFamily: "inherit",
      }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</span>
        <ChevronDown size={14} color={cp.textMuted} />
      </button>
      {open && (
        <div style={{
          position: "absolute", top: "100%", left: 0, right: 0, marginTop: 6,
          background: cp.card, border: `1px solid ${cp.cardBorder}`, borderRadius: 12,
          maxHeight: 200, overflowY: "auto", zIndex: 30, boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
        }}>
          {Object.keys(list).map(m => (
            <button key={m} type="button" onClick={() => { onChange(m); setOpen(false); }}
              style={{
                width: "100%", padding: "9px 14px", textAlign: "left", border: "none",
                background: value === m ? GROQ_DIM : "transparent", color: value === m ? GROQ : cp.text,
                fontSize: 12, cursor: "pointer", fontFamily: "inherit",
              }}>
              {m}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const COMPOSER_MIN_H = 24;
const COMPOSER_MAX_CHAT = 200;
const COMPOSER_MAX_SUMMARY = 280;
const COMPOSER_FOLLOWUP_MAX = 120;

function useAutoResizeTextarea(value, maxHeight = COMPOSER_MAX_CHAT) {
  const ref = useRef(null);

  const resize = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const empty = !value.trim();
    const cap = empty ? COMPOSER_MIN_H : maxHeight;
    const scrollH = el.scrollHeight;
    const next = empty ? COMPOSER_MIN_H : Math.min(Math.max(scrollH, COMPOSER_MIN_H), cap);
    el.style.height = `${next}px`;
    el.style.overflowY = !empty && scrollH > cap ? "auto" : "hidden";
  }, [maxHeight, value]);

  useEffect(() => { resize(); }, [value, resize]);

  return { ref, resize };
}

/* ─── Experience shell: scrollable thread + pinned composer ───── */
function ExperienceShell({ scrollRef, cp, hasThread, threadEndRef, children, composer }) {
  return (
    <div style={{
      display: "grid",
      gridTemplateRows: "minmax(0, 1fr) auto",
      flex: 1,
      minHeight: 0,
      width: "100%",
      overflow: "hidden",
    }}>
      <div
        ref={scrollRef}
        className="groq-scroll"
        style={{
          overflowY: "auto",
          minHeight: 0,
          padding: hasThread ? "12px 4px 16px" : "8px 4px 16px",
        }}
      >
        {children}
        <div ref={threadEndRef} style={{ height: 1 }} />
      </div>
      <ComposerDock cp={cp} hasThread={hasThread}>
        {composer}
      </ComposerDock>
    </div>
  );
}

/* ─── Unified Composer ────────────────────────────────────────── */
function ComposerDock({ cp, hasThread, children }) {
  return (
    <div style={{
      flexShrink: 0,
      paddingTop: hasThread ? 10 : 6,
      borderTop: hasThread ? `1px solid ${cp.cardBorder}` : "none",
      background: cp.card,
      boxShadow: hasThread ? "0 -4px 20px rgba(0,0,0,0.05)" : "none",
    }}>
      {children}
    </div>
  );
}

function Composer({
  value, onChange, onSend, loading, disabled, placeholder,
  cp, children, onKeyDown, maxHeight = COMPOSER_MAX_CHAT,
}) {
  const { ref: textareaRef, resize } = useAutoResizeTextarea(value, maxHeight);
  const isCompact = !value.trim() && !loading;

  const handleChange = (e) => {
    onChange(e);
    requestAnimationFrame(resize);
  };

  const handlePaste = () => {
    requestAnimationFrame(resize);
  };

  return (
    <div
      className={`groq-composer${isCompact ? " groq-composer--compact" : ""}`}
      style={{
        borderRadius: 22, border: `1.5px solid ${cp.cardBorder}`,
        background: cp.card, padding: isCompact ? "10px 14px" : "14px 16px 10px",
        boxShadow: isCompact ? "0 2px 12px rgba(0,0,0,0.04)" : "0 4px 24px rgba(0,0,0,0.06)",
        transition: "padding 0.2s ease, box-shadow 0.2s ease",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onPaste={handlePaste}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder={placeholder}
          disabled={loading}
          style={{
            flex: 1, boxSizing: "border-box", border: "none", outline: "none",
            background: "transparent", color: cp.text, fontSize: 15, lineHeight: 1.5,
            resize: "none", fontFamily: "inherit",
            height: isCompact ? COMPOSER_MIN_H : undefined,
            minHeight: COMPOSER_MIN_H,
            maxHeight: isCompact ? COMPOSER_MIN_H : maxHeight,
            padding: 0, margin: 0, overflow: isCompact ? "hidden" : undefined,
          }}
        />
        <button
          type="button"
          onClick={onSend}
          disabled={loading || disabled}
          className="groq-send"
          style={{
            width: isCompact ? 36 : 40, height: isCompact ? 36 : 40,
            borderRadius: "50%", border: "none", flexShrink: 0,
            background: loading || disabled ? `${GROQ}55` : GROQ_GRAD,
            color: "#fff", cursor: loading || disabled ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.2s", boxShadow: loading || disabled ? "none" : `0 4px 14px ${GROQ}44`,
            marginBottom: 1,
          }}
        >
          {loading
            ? <RefreshCw size={16} style={{ animation: "groq-spin 0.9s linear infinite" }} />
            : <ArrowUp size={18} strokeWidth={2.5} />}
        </button>
      </div>
      {children && (
        <div style={{
          display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center",
          marginTop: isCompact ? 8 : 10,
          paddingTop: isCompact ? 0 : 2,
        }}>
          {children}
        </div>
      )}
    </div>
  );
}

function FeaturePill({ active, onClick, icon: Icon, label, cp }) {
  return (
    <button type="button" onClick={onClick} className="groq-pill-btn" style={{
      display: "flex", alignItems: "center", gap: 6, padding: "7px 14px",
      borderRadius: 99, border: `1px solid ${active ? GROQ + "55" : cp.cardBorder}`,
      background: active ? GROQ_DIM : "transparent",
      color: active ? GROQ : cp.textMuted, fontSize: 12, fontWeight: 600,
      cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s",
    }}>
      <Icon size={14} />
      {label}
    </button>
  );
}

/* ─── Chat Experience ─────────────────────────────────────────── */
function ChatExperience({ models, cp, speedMode }) {
  const [thread, setThread] = useState([]);
  const [input, setInput] = useState("");
  const [model, setModel] = useState(MODE_PRESETS.instant.model);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [temperature, setTemperature] = useState(0.7);
  const [deepThink, setDeepThink] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);
  const threadEndRef = useRef(null);
  const composerRef = useRef(null);

  useEffect(() => {
    setModel(MODE_PRESETS[speedMode]?.model || MODE_PRESETS.instant.model);
  }, [speedMode]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread, loading, error]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setError(null);
    const userMsg = { role: "user", content: text };
    const history = [...thread, userMsg];
    setThread(history);
    setLoading(true);
    try {
      const messages = history.map(({ role, content }) => ({ role, content }));
      if (deepThink) {
        messages.unshift({ role: "system", content: "Think step by step before answering. Be thorough and precise." });
      }
      const res = await cpService.groqChat({
        messages,
        model,
        max_tokens: maxTokens,
        temperature: deepThink ? 0.3 : temperature,
      });
      const output = res.data?.output || res.data?.summary || "";
      setThread(prev => [...prev, {
        role: "assistant",
        content: output,
        meta: [["Model", res.data?.model || model], ["Provider", res.data?.provider || "groq"].filter(([, v]) => v)],
      }]);
    } catch (e) {
      setError(e?.response?.data?.detail || String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const clearChat = () => { setThread([]); setError(null); };
  const hasThread = thread.length > 0 || loading || !!error;

  return (
    <ExperienceShell
      scrollRef={scrollRef}
      threadEndRef={threadEndRef}
      cp={cp}
      hasThread={hasThread}
      composer={(
        <div ref={composerRef} style={{ position: "relative" }}>
          <SettingsPanel open={showSettings} onClose={() => setShowSettings(false)} cp={cp}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted, display: "block", marginBottom: 6 }}>MODEL</label>
                <ModelPicker models={models} type="text" value={model} onChange={setModel} cp={cp} />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted, display: "block", marginBottom: 6 }}>
                  MAX TOKENS — {maxTokens}
                </label>
                <input type="range" min={256} max={4096} step={64} value={maxTokens}
                  onChange={(e) => setMaxTokens(Number(e.target.value))}
                  style={{ width: "100%", accentColor: GROQ }} />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted, display: "block", marginBottom: 6 }}>
                  TEMPERATURE — {temperature}
                </label>
                <input type="range" min={0} max={2} step={0.05} value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  style={{ width: "100%", accentColor: GROQ }} />
              </div>
            </div>
          </SettingsPanel>

          <Composer
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onSend={send}
            onKeyDown={handleKey}
            loading={loading}
            disabled={!input.trim()}
            placeholder={hasThread ? "Reply to Groq…" : "Message Groq…"}
            cp={cp}
            maxHeight={hasThread ? COMPOSER_FOLLOWUP_MAX : COMPOSER_MAX_CHAT}
          >
            <FeaturePill active={deepThink} onClick={() => setDeepThink(!deepThink)} icon={Brain} label="DeepThink" cp={cp} />
            <FeaturePill active={showSettings} onClick={() => setShowSettings(!showSettings)} icon={Settings} label="Settings" cp={cp} />
            {thread.length > 0 && (
              <FeaturePill active={false} onClick={clearChat} icon={Trash2} label="Clear" cp={cp} />
            )}
          </Composer>
        </div>
      )}
    >
      {!hasThread && (
        <EmptyState
          icon={MessageSquare}
          title="Start chatting with Groq"
          subtitle="Ultra-fast LPU inference. Ask anything — code, analysis, writing, or brainstorming."
          cp={cp}
        />
      )}
      {thread.map((msg, i) => (
        <MessageBubble key={i} role={msg.role} content={msg.content} meta={msg.meta} cp={cp} />
      ))}
      {loading && <TypingIndicator cp={cp} />}
      {error && <ErrorBubble message={error} cp={cp} />}
    </ExperienceShell>
  );
}

/* ─── Summarize Experience ────────────────────────────────────── */
function SummarizeExperience({ models, cp, speedMode }) {
  const [thread, setThread] = useState([]);
  const [input, setInput] = useState("");
  const [model, setModel] = useState(MODE_PRESETS.expert.model);
  const [style, setStyle] = useState("standard");
  const [maxTokens, setMaxTokens] = useState(700);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);
  const threadEndRef = useRef(null);

  useEffect(() => {
    setModel(speedMode === "instant" ? "llama-3.1-8b-instant" : "llama-3.3-70b-versatile");
  }, [speedMode]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread, loading, error]);

  const styleLabels = { brief: "Brief", standard: "Standard", detailed: "Detailed", bullets: "Bullets" };

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setError(null);
    setLoading(true);
    try {
      const res = await cpService.groqSummary({ text, model, style, max_tokens: maxTokens });
      const summary = res.data?.summary || res.data?.output || "";
      setThread(prev => [
        ...prev,
        { role: "user", content: text.length > 400 ? text.slice(0, 400) + "…" : text },
        {
          role: "assistant",
          content: summary,
          meta: [["Style", styleLabels[style]], ["Model", res.data?.model || model]],
        },
      ]);
    } catch (e) {
      setError(e?.response?.data?.detail || String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const hasThread = thread.length > 0 || loading || !!error;

  return (
    <ExperienceShell
      scrollRef={scrollRef}
      threadEndRef={threadEndRef}
      cp={cp}
      hasThread={hasThread}
      composer={(
        <Composer
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onSend={send}
          onKeyDown={handleKey}
          loading={loading}
          disabled={!input.trim()}
          placeholder={hasThread ? "Summarize another text…" : "Paste text to summarize…"}
          cp={cp}
          maxHeight={hasThread ? COMPOSER_FOLLOWUP_MAX : COMPOSER_MAX_SUMMARY}
        >
          {STYLE_OPTIONS.map(s => (
            <FeaturePill
              key={s}
              active={style === s}
              onClick={() => setStyle(s)}
              icon={s === "bullets" ? List : s === "brief" ? Target : BookOpen}
              label={styleLabels[s]}
              cp={cp}
            />
          ))}
        </Composer>
      )}
    >
      {!hasThread && (
        <EmptyState
          icon={FileText}
          title="Summarize anything"
          subtitle="Paste articles, reports, or long text below. Pick a style and get concise summaries instantly."
          cp={cp}
        />
      )}
      {thread.map((msg, i) => <MessageBubble key={i} {...msg} cp={cp} />)}
      {loading && <TypingIndicator cp={cp} />}
      {error && <ErrorBubble message={error} cp={cp} />}
    </ExperienceShell>
  );
}

/* ─── Vision Experience ─────────────────────────────────────────── */
function VisionExperience({ models, cp }) {
  const [thread, setThread] = useState([]);
  const [prompt, setPrompt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [model, setModel] = useState("llama-3.2-11b-vision-preview");
  const [maxTokens, setMaxTokens] = useState(700);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileRef = useRef(null);
  const scrollRef = useRef(null);
  const threadEndRef = useRef(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread, loading, error]);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") setImageUrl(reader.result); };
    reader.readAsDataURL(file);
  };

  const send = async () => {
    if (!imageUrl.trim() || loading) return;
    setError(null);
    setLoading(true);
    const userPrompt = prompt.trim() || "Describe this image.";
    try {
      const res = await cpService.groqReadImage({
        image_url: imageUrl, prompt: userPrompt, model, max_tokens: maxTokens,
      });
      const output = res.data?.output || "";
      setThread(prev => [
        ...prev,
        { role: "user", content: userPrompt, image: imageUrl },
        { role: "assistant", content: output, meta: [["Model", res.data?.model || model]] },
      ]);
      setImageUrl("");
      setImageFile(null);
      setPrompt("");
    } catch (e) {
      setError(e?.response?.data?.detail || String(e));
    } finally {
      setLoading(false);
    }
  };

  const hasThread = thread.length > 0 || loading || !!error;

  return (
    <ExperienceShell
      scrollRef={scrollRef}
      threadEndRef={threadEndRef}
      cp={cp}
      hasThread={hasThread}
      composer={(
        <>
          {imageUrl && (
            <div style={{
              display: "flex", alignItems: "center", gap: 12, marginBottom: 10,
              padding: "8px 12px", borderRadius: 14, background: GROQ_DIM, border: `1px solid ${GROQ}33`,
            }}>
              <img src={imageUrl} alt="Preview" style={{ width: 40, height: 40, borderRadius: 8, objectFit: "cover" }} />
              <span style={{ fontSize: 12, color: cp.text, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {imageFile?.name || "Image ready"}
              </span>
              <button type="button" onClick={() => { setImageUrl(""); setImageFile(null); }}
                style={{ background: "none", border: "none", cursor: "pointer", color: cp.textMuted }}>
                <X size={16} />
              </button>
            </div>
          )}

          <Composer
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onSend={send}
            loading={loading}
            disabled={!imageUrl.trim()}
            placeholder={imageUrl ? "Ask about this image…" : "Attach an image to begin…"}
            cp={cp}
            maxHeight={hasThread ? COMPOSER_FOLLOWUP_MAX : COMPOSER_MAX_CHAT}
          >
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
            <FeaturePill active={!!imageUrl} onClick={() => fileRef.current?.click()} icon={Paperclip} label="Attach" cp={cp} />
            <FeaturePill
              active={false}
              onClick={() => {
                const url = window.prompt("Image URL:");
                if (url) { setImageUrl(url); setImageFile(null); }
              }}
              icon={Globe}
              label="URL"
              cp={cp}
            />
          </Composer>
        </>
      )}
    >
      {!hasThread && (
        <EmptyState
          icon={ImageIcon}
          title="Vision analysis"
          subtitle="Upload an image or paste a URL, then ask Groq to read, describe, or extract information."
          cp={cp}
        />
      )}
      {thread.map((msg, i) => <MessageBubble key={i} {...msg} cp={cp} />)}
      {loading && <TypingIndicator cp={cp} />}
      {error && <ErrorBubble message={error} cp={cp} />}
    </ExperienceShell>
  );
}

/* ─── Models Catalog ────────────────────────────────────────────── */
function ModelsCatalog({ models, cp }) {
  const [search, setSearch] = useState("");

  if (!models || Object.keys(models).length === 0) {
    return (
      <div style={{ textAlign: "center", padding: 80 }}>
        <RefreshCw size={28} color={cp.textMuted} style={{ animation: "groq-spin 0.9s linear infinite", marginBottom: 12 }} />
        <p style={{ color: cp.textMuted, fontSize: 14 }}>Loading model catalog...</p>
      </div>
    );
  }

  const total = Object.values(models).reduce((a, c) => a + Object.keys(c || {}).length, 0);

  return (
    <div style={{ width: "100%", padding: "8px 0 32px" }}>
      <div style={{ display: "flex", gap: 12, marginBottom: 28, flexWrap: "wrap" }}>
        <div style={{
          padding: "16px 24px", borderRadius: 18, flex: 1, minWidth: 140,
          background: GROQ_DIM, border: `1px solid ${GROQ}33`,
        }}>
          <div style={{ fontSize: 28, fontWeight: 800, color: GROQ }}>{total}</div>
          <div style={{ fontSize: 12, color: cp.textMuted, fontWeight: 600 }}>Total Models</div>
        </div>
        {Object.entries(MODEL_CATEGORIES).map(([key, cfg]) => {
          const count = models[key] ? Object.keys(models[key]).length : 0;
          return (
            <div key={key} style={{
              padding: "16px 24px", borderRadius: 18, flex: 1, minWidth: 120,
              background: cp.bgElevated, border: `1px solid ${cp.cardBorder}`,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <cfg.icon size={14} color={cfg.color} />
                <span style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted }}>{cfg.label}</span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: cfg.color }}>{count}</div>
            </div>
          );
        })}
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search models..."
        style={{
          width: "100%", boxSizing: "border-box", padding: "12px 18px", borderRadius: 16,
          border: `1px solid ${cp.cardBorder}`, background: cp.bgElevated, color: cp.text,
          fontSize: 14, outline: "none", fontFamily: "inherit", marginBottom: 28,
        }}
      />

      {Object.entries(MODEL_CATEGORIES).map(([key, cfg]) => {
        const cat = models[key];
        if (!cat) return null;
        const filtered = Object.entries(cat).filter(([name, desc]) =>
          !search || name.toLowerCase().includes(search.toLowerCase()) || desc.toLowerCase().includes(search.toLowerCase())
        );
        if (!filtered.length) return null;
        return (
          <div key={key} style={{ marginBottom: 32 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <cfg.icon size={18} color={cfg.color} />
              <h3 style={{ fontSize: 16, fontWeight: 700, color: cp.text, margin: 0 }}>{cfg.label} Models</h3>
              <span style={{ fontSize: 12, color: cp.textMuted }}>({filtered.length})</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
              {filtered.map(([name, desc]) => (
                <div key={name} style={{
                  padding: "14px 16px", borderRadius: 16,
                  background: cp.bgElevated, border: `1px solid ${cp.cardBorder}`,
                  transition: "border-color 0.2s",
                }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: cp.text, fontFamily: "monospace", marginBottom: 4 }}>{name}</div>
                  <div style={{ fontSize: 11, color: cp.textMuted, lineHeight: 1.5 }}>{desc}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Main Page ───────────────────────────────────────────────── */
export default function CPGroq() {
  const { cp, btnGhost } = useCPTheme();
  const [activeTab, setActiveTab] = useState("chat");
  const [speedMode, setSpeedMode] = useState("instant");
  const [models, setModels] = useState(null);
  const [modelsLoading, setModelsLoading] = useState(true);

  const loadModels = useCallback(async () => {
    setModelsLoading(true);
    try {
      const res = await cpService.groqModels();
      setModels(res.data);
    } catch {
      setModels({});
    } finally {
      setModelsLoading(false);
    }
  }, []);

  useEffect(() => { loadModels(); }, [loadModels]);

  const tabs = [
    { id: "chat", label: "Chat", icon: MessageSquare },
    { id: "summary", label: "Summarize", icon: FileText },
    { id: "vision", label: "Vision", icon: ImageIcon },
    { id: "models", label: "Models", icon: Layers },
  ];

  const showSpeedToggle = activeTab === "chat" || activeTab === "summary";

  return (
    <CPLayout page="groq">
      <GroqStyles />

      <div className="groq-page" style={{
        width: "100%", display: "flex", flexDirection: "column",
        height: "calc(100vh - 180px)", minHeight: 560, boxSizing: "border-box",
      }}>
        {/* Header toolbar */}
        <header style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          flexWrap: "wrap", gap: 16, paddingBottom: 20, flexShrink: 0,
          borderBottom: `1px solid ${cp.cardBorder}`,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 14, flexShrink: 0,
              background: GROQ_DIM, border: `1px solid ${GROQ}33`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Zap size={24} color={GROQ} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: cp.text, margin: 0, letterSpacing: "-0.02em" }}>
                {activeTab === "chat" && "Groq Chat"}
                {activeTab === "summary" && "Groq Summarize"}
                {activeTab === "vision" && "Groq Vision"}
                {activeTab === "models" && "Groq Models"}
              </h1>
              <p style={{ fontSize: 13, color: cp.textMuted, margin: "4px 0 0" }}>
                LPU-powered ultra-fast inference
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            {showSpeedToggle && <SpeedToggle mode={speedMode} onChange={setSpeedMode} cp={cp} />}
            <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: cp.textMuted }}>
              {modelsLoading
                ? <RefreshCw size={11} color={GROQ} style={{ animation: "groq-spin 0.9s linear infinite" }} />
                : <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981" }} />}
              {modelsLoading ? "Loading models…" : "Models ready"}
            </span>
            <button type="button" onClick={loadModels} style={{ ...btnGhost(), padding: "6px 12px", fontSize: 11 }}>
              <RefreshCw size={11} /> Refresh
            </button>
          </div>
        </header>

        {/* Tab bar — full width */}
        <div style={{
          display: "flex", alignItems: "center", gap: 8, padding: "16px 0",
          flexShrink: 0, flexWrap: "wrap",
        }}>
          <div style={{
            display: "flex", gap: 4, padding: 4, borderRadius: 14,
            background: cp.bgElevated, border: `1px solid ${cp.cardBorder}`,
          }}>
            {tabs.map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: "flex", alignItems: "center", gap: 7,
                    padding: "8px 18px", borderRadius: 10, border: "none",
                    background: active ? cp.card : "transparent",
                    color: active ? GROQ : cp.textMuted,
                    fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                    boxShadow: active ? "0 2px 8px rgba(0,0,0,0.06)" : "none",
                    transition: "all 0.2s",
                  }}
                >
                  <Icon size={14} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content — fills remaining width & height */}
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", width: "100%", overflow: "hidden" }}>
          {activeTab === "chat" && <ChatExperience models={models} cp={cp} speedMode={speedMode} />}
          {activeTab === "summary" && <SummarizeExperience models={models} cp={cp} speedMode={speedMode} />}
          {activeTab === "vision" && <VisionExperience models={models} cp={cp} />}
          {activeTab === "models" && (
            <div className="groq-scroll" style={{ flex: 1, overflowY: "auto" }}>
              <ModelsCatalog models={models} cp={cp} />
            </div>
          )}
        </div>
      </div>
    </CPLayout>
  );
}
