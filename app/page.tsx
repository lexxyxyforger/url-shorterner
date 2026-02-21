"use client";

import { useState, useEffect, useCallback, useRef } from "react";

type LinkEntry = {
  slug: string;
  originalUrl: string;
  createdAt: number;
  clicks: number;
  clickLog: number[];
};

type Stats = {
  entries: LinkEntry[];
  totalClicks: number;
  totalLinks: number;
  base: string;
};

const SHORT_DOMAIN = "snip.ly";
const LS_KEY = "snip_links_v2";

// Pre-defined particles for SSR consistency
const PARTICLES = [
  { left: "15%", top: "20%", size: 2, delay: 0, duration: 15 },
  { left: "85%", top: "60%", size: 3, delay: 2, duration: 18 },
  { left: "25%", top: "80%", size: 2, delay: 4, duration: 12 },
  { left: "75%", top: "30%", size: 4, delay: 1, duration: 20 },
  { left: "45%", top: "50%", size: 3, delay: 3, duration: 16 },
  { left: "65%", top: "70%", size: 2, delay: 5, duration: 14 },
  { left: "35%", top: "40%", size: 3, delay: 0.5, duration: 19 },
  { left: "55%", top: "90%", size: 2, delay: 2.5, duration: 17 },
  { left: "10%", top: "60%", size: 4, delay: 4.5, duration: 13 },
  { left: "90%", top: "10%", size: 2, delay: 1.5, duration: 21 },
  { left: "5%", top: "45%", size: 3, delay: 3.5, duration: 16 },
  { left: "95%", top: "85%", size: 2, delay: 0.8, duration: 18 },
  { left: "50%", top: "15%", size: 3, delay: 2.8, duration: 14 },
  { left: "20%", top: "95%", size: 2, delay: 4.8, duration: 20 },
  { left: "80%", top: "25%", size: 4, delay: 1.2, duration: 12 },
  { left: "40%", top: "65%", size: 2, delay: 3.2, duration: 17 },
  { left: "60%", top: "5%", size: 3, delay: 5.2, duration: 19 },
  { left: "30%", top: "55%", size: 2, delay: 0.3, duration: 15 },
  { left: "70%", top: "45%", size: 3, delay: 2.3, duration: 13 },
  { left: "12%", top: "75%", size: 2, delay: 4.3, duration: 16 },
];

function saveToLocalStorage(entries: LinkEntry[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(entries));
  } catch {}
}

function loadFromLocalStorage(): LinkEntry[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function timeAgo(ms: number): string {
  const diff = Date.now() - ms;
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function truncate(str: string, n: number) {
  return str.length > n ? str.slice(0, n) + "…" : str;
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return url;
  }
}

// Styles object
const styles: Record<string, React.CSSProperties> = {
  // Layout
  page: {
    minHeight: "100vh",
    background: "#0a0a0f",
    color: "#f5f5f7",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    position: "relative",
    overflowX: "hidden",
  },
  container: {
    maxWidth: 1200,
    margin: "0 auto",
    padding: "0 24px",
  },

  // Background effects
  gridBg: {
    position: "fixed",
    inset: 0,
    pointerEvents: "none",
    backgroundImage: `
      linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
    `,
    backgroundSize: "50px 50px",
    maskImage:
      "radial-gradient(ellipse 80% 50% at 50% 0%, black 40%, transparent 100%)",
  },
  glow1: {
    position: "fixed",
    width: 600,
    height: 600,
    top: -200,
    right: -200,
    background:
      "radial-gradient(circle, rgba(0,255,179,0.15) 0%, transparent 70%)",
    filter: "blur(80px)",
    pointerEvents: "none",
  },
  glow2: {
    position: "fixed",
    width: 500,
    height: 500,
    bottom: -150,
    left: -150,
    background:
      "radial-gradient(circle, rgba(124,106,255,0.15) 0%, transparent 70%)",
    filter: "blur(80px)",
    pointerEvents: "none",
  },
  spotlight: {
    position: "fixed",
    inset: 0,
    pointerEvents: "none",
    background:
      "radial-gradient(600px circle at var(--x, 50%) var(--y, 50%), rgba(0,255,179,0.08), transparent 50%)",
  },

  // Header
  header: {
    position: "sticky",
    top: 0,
    zIndex: 50,
    background: "rgba(10,10,15,0.8)",
    backdropFilter: "blur(20px)",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    padding: "16px 0",
  },
  headerInner: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logo: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  logoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    background: "linear-gradient(135deg, #00ffb3, #7c6aff)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 18,
    boxShadow: "0 0 20px rgba(0,255,179,0.3)",
  },
  logoText: {
    fontSize: 18,
    fontWeight: 700,
    letterSpacing: "-0.5px",
    background: "linear-gradient(90deg, #fff, #00ffb3)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  logoSub: {
    fontSize: 10,
    color: "#71717a",
    fontFamily: "monospace",
    letterSpacing: 1,
  },
  liveBadge: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    padding: "6px 12px",
    background: "rgba(0,255,179,0.1)",
    border: "1px solid rgba(0,255,179,0.2)",
    borderRadius: 99,
    fontSize: 12,
    fontFamily: "monospace",
    color: "#00ffb3",
    fontWeight: 600,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "#00ffb3",
    boxShadow: "0 0 8px #00ffb3",
  },
  statsPill: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "6px 14px",
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 99,
    fontSize: 12,
    fontFamily: "monospace",
    color: "#71717a",
  },

  // Hero
  hero: {
    textAlign: "center",
    padding: "80px 0 60px",
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "8px 16px",
    background: "rgba(0,255,179,0.08)",
    border: "1px solid rgba(0,255,179,0.15)",
    borderRadius: 99,
    fontSize: 11,
    fontFamily: "monospace",
    color: "#00ffb3",
    marginBottom: 24,
  },
  title: {
    fontSize: "clamp(2.5rem, 6vw, 4.5rem)",
    fontWeight: 800,
    letterSpacing: "-2px",
    lineHeight: 1.1,
    marginBottom: 20,
    color: "#fff",
  },
  gradientText: {
    background:
      "linear-gradient(135deg, #00ffb3 0%, #7c6aff 50%, #ff4d6d 100%)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  subtitle: {
    fontSize: 17,
    color: "#a1a1aa",
    maxWidth: 480,
    margin: "0 auto",
    lineHeight: 1.6,
  },

  // Input section
  inputSection: {
    marginBottom: 40,
  },
  inputCard: {
    background: "rgba(255,255,255,0.02)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 24,
    padding: 32,
    boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
  },
  inputRow: {
    display: "flex",
    gap: 12,
    marginBottom: 16,
    flexWrap: "wrap" as const,
  },
  inputWrapper: {
    flex: 1,
    minWidth: 280,
    position: "relative",
  },
  input: {
    width: "100%",
    padding: "16px 20px 16px 48px",
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 16,
    color: "#fff",
    fontSize: 15,
    outline: "none",
    transition: "all 0.2s",
  },
  inputIcon: {
    position: "absolute",
    left: 18,
    top: "50%",
    transform: "translateY(-50%)",
    opacity: 0.4,
    fontSize: 16,
  },
  button: {
    padding: "16px 28px",
    background: "linear-gradient(135deg, #00ffb3, #7c6aff)",
    color: "#0a0a0f",
    border: "none",
    borderRadius: 16,
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: 8,
    transition: "all 0.2s",
    boxShadow: "0 4px 20px rgba(0,255,179,0.3)",
  },
  customSlugBox: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "12px 16px",
    background: "rgba(0,0,0,0.2)",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.04)",
  },
  slugPrefix: {
    fontFamily: "monospace",
    fontSize: 14,
    color: "#00ffb3",
    fontWeight: 600,
  },
  slugInput: {
    flex: 1,
    background: "transparent",
    border: "none",
    color: "#fff",
    fontFamily: "monospace",
    fontSize: 14,
    outline: "none",
  },
  slugHint: {
    fontSize: 12,
    color: "#71717a",
    fontFamily: "monospace",
  },

  // Messages
  errorBox: {
    marginTop: 16,
    padding: "14px 18px",
    background: "rgba(255,77,109,0.08)",
    border: "1px solid rgba(255,77,109,0.2)",
    borderRadius: 12,
    color: "#ff6b85",
    fontSize: 14,
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  successBox: {
    marginTop: 20,
    padding: 24,
    background: "rgba(0,255,179,0.05)",
    border: "1px solid rgba(0,255,179,0.15)",
    borderRadius: 16,
  },

  // Stats grid
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: 16,
    marginBottom: 40,
  },
  statCard: {
    padding: 24,
    borderRadius: 20,
    border: "1px solid rgba(255,255,255,0.06)",
    transition: "all 0.3s",
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 12,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 800,
    letterSpacing: "-1px",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#71717a",
    fontFamily: "monospace",
    textTransform: "uppercase" as const,
    letterSpacing: 1,
  },

  // Tabs
  tabsHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    flexWrap: "wrap" as const,
    gap: 16,
  },
  tabs: {
    display: "flex",
    gap: 4,
    padding: 4,
    background: "rgba(255,255,255,0.02)",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.04)",
  },
  tab: {
    padding: "10px 20px",
    borderRadius: 10,
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer",
    border: "none",
    background: "transparent",
    color: "#71717a",
    transition: "all 0.2s",
  },
  tabActive: {
    background: "rgba(0,255,179,0.1)",
    color: "#00ffb3",
  },

  // Link cards
  linkList: {
    display: "flex",
    flexDirection: "column" as const,
    gap: 12,
  },
  linkCard: {
    padding: "20px 24px",
    background: "rgba(255,255,255,0.02)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 16,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap" as const,
    transition: "all 0.2s",
  },
  linkInfo: {
    display: "flex",
    alignItems: "center",
    gap: 16,
    flex: 1,
    minWidth: 0,
  },
  favicon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.08)",
  },
  linkMeta: {
    flex: 1,
    minWidth: 0,
  },
  linkShort: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontFamily: "monospace",
    fontSize: 15,
    color: "#00ffb3",
    fontWeight: 600,
    textDecoration: "none",
    marginBottom: 4,
  },
  linkLong: {
    fontSize: 13,
    color: "#71717a",
    fontFamily: "monospace",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap" as const,
  },
  linkBadge: {
    display: "inline-flex",
    padding: "4px 10px",
    background: "rgba(0,255,179,0.1)",
    border: "1px solid rgba(0,255,179,0.15)",
    borderRadius: 99,
    fontSize: 11,
    fontFamily: "monospace",
    color: "#00ffb3",
    fontWeight: 600,
  },
  linkActions: {
    display: "flex",
    gap: 8,
  },
  actionBtn: {
    padding: "8px 14px",
    borderRadius: 10,
    fontSize: 12,
    fontFamily: "monospace",
    fontWeight: 500,
    cursor: "pointer",
    border: "none",
    transition: "all 0.2s",
  },

  // Analytics
  analyticsCard: {
    padding: 32,
    background: "rgba(255,255,255,0.02)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 20,
  },
  chartRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  chartBar: {
    flex: 1,
    height: 8,
    background: "rgba(255,255,255,0.04)",
    borderRadius: 99,
    overflow: "hidden",
  },
  chartFill: {
    height: "100%",
    background: "linear-gradient(90deg, #00ffb3, #7c6aff)",
    borderRadius: 99,
    transition: "width 1s ease",
  },

  // Footer
  footer: {
    marginTop: "auto",
    padding: "24px 0",
    borderTop: "1px solid rgba(255,255,255,0.06)",
    textAlign: "center",
  },
  footerText: {
    fontSize: 12,
    color: "#71717a",
    fontFamily: "monospace",
  },

  // Empty state
  empty: {
    padding: "60px 40px",
    textAlign: "center",
    color: "#71717a",
  },
};

// Animation keyframes
const GlobalStyles = () => (
  <style>{`
    @keyframes fadeSlideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes float {
      0%, 100% { transform: translateY(0); opacity: 0; }
      10%, 90% { opacity: 0.6; }
      100% { transform: translateY(-100vh); }
    }
    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .anim-1 { animation: fadeSlideUp 0.6s ease both; }
    .anim-2 { animation: fadeSlideUp 0.6s 0.1s ease both; }
    .anim-3 { animation: fadeSlideUp 0.6s 0.2s ease both; }
    .anim-4 { animation: fadeSlideUp 0.6s 0.3s ease both; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { 
      background: #0a0a0f; 
      color: #f5f5f7; 
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    ::selection { background: rgba(0,255,179,0.2); }
  `}</style>
);

function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button
      onClick={handleCopy}
      style={{
        ...styles.actionBtn,
        background: copied ? "rgba(0,255,179,0.2)" : "rgba(0,255,179,0.08)",
        color: "#00ffb3",
        border: `1px solid ${copied ? "rgba(0,255,179,0.3)" : "rgba(0,255,179,0.15)"}`,
      }}
    >
      {copied ? "✓ Copied!" : label}
    </button>
  );
}

function ParticleBackground() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <div
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}
    >
      {PARTICLES.map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: p.size,
            height: p.size,
            left: p.left,
            top: p.top,
            background: "rgba(0,255,179,0.4)",
            borderRadius: "50%",
            filter: "blur(1px)",
            animation: `float ${p.duration}s linear infinite`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [customSlug, setCustomSlug] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [newLink, setNewLink] = useState<{
    shortUrl: string;
    realUrl: string;
    entry: LinkEntry;
  } | null>(null);
  const [stats, setStats] = useState<Stats>({
    entries: [],
    totalClicks: 0,
    totalLinks: 0,
    base: "",
  });
  const [localEntries, setLocalEntries] = useState<LinkEntry[]>([]);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const [tab, setTab] = useState<"links" | "analytics">("links");
  const [pulse, setPulse] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalEntries(loadFromLocalStorage());
    inputRef.current?.focus();
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/shorten");
      const data = await res.json();
      if (data.totalClicks !== 0) {
        setPulse(true);
        setTimeout(() => setPulse(false), 600);
      }
      const merged = [
        ...data.entries,
        ...loadFromLocalStorage().filter(
          (l) => !data.entries.find((e: LinkEntry) => e.slug === l.slug),
        ),
      ].sort((a, b) => b.createdAt - a.createdAt);
      setStats({ ...data, entries: merged });
      saveToLocalStorage(merged);
      setLocalEntries(merged);
    } catch {}
  }, []);

  useEffect(() => {
    fetchStats();
    const id = setInterval(fetchStats, 3000);
    return () => clearInterval(id);
  }, [fetchStats]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({
        x: (e.clientX / window.innerWidth) * 100,
        y: (e.clientY / window.innerHeight) * 100,
      });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNewLink(null);

    const res = await fetch("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: url.trim(), customSlug: customSlug.trim() }),
    });
    const data = await res.json();
    setLoading(false);

    if (data.error) setError(data.error);
    else {
      setNewLink(data);
      setUrl("");
      setCustomSlug("");
      fetchStats();
    }
  }

  async function handleDelete(slug: string) {
    setDeletingSlug(slug);
    await fetch("/api/shorten", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });
    setDeletingSlug(null);
    if (newLink?.entry.slug === slug) setNewLink(null);
    const updated = localEntries.filter((e) => e.slug !== slug);
    setLocalEntries(updated);
    saveToLocalStorage(updated);
    fetchStats();
  }

  const displayEntries =
    stats.entries.length > 0 ? stats.entries : localEntries;
  const topLink = displayEntries.reduce<LinkEntry | null>(
    (top, e) => (!top || e.clicks > top.clicks ? e : top),
    null,
  );
  const totalClicks = displayEntries.reduce((s, e) => s + e.clicks, 0);

  return (
    <>
      <GlobalStyles />
      <ParticleBackground />

      {/* Background effects */}
      <div style={styles.gridBg} />
      <div style={styles.glow1} />
      <div style={styles.glow2} />
      <div
        style={
          {
            ...styles.spotlight,
            "--x": `${mousePos.x}%`,
            "--y": `${mousePos.y}%`,
          } as React.CSSProperties
        }
      />

      <div style={styles.page}>
        {/* Header */}
        <header style={styles.header}>
          <div style={{ ...styles.container, ...styles.headerInner }}>
            <div style={styles.logo}>
              <div style={styles.logoIcon}>✂</div>
              <div>
                <div style={styles.logoText}>Snip</div>
                <div style={styles.logoSub}>URL SHORTENER</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={styles.liveBadge}>
                <div
                  style={{ ...styles.liveDot, animation: "pulse 2s infinite" }}
                />
                LIVE
              </div>
              <div style={styles.statsPill}>
                <span
                  style={{
                    color: pulse ? "#00ffb3" : "#a1a1aa",
                    transition: "color 0.3s",
                  }}
                >
                  {displayEntries.length}
                </span>
                <span>links ·</span>
                <span
                  style={{
                    color: pulse ? "#00ffb3" : "#a1a1aa",
                    transition: "color 0.3s",
                  }}
                >
                  {totalClicks}
                </span>
                <span>clicks</span>
              </div>
            </div>
          </div>
        </header>

        <main style={styles.container}>
          {/* Hero */}
          <div style={styles.hero} className="anim-1">
            <div style={styles.badge}>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: "#00ffb3",
                  boxShadow: "0 0 8px #00ffb3",
                }}
              />
              FREE FOREVER
            </div>
            <h1 style={styles.title}>
              Short links, <span style={styles.gradientText}>big results.</span>
            </h1>
            <p style={styles.subtitle}>
              Create clean, trackable short links in seconds. Your data stays in
              your browser.
            </p>
          </div>

          {/* Input */}
          <div style={styles.inputSection} className="anim-2">
            <div style={styles.inputCard}>
              <form onSubmit={handleSubmit}>
                <div style={styles.inputRow}>
                  <div style={styles.inputWrapper}>
                    <span style={styles.inputIcon}>🔗</span>
                    <input
                      ref={inputRef}
                      type="text"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="Paste your long URL here..."
                      style={styles.input}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading || !url.trim()}
                    style={{
                      ...styles.button,
                      opacity: loading || !url.trim() ? 0.5 : 1,
                      cursor:
                        loading || !url.trim() ? "not-allowed" : "pointer",
                    }}
                  >
                    {loading ? (
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          style={{ animation: "spin 1s linear infinite" }}
                        >
                          <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                          <path d="M12 2a10 10 0 0 1 10 10" />
                        </svg>
                        Processing...
                      </span>
                    ) : (
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <line x1="12" y1="5" x2="12" y2="19" />
                          <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        Shorten
                      </span>
                    )}
                  </button>
                </div>

                <div style={styles.customSlugBox}>
                  <span style={styles.slugPrefix}>{SHORT_DOMAIN}/</span>
                  <input
                    type="text"
                    value={customSlug}
                    onChange={(e) =>
                      setCustomSlug(
                        e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""),
                      )
                    }
                    placeholder="custom-alias"
                    style={styles.slugInput}
                  />
                  <span style={styles.slugHint}>letters, numbers, - _</span>
                </div>
              </form>

              {error && (
                <div style={styles.errorBox}>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  {error}
                </div>
              )}

              {newLink && (
                <div style={styles.successBox}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 20,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: 12,
                          color: "#00ffb3",
                          fontFamily: "monospace",
                          fontWeight: 700,
                          marginBottom: 8,
                          letterSpacing: 1,
                        }}
                      >
                        ✓ LINK CREATED
                      </div>
                      <a
                        href={newLink.realUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontFamily: "monospace",
                          fontSize: 20,
                          fontWeight: 700,
                          color: "#fff",
                          textDecoration: "none",
                        }}
                      >
                        {newLink.shortUrl}
                      </a>
                      <div
                        style={{
                          marginTop: 4,
                          fontSize: 13,
                          color: "#71717a",
                          fontFamily: "monospace",
                        }}
                      >
                        → {truncate(newLink.entry.originalUrl, 50)}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <CopyButton text={newLink.shortUrl} label="Copy" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Stats */}
          <div style={styles.statsGrid} className="anim-3">
            {[
              {
                icon: "🔗",
                label: "Total Links",
                value: displayEntries.length,
                color: "#00ffb3",
                bg: "rgba(0,255,179,0.08)",
              },
              {
                icon: "👆",
                label: "Total Clicks",
                value: totalClicks.toLocaleString(),
                color: "#7c6aff",
                bg: "rgba(124,106,255,0.08)",
              },
              {
                icon: "🏆",
                label: "Top Link",
                value: topLink ? `/${topLink.slug}` : "—",
                color: "#ffd700",
                bg: "rgba(255,215,0,0.08)",
              },
              {
                icon: "🔥",
                label: "Top Clicks",
                value: topLink?.clicks ?? 0,
                color: "#ff6b85",
                bg: "rgba(255,107,133,0.08)",
              },
            ].map((stat, i) => (
              <div
                key={i}
                style={{
                  ...styles.statCard,
                  background: stat.bg,
                  borderColor: `${stat.color}20`,
                }}
              >
                <div style={{ ...styles.statIcon, color: stat.color }}>
                  {stat.icon}
                </div>
                <div style={{ ...styles.statValue, color: stat.color }}>
                  {stat.value}
                </div>
                <div style={styles.statLabel}>{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="anim-4">
            <div style={styles.tabsHeader}>
              <div style={styles.tabs}>
                {(["links", "analytics"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    style={{
                      ...styles.tab,
                      ...(tab === t ? styles.tabActive : {}),
                    }}
                  >
                    {t === "links" ? "🔗 Links" : "📊 Analytics"}
                  </button>
                ))}
              </div>
              <span
                style={{
                  fontSize: 12,
                  color: "#71717a",
                  fontFamily: "monospace",
                }}
              >
                {displayEntries.length} links · auto-sync
              </span>
            </div>

            {tab === "links" && (
              <div style={styles.linkList}>
                {displayEntries.length === 0 ? (
                  <div
                    style={{
                      ...styles.empty,
                      background: "rgba(255,255,255,0.02)",
                      borderRadius: 20,
                      border: "1px solid rgba(255,255,255,0.06)",
                    }}
                  >
                    <div style={{ fontSize: 48, marginBottom: 16 }}>✂️</div>
                    <p>No links yet. Create your first one!</p>
                  </div>
                ) : (
                  displayEntries.map((entry, i) => {
                    const shortUrl = `https://${SHORT_DOMAIN}/${entry.slug}`;
                    return (
                      <div
                        key={entry.slug}
                        style={{
                          ...styles.linkCard,
                          animation: `fadeSlideUp 0.4s ease ${i * 0.05}s both`,
                        }}
                      >
                        <div style={styles.linkInfo}>
                          <FaviconImg url={entry.originalUrl} />
                          <div style={styles.linkMeta}>
                            <a
                              href={`/${entry.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={styles.linkShort}
                            >
                              {SHORT_DOMAIN}/{entry.slug}
                              <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                              >
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                <polyline points="15 3 21 3 21 9" />
                                <line x1="10" y1="14" x2="21" y2="3" />
                              </svg>
                            </a>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 12,
                                flexWrap: "wrap",
                              }}
                            >
                              <span style={styles.linkBadge}>
                                {entry.clicks} clicks
                              </span>
                              <span
                                style={{
                                  fontSize: 12,
                                  color: "#71717a",
                                  fontFamily: "monospace",
                                }}
                              >
                                {timeAgo(entry.createdAt)}
                              </span>
                              <span
                                style={styles.linkLong}
                                title={entry.originalUrl}
                              >
                                {truncate(entry.originalUrl, 60)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div style={styles.linkActions}>
                          <CopyButton text={shortUrl} />
                          <button
                            onClick={() => handleDelete(entry.slug)}
                            disabled={deletingSlug === entry.slug}
                            style={{
                              ...styles.actionBtn,
                              background: "rgba(255,107,133,0.08)",
                              color: "#ff6b85",
                              border: "1px solid rgba(255,107,133,0.15)",
                            }}
                          >
                            {deletingSlug === entry.slug ? "..." : "Delete"}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {tab === "analytics" && (
              <div style={styles.analyticsCard}>
                <div
                  style={{
                    fontSize: 12,
                    color: "#71717a",
                    fontFamily: "monospace",
                    marginBottom: 24,
                    letterSpacing: 1,
                    textTransform: "uppercase",
                  }}
                >
                  Top Links by Clicks
                </div>
                {[...displayEntries]
                  .sort((a, b) => b.clicks - a.clicks)
                  .slice(0, 5)
                  .map((e, i) => {
                    const max = Math.max(
                      ...displayEntries.map((x) => x.clicks),
                      1,
                    );
                    return (
                      <div key={e.slug} style={styles.chartRow}>
                        <span
                          style={{
                            width: 20,
                            fontFamily: "monospace",
                            fontSize: 12,
                            color: "#71717a",
                            fontWeight: 700,
                          }}
                        >
                          {i + 1}
                        </span>
                        <span
                          style={{
                            width: 100,
                            fontFamily: "monospace",
                            fontSize: 14,
                            color: "#00ffb3",
                          }}
                        >
                          /{e.slug}
                        </span>
                        <div style={styles.chartBar}>
                          <div
                            style={{
                              ...styles.chartFill,
                              width: `${(e.clicks / max) * 100}%`,
                            }}
                          />
                        </div>
                        <span
                          style={{
                            width: 50,
                            fontFamily: "monospace",
                            fontSize: 14,
                            color: "#fff",
                            fontWeight: 700,
                            textAlign: "right",
                          }}
                        >
                          {e.clicks}
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </main>

        {/* Footer */}
        <footer style={styles.footer}>
          <div style={styles.container}>
            <p style={styles.footerText}>
              Snip v2.0 · Local-first · Data persists in browser storage
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}

function FaviconImg({ url }: { url: string }) {
  const [err, setErr] = useState(false);
  const domain = getDomain(url);
  if (err)
    return (
      <div
        style={{
          ...styles.favicon,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 14,
        }}
      >
        🔗
      </div>
    );
  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${domain}&sz=64`}
      alt=""
      width={32}
      height={32}
      style={styles.favicon}
      onError={() => setErr(true)}
    />
  );
}
