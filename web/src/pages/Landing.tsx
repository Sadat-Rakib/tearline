import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Boxes,
  Braces,
  Check,
  Copy,
  FileText,
  Fingerprint,
  Globe,
  KeyRound,
  Layers,
  ListOrdered,
  Lock,
  Plug,
  Radar,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
  type LucideIcon,
} from "lucide-react";
import "../landing.css";
import { TearCanvas } from "../components/TearCanvas";
import { Mark } from "../components/Logo";
import { CLIENTS, ICONS } from "../lib/agents";
import { createAvatar } from "@dicebear/core";
import { notionists } from "@dicebear/collection";
import { useAssets } from "../lib/assets";
import { useHealth } from "../lib/useHealth";
import { BRAND, IMAGE, REPO, SLUG, STATIC } from "../lib/mode";

// MARK: Helpers

function useInView<T extends Element>(options: IntersectionObserverInit = { threshold: 0.2 }) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        observer.disconnect();
      }
    }, options);
    observer.observe(node);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [ref, inView] as const;
}

function Lines({ lines, inView, delay = 0 }: { lines: string[]; inView: boolean; delay?: number }) {
  return (
    <>
      {lines.map((line, index) => (
        <span key={line} className={`lp-line ${inView ? "is-in" : ""}`}>
          <span style={{ transitionDelay: `${delay + index * 90}ms` }}>{line}</span>
        </span>
      ))}
    </>
  );
}

function isUrl(text: string) {
  return /^https?:\/\//i.test(text) || (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) && !text.includes(" "));
}

function CopyLink({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="lp-copy"
      onClick={() =>
        navigator.clipboard
          .writeText(text)
          .then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1400);
          })
          .catch(() => undefined)
      }
    >
      {done ? <Check size={14} /> : <Copy size={14} />} {done ? "Copied" : "Copy"}
    </button>
  );
}

function Code({ label, code }: { label: string; code: string }) {
  return (
    <div className="lp-code">
      <div className="lp-code__bar">
        <span>{label}</span>
        <CopyLink text={code} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

// MARK: Page

export default function Landing() {
  useEffect(() => {
    document.title = `${BRAND}: web search and page reading that passes bot checks`;
  }, []);
  return (
    <div className="lp">
      <div className="lp-sheet">
        <Hero>
          <Intro />
        </Hero>
        <Strip />
        <Why />
        <Features />
        <Connect />
        <Api />
        <Faq />
        <NightBand />
        <Footer />
      </div>
    </div>
  );
}

// MARK: Hero

const MENU = [
  { href: "#why", label: `Why ${BRAND}`, note: "The story" },
  { href: "#features", label: "Features", note: "What it does" },
  { href: "#connect", label: "Connect an agent", note: "MCP" },
  { href: "#api", label: "API", note: "JSON" },
  { href: REPO, label: "Source code", note: "GitHub" },
];

function Hero({ children }: { children?: React.ReactNode }) {
  const art = useAssets();
  const [menu, setMenu] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [hint, setHint] = useState(true);
  const hero = useRef<HTMLElement>(null);
  const onReady = useCallback((ok: boolean) => setFallback(!ok), []);
  useEffect(() => {
    const node = hero.current;
    const hide = () => setHint(false);
    node?.addEventListener("pointermove", hide, { once: true });
    return () => node?.removeEventListener("pointermove", hide);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const close = (event: MouseEvent) => !(event.target as HTMLElement).closest(".lp-brand, .lp-dropdown") && setMenu(false);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menu]);

  return (
    <header ref={hero} className="lp-hero" style={art ? { backgroundImage: `url("${art.skySmall}")` } : undefined}>
      {art && fallback && <div className="lp-hero__fallback" style={{ backgroundImage: `url("${art.sky}")` }} />}
      {art && !fallback && <TearCanvas mode="hero" paper={art.sky} under={art.heroUnder} hand={art.hand} onReady={onReady} />}
      <nav className="lp-nav" aria-label="Main">
        <div>
          <div className="lp-brand">
            <Mark className="lp-brand__mark" />
            <span className="lp-brand__name">{BRAND}</span>
            <button className="lp-menu" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <span className="lp-menu__lines">
                <span />
                <span />
              </span>
            </button>
          </div>
          {menu && (
            <div className="lp-dropdown" role="menu">
              {MENU.map((item) => (
                <a key={item.href} href={item.href} role="menuitem" onClick={() => setMenu(false)}>
                  {item.label} <small>{item.note}</small>
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="lp-nav__right">
          {STATIC ? (
            <>
              <a className="lp-nav__link" href={REPO} target="_blank" rel="noreferrer">
                GitHub
              </a>
              <a className="lp-btn lp-btn--nav" href="#connect">
                Get started
              </a>
            </>
          ) : (
            <>
              <a className="lp-nav__link" href="#api">
                API
              </a>
              <Link className="lp-btn lp-btn--nav" to="/app">
                Open the app
              </Link>
            </>
          )}
        </div>
      </nav>
      <div className="lp-hero__stage">{children}</div>
      <div className={`lp-hint ${hint ? "" : "is-gone"}`}>Move to tear through the wall</div>
    </header>
  );
}

// MARK: Intro

// Cartoon people (DiceBear Notionists, CC0) next to the agents they work with.
const person = (seed: string, backgroundColor: string) =>
  createAvatar(notionists, { seed, backgroundColor: [backgroundColor], scale: 110 }).toDataUri();

const FACES = [
  { key: "ana", src: person("Ana", "dbeafe"), title: "", agent: false },
  { key: "kofi", src: person("Kofi", "fde68a"), title: "", agent: false },
  { key: "mei", src: person("Mei", "e9d5ff"), title: "", agent: false },
  { key: "claude", src: ICONS.claudeCode, title: "Claude Code", agent: true },
  { key: "codex", src: ICONS.codex, title: "Codex", agent: true },
  { key: "opencode", src: ICONS.opencode, title: "OpenCode", agent: true },
  { key: "zai", src: ICONS.zai, title: "Z Code", agent: true },
];

function Intro() {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.1 });
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const text = value.trim();
    if (!text) return navigate("/app");
    navigate(isUrl(text) ? `/app?url=${encodeURIComponent(/^https?:/i.test(text) ? text : `https://${text}`)}` : `/app?q=${encodeURIComponent(text)}`);
  };
  return (
    <div ref={ref} className="lp-intro">
      <div className="lp-social">
        <div className="lp-avatars" aria-hidden="true">
          {FACES.map((face, index) => (
            <span key={face.key} className={`lp-avatar ${face.agent ? "lp-avatar--agent" : ""}`} title={face.title} style={{ animationDelay: `${200 + index * 90}ms` }}>
              <img src={face.src} alt="" draggable={false} />
            </span>
          ))}
        </div>
        <span className="lp-social__divider" />
        <span className="lp-social__text">For people and their AI agents</span>
      </div>
      <h1 className="lp-headline lp-serif">
        <Lines lines={["Search the web,", "read what's blocked"]} inView={inView} />
      </h1>
      <p className="lp-lede">
        {BRAND} finds pages and turns them into clean Markdown, including pages behind bot checks. No browser and no API keys.
      </p>
      {STATIC ? (
        <InstallLine />
      ) : (
      <form className="lp-try" onSubmit={submit} role="search">
        <input value={value} onChange={(event) => setValue(event.target.value)} placeholder="Search anything, or paste a link to read it" aria-label="Search or paste a link" />
        <button className="lp-btn" type="submit">
          {isUrl(value.trim()) ? "Read" : "Search"}
        </button>
      </form>
      )}
    </div>
  );
}

function InstallLine() {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const client = CLIENTS[index];
  useEffect(() => {
    if (!auto || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setIndex((index + 1) % CLIENTS.length), 3600);
    return () => window.clearTimeout(timer);
  }, [index, auto, paused]);
  const pick = (next: number) => {
    setAuto(false);
    setIndex(next);
  };
  const copy = async () => {
    setAuto(false);
    try {
      await navigator.clipboard.writeText(client.command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="lp-install" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
      <div className="lp-agents" role="tablist" aria-label="Your agent">
        {CLIENTS.map((item, at) => (
          <button key={item.name} type="button" role="tab" aria-selected={at === index} className={at === index ? "is-active" : ""} onClick={() => pick(at)}>
            {item.icon ? <img src={item.icon} alt="" /> : <CodeGlyph />}
            {item.name}
            {at === index && auto && !paused && <i className="lp-agents__progress" />}
          </button>
        ))}
      </div>
      <div className="lp-try lp-try--install">
        <input key={client.name} readOnly value={client.command} aria-label={`Command to add ${BRAND} to ${client.name}`} onFocus={(event) => event.currentTarget.select()} />
        <button className="lp-btn" type="button" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="lp-install__where">
        {client.where} · needs Docker
      </p>
    </div>
  );
}

function CodeGlyph() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 6l-4 4 4 4M13 6l4 4-4 4" />
    </svg>
  );
}

// MARK: Strip

const STRIP: { name: string; icon?: string; code?: boolean }[] = [
  { name: "Claude Code", icon: ICONS.claudeCode },
  { name: "Codex", icon: ICONS.codex },
  { name: "Cursor", icon: ICONS.cursor },
  { name: "VS Code", code: true },
  { name: "OpenCode", icon: ICONS.opencode },
  { name: "Z Code", icon: ICONS.zai },
  { name: "Gemini CLI", icon: ICONS.geminiCli },
  { name: "Any MCP client", code: true },
];

function Strip() {
  return (
    <div className="lp-strip" aria-label="Works with Claude Code, Codex, Cursor, VS Code, OpenCode, Z Code, Gemini CLI and any MCP client">
      <div className="lp-strip__track">
        {[0, 1, 2].map((copy) => [
          <div key={`${copy}-label`} className="lp-cell lp-cell--label" aria-hidden={copy > 0}>
            Works with
          </div>,
          ...STRIP.map((item) => (
            <div key={`${copy}-${item.name}`} className="lp-cell" aria-hidden={copy > 0}>
              {item.icon ? <img src={item.icon} alt="" /> : <CodeGlyph />}
              {item.name}
            </div>
          )),
        ])}
      </div>
    </div>
  );
}

// MARK: Why

const USUAL = [
  "A monthly plan or an API key before your first search",
  "A hidden browser that's slow and eats memory",
  "Stuck at \"Checking your browser...\" on protected pages",
  "Your searches go through someone else's servers",
];
const OURS = [
  "No plan, no key, no signup",
  "About a second a page, in 235 MB of memory",
  "Read 42 of 64 bot-protected pages in testing",
  "Runs on your machine, with the AI coding tool you already use",
];

function Why() {
  const [ref, inView] = useInView<HTMLElement>();
  return (
    <section id="why" ref={ref} className="lp-section lp-why">
      <div className={`lp-reveal ${inView ? "is-in" : ""}`}>
        <div className="lp-kicker">Why {BRAND}</div>
        <h2 className="lp-serif lp-why__title">Your agent shouldn't need a paid plan to read a web page.</h2>
        <p className="lp-why__story">
          Scroll any feed and you'll see tool after tool for AI search and scraping. Most want a monthly plan or an API
          key before you can try them. The free ones run a whole hidden browser, or they hit a bot check and give up. I
          needed my agents to read the web while building my startup, so I built {BRAND}. It's free, it needs no key or
          signup, and it runs on your own machine with the AI coding tool you already use. You keep your money, your
          time and your data.
        </p>
      </div>
      <div className={`lp-why__grid lp-reveal ${inView ? "is-in" : ""}`} style={{ transitionDelay: "80ms" }}>
        <div className="lp-why__card">
          <div className="lp-why__head">
            <b>The usual way</b>
            <span className="lp-why__tag lp-why__tag--bad">Costs you</span>
          </div>
          <ul>
            {USUAL.map((line) => (
              <li key={line}>
                <span className="lp-why__icon lp-why__icon--bad" aria-hidden="true">
                  <svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                </span>
                {line}
              </li>
            ))}
          </ul>
        </div>
        <div className="lp-why__card lp-why__card--ours">
          <div className="lp-why__head">
            <b>{BRAND}</b>
            <span className="lp-why__tag lp-why__tag--good">Free</span>
          </div>
          <ul>
            {OURS.map((line) => (
              <li key={line}>
                <span className="lp-why__icon lp-why__icon--good" aria-hidden="true">
                  <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                </span>
                {line}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// MARK: Features

type Tab = {
  tab: string;
  heading: string;
  paragraph: string;
  items: { icon: LucideIcon; label: string; text: string }[];
  chart: { title: string; tag: string; note: string; bars: { name: string; value: number; label: string }[] };
};

// Chart numbers are from the project's published benchmark (64 bot-protected pages, 30 search queries).
const TABS: Tab[] = [
  {
    tab: "Bot checks",
    heading: "Reads pages that block other tools",
    paragraph: "JavaScript bot checks are solved offline in a sandbox, then the real page is fetched. In the benchmark it read 42 of 64 protected pages.",
    items: [
      { icon: ShieldCheck, label: "Challenges solved", text: "Page scripts run offline" },
      { icon: Lock, label: "Sandboxed", text: "No file, process or network access" },
      { icon: Radar, label: "Fallbacks", text: "Retries as a link preview when refused" },
      { icon: Zap, label: "Fast", text: "About a second, no browser" },
    ],
    chart: {
      title: "Bot-protected pages read",
      tag: "66%",
      note: "Higher is better",
      bars: [
        { name: "Exa", value: 69, label: "Exa" },
        { name: BRAND, value: 66, label: "Tearline" },
        { name: "Scrapling stealth", value: 48, label: "Scrap." },
        { name: "mcp-searxng", value: 38, label: "searx" },
        { name: "wigolo", value: 31, label: "wigolo" },
        { name: "Claude Code built-in", value: 13, label: "Claude" },
        { name: "Playwright MCP", value: 9, label: "Playw." },
      ],
    },
  },
  {
    tab: "Search",
    heading: "One query, several engines",
    paragraph: "A private open-source search engine inside the server asks several search engines at once and merges what they find. No accounts and no API keys.",
    items: [
      { icon: Layers, label: "Merged results", text: "Ranked across engines" },
      { icon: Sparkles, label: "Instant answers", text: "Answers and infoboxes on top" },
      { icon: KeyRound, label: "No API keys", text: "Nothing to sign up for" },
      { icon: ScanSearch, label: "Snippets", text: "Title, link and summary" },
    ],
    chart: {
      title: "Test searches with the right page in the top 5",
      tag: "30/30",
      note: "Higher is better",
      bars: [
        { name: BRAND, value: 100, label: "Tearline" },
        { name: "Exa", value: 97, label: "Exa" },
        { name: "mcp-searxng", value: 97, label: "searx" },
        { name: "open-webSearch", value: 87, label: "openWS" },
        { name: "Claude Code built-in", value: 80, label: "Claude" },
        { name: "wigolo", value: 23, label: "wigolo" },
        { name: "DuckDuckGo MCP", value: 2, label: "DDG" },
      ],
    },
  },
  {
    tab: "Fetch",
    heading: "Clean Markdown, light on memory",
    paragraph: "Pages come back as Markdown with links kept and menus, footers and scripts removed. Long pages arrive in chunks your agent can page through.",
    items: [
      { icon: Fingerprint, label: "Safari fingerprint", text: "Looks like a real visitor" },
      { icon: FileText, label: "Clean Markdown", text: "Clutter stripped, links kept" },
      { icon: ListOrdered, label: "Chunked pages", text: "40,000 characters at a time" },
      { icon: Globe, label: "Public IPs only", text: "Checked on every redirect" },
    ],
    chart: {
      title: "Peak memory, MB",
      tag: "235 MB",
      note: "Lower is better",
      bars: [
        { name: "Fetch MCP", value: 94, label: "Fetch" },
        { name: BRAND, value: 235, label: "Tearline" },
        { name: "Scrapling HTTP", value: 240, label: "Scr.H" },
        { name: "Playwright MCP", value: 773, label: "Playw." },
        { name: "Scrapling stealth", value: 1226, label: "Scr.S" },
        { name: "mcp-searxng", value: 1243, label: "searx" },
        { name: "wigolo", value: 2682, label: "wigolo" },
      ],
    },
  },
  {
    tab: "Connect",
    heading: "Plugs into the agent you use",
    paragraph: "Add it to Claude Code, Codex, Cursor or VS Code with one command, or call the JSON API from your own tools. Its tools cost your agent almost no context.",
    items: [
      { icon: Plug, label: "Remote MCP", text: "One URL, nothing to install" },
      { icon: Boxes, label: "Docker", text: "Runs locally over stdio" },
      { icon: Braces, label: "JSON API", text: "Two plain endpoints" },
      { icon: Terminal, label: "Two tools", text: "search and fetch" },
    ],
    chart: {
      title: "Tool definitions, characters",
      tag: "974",
      note: "Lower is better",
      bars: [
        { name: BRAND, value: 974, label: "Tearline" },
        { name: "Fetch MCP", value: 1161, label: "Fetch" },
        { name: "Claude Code built-in", value: 2024, label: "Claude" },
        { name: "Exa", value: 2430, label: "Exa" },
        { name: "DuckDuckGo MCP", value: 3161, label: "DDG" },
        { name: "mcp-searxng", value: 7602, label: "searx" },
        { name: "Playwright MCP", value: 22260, label: "Playw." },
      ],
    },
  },
];

function Features() {
  const art = useAssets();
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(0);
  const [out, setOut] = useState(false);
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ref, inView] = useInView<HTMLElement>({ threshold: 0.25 });
  const figure = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // Auto-advance every 4.2 s while in view, unless paused or stopped.
  useEffect(() => {
    if (!auto || paused || !inView) return;
    let start = performance.now() - progress * 4200;
    let frame = requestAnimationFrame(function tick(now) {
      const value = (now - start) / 4200;
      if (value >= 1) {
        setProgress(0);
        start = now;
        setActive((current) => (current + 1) % TABS.length);
      } else setProgress(value);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, paused, inView]);

  // Blur out, swap the text, come back.
  useEffect(() => {
    if (active === shown) return;
    setOut(true);
    const timer = setTimeout(() => {
      setShown(active);
      setOut(false);
    }, 330);
    return () => clearTimeout(timer);
  }, [active, shown]);

  const tab = TABS[shown];
  const chart = TABS[active].chart;
  const max = Math.max(...chart.bars.map((bar) => bar.value));
  const mine = chart.bars.find((bar) => bar.name === BRAND)!;

  return (
    <section id="features" ref={ref} className="lp-features" style={{ scrollMarginTop: 20 }}>
      <div className="lp-features__text">
        <div
          className={`lp-tabs lp-reveal ${inView ? "is-in" : ""}`}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          role="tablist"
        >
          <span className="lp-slab" style={{ left: 6, width: "calc((100% - 12px) / 4)", transform: `translateX(${active * 100}%)` }} />
          {TABS.map((item, index) => (
            <button
              key={item.tab}
              role="tab"
              aria-selected={active === index}
              className={`lp-tab ${active === index ? "is-active" : ""}`}
              onClick={() => {
                setAuto(false);
                setProgress(0);
                setActive(index);
              }}
            >
              {item.tab}
              {active === index && auto && (
                <span className="lp-tab__progress">
                  <i style={{ transform: `scaleX(${progress})` }} />
                </span>
              )}
            </button>
          ))}
        </div>
        <div className={`lp-reveal ${inView ? "is-in" : ""}`} style={{ transitionDelay: "70ms" }}>
          <div className={`lp-swap ${out ? "is-out" : ""}`}>
            <h2 className="lp-serif">{tab.heading}</h2>
            <p className="lp-para">{tab.paragraph}</p>
          </div>
        </div>
        <div className="lp-items">
          {tab.items.map((item, index) => (
            <div key={item.label} className={`lp-item lp-reveal ${inView ? "is-in" : ""}`} style={{ transitionDelay: `${140 + index * 70}ms` }}>
              <div className={`lp-swap ${out ? "is-out" : ""}`}>
                <item.icon />
                <b>{item.label}</b>
                <span>{item.text}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div
        ref={figure}
        className={`lp-figure lp-features__figure lp-reveal ${inView ? "is-in" : ""}`}
        style={{ transitionDelay: "120ms" }}
        onPointerMove={(event) => {
          const rect = figure.current!.getBoundingClientRect();
          setTilt({ x: ((event.clientX - rect.left) / rect.width) * 2 - 1, y: ((event.clientY - rect.top) / rect.height) * 2 - 1 });
        }}
        onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      >
        <div className="lp-figure__img" style={{ backgroundImage: art ? `url("${art.pillars}")` : undefined, transform: `translate(${-tilt.x * 10}px, ${-tilt.y * 10}px)` }} />
        <div
          className="lp-chart"
          style={{ transform: `perspective(900px) translate(${tilt.x * 14}px, ${tilt.y * 14}px) rotateY(${tilt.x * 4}deg) rotateX(${-tilt.y * 4}deg)` }}
        >
          <div className="lp-chart__panel">
            <div className="lp-chart__head">
              <b>{chart.title}</b>
            </div>
            <div className="lp-chart__plot">
              {chart.bars.map((bar, index) => (
                <div
                  key={bar.label}
                  title={`${bar.name}: ${bar.value.toLocaleString()}`}
                  className={`lp-bar ${bar.name === BRAND ? "is-mine" : ""}`}
                  style={{ height: inView ? `${Math.max(4, (bar.value / max) * 100)}%` : 0, transitionDelay: `${index * 45}ms` }}
                />
              ))}
              <div className="lp-guide" style={{ bottom: inView ? `${Math.max(4, (mine.value / max) * 100)}%` : 0 }}>
                <em>{chart.tag}</em>
              </div>
            </div>
            <div className="lp-chart__days">
              {chart.bars.map((bar) => (
                <span key={bar.label} style={bar.name === BRAND ? { color: "var(--blue)", fontWeight: 600 } : undefined}>
                  {bar.label}
                </span>
              ))}
            </div>
            <div className="lp-chart__foot">{chart.note}. From the project's benchmark.</div>
          </div>
        </div>
      </div>
    </section>
  );
}

// MARK: Connect

function Connect() {
  return STATIC ? <ConnectSections health={null} /> : <ConnectLive />;
}

function ConnectLive() {
  const { health } = useHealth(60000);
  return <ConnectSections health={health} />;
}

function ConnectSections({ health }: { health: { access_key: boolean; rate_per_minute: number } | null }) {
  const [ref, inView] = useInView<HTMLElement>();
  const origin = window.location.origin;
  const keyed = health?.access_key;
  const all = {
    "This server": [
      { label: "Claude Code", code: `claude mcp add --transport http ${SLUG} ${origin}/mcp${keyed ? ' --header "Authorization: Bearer YOUR_KEY"' : ""}` },
      {
        label: "Cursor, VS Code and other clients",
        code: JSON.stringify({ mcpServers: { [SLUG]: { url: `${origin}/mcp`, ...(keyed ? { headers: { Authorization: "Bearer YOUR_KEY" } } : {}) } } }, null, 2),
      },
    ],
    "Your own machine": [
      { label: "Pull the image first", code: `docker pull ${IMAGE}` },
      ...CLIENTS.map((client) => ({ label: `${client.name}: ${client.where.toLowerCase()}`, code: client.command })),
    ],
    "Host this app": [
      { label: "Run the web app", code: `docker run -p 8080:8080 ${IMAGE} --web\n# then open http://localhost:8080` },
      {
        label: "Optional settings",
        code: "TEARLINE_ACCESS_KEY=...   # require a key for /api and /mcp\nTEARLINE_RATE=30          # searches and reads per minute per visitor\nTEARLINE_PROXY_HOPS=1     # when behind one reverse proxy",
      },
    ],
  };
  const { ["This server"]: _here, ...own } = all;
  void _here;
  const tabs: Partial<typeof all> = STATIC ? own : all;
  const [tab, setTab] = useState<keyof typeof all>(STATIC ? "Your own machine" : "This server");
  return (
    <section id="connect" ref={ref} className="lp-section">
      <div className={`lp-section__head lp-reveal ${inView ? "is-in" : ""}`}>
        <div>
          <div className="lp-kicker">Connect an agent</div>
          <h2 className="lp-serif">Give your agent a sharper web</h2>
        </div>
        <p>
          {STATIC
            ? "Run it next to Claude, Codex or Cursor with Docker, or host the whole app with its playground and API on your own server."
            : "Point Claude, Cursor or Codex at this server, run your own copy with Docker, or host this whole app."}
          {health && ` Each visitor can make ${health.rate_per_minute} searches and reads a minute here.`}
        </p>
      </div>
      <div className={`lp-reveal ${inView ? "is-in" : ""}`} style={{ transitionDelay: "80ms" }}>
        <div className="lp-switch" role="tablist">
          {(Object.keys(tabs) as (keyof typeof tabs)[]).map((name) => (
            <button key={name} role="tab" aria-selected={tab === name} className={tab === name ? "is-active" : ""} onClick={() => setTab(name)}>
              {name}
            </button>
          ))}
        </div>
        {(tabs[tab] ?? []).map((block) => (
          <Code key={block.label} label={block.label} code={block.code} />
        ))}
      </div>
    </section>
  );
}

// MARK: API

function Api() {
  const [ref, inView] = useInView<HTMLElement>();
  const origin = STATIC ? "http://localhost:8080" : window.location.origin;
  return (
    <section id="api" ref={ref} className="lp-section">
      <div className={`lp-section__head lp-reveal ${inView ? "is-in" : ""}`}>
        <div>
          <div className="lp-kicker">API</div>
          <h2 className="lp-serif">Two endpoints, plain JSON</h2>
        </div>
        <p>
          {STATIC
            ? "Host the web app and you get the same engine as plain JSON, for your own scripts and tools."
            : "The same engine behind this page and the MCP endpoint, for your own scripts and tools."}
        </p>
      </div>
      <div className="lp-grid2">
        <div className={`lp-reveal ${inView ? "is-in" : ""}`} style={{ transitionDelay: "60ms" }}>
          <div className="lp-method">
            <i>POST</i> /api/search
          </div>
          <Code label="Request" code={`curl -s ${origin}/api/search \\\n  -H 'content-type: application/json' \\\n  -d '{"query": "rust async runtime", "limit": 5}'`} />
          <Code
            label="Response"
            code={`{\n  "query": "rust async runtime",\n  "answers": [],\n  "infoboxes": [],\n  "results": [\n    {"title": "…", "url": "https://…", "snippet": "…", "engines": ["…"]}\n  ],\n  "unresponsive": [],\n  "ms": 912\n}`}
          />
        </div>
        <div className={`lp-reveal ${inView ? "is-in" : ""}`} style={{ transitionDelay: "140ms" }}>
          <div className="lp-method">
            <i>POST</i> /api/fetch
          </div>
          <Code label="Request" code={`curl -s ${origin}/api/fetch \\\n  -H 'content-type: application/json' \\\n  -d '{"url": "https://example.com", "offset": 0}'`} />
          <Code
            label="Response"
            code={`{\n  "url": "https://example.com/",\n  "title": "Example Domain",\n  "text": "# Example Domain\\n\\nThis domain is …",\n  "offset": 0,\n  "end": 211,\n  "length": 211,\n  "ms": 640\n}`}
          />
        </div>
      </div>
      <p className="lp-note">
        Pages longer than 40,000 characters come in chunks: send <code>end</code> as the next <code>offset</code>. Errors come back as{" "}
        <code>{'{"error": "…"}'}</code> with an HTTP status, and <code>GET /api/health</code> reports whether the server is up.
      </p>
    </section>
  );
}

// MARK: FAQ

const FAQS = [
  ["Is it really free, with no API keys?", "Yes. Search goes through open-source engines that query public search engines, and pages are fetched directly. There's no account and no paid service behind it."],
  ["Which pages can't it read?", "Pages that need a sign-in, a visual CAPTCHA, or that refuse every automated visitor. In the benchmark it read about two of every three bot-protected pages, and ordinary pages almost always work."],
  ["Can it reach my private network?", "No. Every address, including each redirect, is resolved and checked first, and only public IP addresses are allowed. Bot-check scripts run with no file, process or network access."],
  STATIC
    ? ["Is there a limit?", "Your own copy over Docker has none. When you host the web app for others, you set how many searches and reads each visitor gets a minute, and you can require an access key."]
    : ["Is there a limit?", "This public server limits each visitor to a set number of searches and reads a minute so it stays fast for everyone. Run your own copy with Docker for no limit."],
  ["What does it keep about me?", "The server holds the last few pages in memory so long pages can be read in chunks, and nothing else. The playground keeps your recent searches in your own browser, and you can clear them anytime."],
];

function Faq() {
  const [ref, inView] = useInView<HTMLElement>();
  return (
    <section ref={ref} className="lp-section lp-faqwrap">
      <div className={`lp-faqwrap__side lp-reveal ${inView ? "is-in" : ""}`}>
        <div className="lp-kicker">Questions</div>
        <h2 className="lp-serif">Good to know</h2>
        <p>Short answers about cost, limits and what {BRAND} keeps. Open a question to read more.</p>
        <a className="lp-btn" href="#connect">
          Get started
        </a>
      </div>
      <div className={`lp-faq lp-reveal ${inView ? "is-in" : ""}`} style={{ transitionDelay: "80ms" }}>
        {FAQS.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// MARK: Night band and footer

function NightBand() {
  const art = useAssets();
  const [ref, inView] = useInView<HTMLElement>({ threshold: 0.3 });
  const [fallback, setFallback] = useState(false);
  const onReady = useCallback((ok: boolean) => setFallback(!ok), []);
  return (
    <section ref={ref} className="lp-band" style={art ? { backgroundImage: `url("${art.night}")` } : undefined}>
      {art && !fallback && <TearCanvas mode="night" paper={art.sky} under={art.night} tearLife={3600} onReady={onReady} />}
      <div className="lp-band__content">
        <h2 className="lp-serif">
          <Lines lines={["Tear through", "the bot wall"]} inView={inView} />
        </h2>
        <div className="lp-band__bottom">
          <p>Search, read and hand your agent the pages it couldn't get to before.</p>
          {STATIC ? (
            <a href="#connect" className="lp-btn lp-btn--band">
              Get started
            </a>
          ) : (
            <Link to="/app" className="lp-btn lp-btn--band">
              Open the app
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return STATIC ? <FooterRow /> : <FooterLive />;
}

function FooterLive() {
  const { health, down } = useHealth(30000);
  const status = down ? "Offline" : health ? (health.engine === "running" ? "Online" : "Starting") : "Checking";
  return (
    <FooterRow status={status} />
  );
}

function FooterRow({ status }: { status?: string }) {
  return (
    <footer className="lp-footer">
      <span>© 2026 {BRAND}</span>
      {status && (
        <nav>
          <a href="/api/health" title="Server status">
            Status: {status}
          </a>
        </nav>
      )}
    </footer>
  );
}
