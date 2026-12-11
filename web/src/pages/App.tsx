import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import clsx from "clsx";
import {
  ArrowUpRight,
  BookOpen,
  CircleAlert,
  Download,
  FileText,
  Globe,
  History,
  KeyRound,
  LoaderCircle,
  Search as SearchIcon,
  Trash2,
  X,
} from "lucide-react";
import { ApiError, accessKey, api, hostOf, type PageChunk, type SearchResponse } from "../lib/api";
import { CopyButton } from "../components/CopyButton";
import { Logo } from "../components/Logo";
import { StatusDot } from "../components/Nav";

type Mode = "search" | "read";
type HistoryItem = { mode: Mode; value: string; at: number };
type Page = { url: string; title: string; text: string; end: number; length: number; ms: number };

const HISTORY = "sharp-search:history";
const LIMITS = [5, 10, 20];

function looksLikeUrl(value: string) {
  const text = value.trim();
  return /^https?:\/\//i.test(text) || (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) && !text.includes(" "));
}

function loadHistory(): HistoryItem[] {
  try {
    const items = JSON.parse(localStorage.getItem(HISTORY) ?? "[]");
    return Array.isArray(items) ? items.filter((item) => item && typeof item.value === "string") : [];
  } catch {
    return [];
  }
}

export default function AppPage() {
  const [params, setParams] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get("url") && !params.get("q") ? "read" : "search");
  const [input, setInput] = useState(params.get("q") ?? params.get("url") ?? "");
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState<SearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<ApiError | null>(null);
  const [page, setPage] = useState<Page | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const [readError, setReadError] = useState<ApiError | null>(null);
  const [moreLoading, setMoreLoading] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>(loadHistory);
  const [askKey, setAskKey] = useState(false);
  const searchAbort = useRef<AbortController | null>(null);
  const readAbort = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const remember = useCallback((item: Omit<HistoryItem, "at">) => {
    setHistory((items) => {
      const next = [{ ...item, at: Date.now() }, ...items.filter((old) => old.value !== item.value)].slice(0, 12);
      localStorage.setItem(HISTORY, JSON.stringify(next));
      return next;
    });
  }, []);

  const handleError = useCallback((error: unknown, set: (error: ApiError | null) => void) => {
    if ((error as Error).name === "AbortError") return;
    const apiError = error instanceof ApiError ? error : new ApiError(String(error), 0);
    if (apiError.status === 401) setAskKey(true);
    set(apiError);
  }, []);

  const runSearch = useCallback(
    async (query: string, count = limit) => {
      searchAbort.current?.abort();
      const controller = new AbortController();
      searchAbort.current = controller;
      setSearching(true);
      setSearchError(null);
      try {
        const answer = await api.search(query, count, controller.signal);
        setSearch(answer);
        remember({ mode: "search", value: query });
      } catch (error) {
        handleError(error, setSearchError);
      } finally {
        if (searchAbort.current === controller) setSearching(false);
      }
    },
    [limit, remember, handleError],
  );

  const read = useCallback(
    async (url: string) => {
      readAbort.current?.abort();
      const controller = new AbortController();
      readAbort.current = controller;
      setReading(url);
      setReadError(null);
      setPage(null);
      try {
        const chunk: PageChunk = await api.fetch(url, 0, controller.signal);
        setPage({ url: chunk.url, title: chunk.title, text: chunk.text, end: chunk.end, length: chunk.length, ms: chunk.ms });
        remember({ mode: "read", value: url });
      } catch (error) {
        handleError(error, setReadError);
      } finally {
        if (readAbort.current === controller) setReading(null);
      }
    },
    [remember, handleError],
  );

  const readMore = useCallback(async () => {
    if (!page || page.end >= page.length) return;
    setMoreLoading(true);
    try {
      // The server keeps recent pages, so later chunks come from the same copy.
      const chunk = await api.fetch(page.url, page.end);
      setPage({ ...page, text: page.text + chunk.text, end: chunk.end, length: chunk.length });
    } catch (error) {
      handleError(error, setReadError);
    } finally {
      setMoreLoading(false);
    }
  }, [page, handleError]);

  // Run what the address asks for, on load and on back/forward.
  useEffect(() => {
    const q = params.get("q");
    const url = params.get("url");
    if (q && q !== search?.query) {
      setMode("search");
      setInput(q);
      runSearch(q);
    }
    if (url && url !== page?.url && url !== reading) {
      if (!q) {
        setMode("read");
        setInput(url);
      }
      read(url);
    }
    if (!url) {
      setPage(null);
      setReadError(null);
      readAbort.current?.abort();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "/" && document.activeElement?.tagName !== "INPUT") {
        event.preventDefault();
        inputRef.current?.focus();
      }
      if (event.key === "Escape" && params.get("url")) closeReader();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function submit(event?: React.FormEvent) {
    event?.preventDefault();
    const value = input.trim();
    if (!value) return;
    const asRead = mode === "read" || looksLikeUrl(value);
    if (asRead) {
      const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;
      setMode("read");
      setParams({ url });
    } else {
      const next: Record<string, string> = { q: value };
      if (value === search?.query) runSearch(value);
      setParams(next);
    }
  }

  function openResult(url: string) {
    const next: Record<string, string> = { url };
    if (search?.query) next.q = search.query;
    setParams(next);
  }

  function closeReader() {
    const next: Record<string, string> = {};
    if (params.get("q")) next.q = params.get("q")!;
    setParams(next);
  }

  const readerOpen = Boolean(params.get("url"));
  const showReaderOnly = readerOpen && !params.get("q");

  return (
    <div className="flex min-h-dvh flex-col bg-ink-900">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-ink-900/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:gap-5">
          <Link to="/" aria-label="sharp-search home" className="shrink-0">
            <span className="hidden sm:block">
              <Logo />
            </span>
            <span className="sm:hidden">
              <Logo />
            </span>
          </Link>
          <form onSubmit={submit} className="flex flex-1 items-center gap-2" role="search">
            <div className="flex rounded-none border border-ink-600 bg-ink-850 p-0.5 text-xs">
              {(["search", "read"] as Mode[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMode(value)}
                  className={clsx(
                    "flex items-center gap-1 rounded-none px-2.5 py-1.5 font-medium transition",
                    mode === value ? "bg-ink-100 text-ink-900" : "text-ink-400 hover:text-ink-200",
                  )}
                  aria-pressed={mode === value}
                >
                  {value === "search" ? <SearchIcon className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{value === "search" ? "Search" : "Read a page"}</span>
                </button>
              ))}
            </div>
            <div className="relative flex-1">
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  if (looksLikeUrl(event.target.value)) setMode("read");
                }}
                placeholder={mode === "search" ? "Search the web, or paste a link to read it" : "https://example.com/article"}
                className="w-full rounded-none border border-ink-600 bg-ink-850 py-2.5 pl-3.5 pr-20 text-[15px] text-ink-100 placeholder:text-ink-500 focus:border-shard-500/60 focus:outline-none focus:ring-4 focus:ring-shard-500/15"
                aria-label={mode === "search" ? "Search query" : "Page address"}
                maxLength={2000}
                autoFocus={!params.get("q") && !params.get("url")}
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-none bg-shard-500 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-shard-400 disabled:opacity-50"
                disabled={!input.trim()}
              >
                {mode === "search" ? "Search" : "Read"}
              </button>
            </div>
          </form>
          <div className="hidden items-center gap-3 lg:flex">
            <StatusDot />
            <button
              onClick={() => setAskKey(true)}
              className="rounded-none p-1.5 text-ink-400 transition hover:bg-ink-800 hover:text-ink-100"
              title="Access key"
              aria-label="Access key"
            >
              <KeyRound className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6">
        {!showReaderOnly && (
          <section className={clsx("min-w-0 flex-1", readerOpen && "hidden lg:block lg:max-w-[46%]")}>
            {searching && <ResultsSkeleton />}
            {!searching && searchError && <ErrorCard error={searchError} onRetry={() => search?.query && runSearch(search.query)} />}
            {!searching && !searchError && search && (
              <Results
                search={search}
                limit={limit}
                onLimit={(count) => {
                  setLimit(count);
                  runSearch(search.query, count);
                }}
                active={params.get("url")}
                onOpen={openResult}
              />
            )}
            {!searching && !searchError && !search && (
              <Welcome
                history={history}
                onPick={(item) => {
                  setMode(item.mode);
                  setInput(item.value);
                  setParams(item.mode === "search" ? { q: item.value } : { url: item.value });
                }}
                onClear={() => {
                  setHistory([]);
                  localStorage.removeItem(HISTORY);
                }}
              />
            )}
          </section>
        )}

        <AnimatePresence>
          {readerOpen && (
            <motion.section
              key="reader"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.2 }}
              className={clsx("min-w-0 flex-1", !showReaderOnly && "lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6.5rem)]")}
            >
              <Reader
                url={params.get("url")!}
                page={page}
                loading={Boolean(reading)}
                error={readError}
                moreLoading={moreLoading}
                onMore={readMore}
                onRetry={() => read(params.get("url")!)}
                onClose={closeReader}
                standalone={showReaderOnly}
              />
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {askKey && <KeyDialog onClose={() => setAskKey(false)} />}
    </div>
  );
}

function Results({
  search,
  limit,
  onLimit,
  active,
  onOpen,
}: {
  search: SearchResponse;
  limit: number;
  onLimit: (count: number) => void;
  active: string | null;
  onOpen: (url: string) => void;
}) {
  const nothing = !search.results.length && !search.answers.length && !search.infoboxes.length;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-ink-400">
        <span>
          {search.results.length} result{search.results.length === 1 ? "" : "s"} in {(search.ms / 1000).toFixed(2)} s
        </span>
        <label className="flex items-center gap-2">
          Show
          <select
            value={limit}
            onChange={(event) => onLimit(Number(event.target.value))}
            className="rounded-none border border-ink-600 bg-ink-850 px-1.5 py-1 text-ink-200"
          >
            {LIMITS.map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </label>
      </div>

      {[...search.answers.map((text) => ({ title: "Answer", content: text })), ...search.infoboxes].map((box, index) => (
        <div key={index} className="rounded-none border border-shard-500/25 bg-shard-500/5 p-4">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-shard-300">{box.title || "Answer"}</div>
          <p className="text-sm leading-relaxed text-ink-100">{box.content}</p>
        </div>
      ))}

      {nothing && (
        <div className="rounded-none border border-ink-700 bg-ink-850 p-6 text-sm text-ink-300">
          <p className="font-medium text-ink-100">No results for “{search.query}”.</p>
          <p className="mt-1">Try other words.</p>
          {search.unresponsive.length > 0 && (
            <p className="mt-3 text-xs text-ink-400">Search engines that didn't answer: {search.unresponsive.join("; ")}</p>
          )}
        </div>
      )}

      <ol className="space-y-2.5">
        {search.results.map((result, index) => (
          <motion.li
            key={result.url}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(index * 0.03, 0.3) }}
            className={clsx(
              "group rounded-none border p-4 transition",
              active === result.url ? "border-shard-500/50 bg-ink-800" : "border-ink-700/70 bg-ink-850 hover:border-ink-600",
            )}
          >
            <div className="mb-1 flex items-center gap-2 text-xs text-ink-400">
              <Globe className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{hostOf(result.url)}</span>
              {result.engines.slice(0, 3).map((engine) => (
                <span key={engine} className="hidden rounded bg-ink-700 px-1.5 py-px text-[10px] text-ink-300 sm:inline">
                  {engine}
                </span>
              ))}
            </div>
            <button onClick={() => onOpen(result.url)} className="text-left">
              <h3 className="text-[17px] font-medium leading-snug text-ink-100 group-hover:text-shard-300">
                {result.title || result.url}
              </h3>
            </button>
            {result.snippet && <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-ink-300">{result.snippet}</p>}
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => onOpen(result.url)}
                className="inline-flex items-center gap-1.5 bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-900 transition hover:bg-shard-500"
              >
                <BookOpen className="h-3.5 w-3.5" /> Read as Markdown
              </button>
              <a
                href={result.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1 rounded-none px-2 py-1 text-xs text-ink-400 transition hover:text-ink-100"
              >
                Open site <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

function Reader({
  url,
  page,
  loading,
  error,
  moreLoading,
  onMore,
  onRetry,
  onClose,
  standalone,
}: {
  url: string;
  page: Page | null;
  loading: boolean;
  error: ApiError | null;
  moreLoading: boolean;
  onMore: () => void;
  onRetry: () => void;
  onClose: () => void;
  standalone: boolean;
}) {
  const [raw, setRaw] = useState(false);
  const markdown = useMemo(() => (page ? (page.title ? `# ${page.title}\n\n` : "") + page.text : ""), [page]);
  const download = () => {
    const blob = new Blob([`${markdown}\n\nSource: ${page?.url}\n`], { type: "text/markdown" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${hostOf(page?.url ?? "page").replace(/[^\w.-]/g, "_")}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  return (
    <div className={clsx("flex h-full flex-col overflow-hidden rounded-none border border-ink-700 bg-ink-850", standalone && "mx-auto max-w-4xl")}>
      <div className="flex items-start gap-3 border-b border-ink-700 px-4 py-3">
        <Globe className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-ink-100">{page?.title || hostOf(url)}</div>
          <a href={page?.url ?? url} target="_blank" rel="noopener noreferrer nofollow" className="block truncate text-xs text-ink-400 hover:text-shard-300">
            {page?.url ?? url}
          </a>
        </div>
        <button onClick={onClose} className="rounded-none p-1 text-ink-400 hover:bg-ink-700 hover:text-ink-100" aria-label="Close the reader">
          <X className="h-4 w-4" />
        </button>
      </div>

      {page && (
        <div className="flex flex-wrap items-center gap-2 border-b border-ink-700 px-4 py-2 text-xs text-ink-400">
          <span>
            {page.length.toLocaleString()} characters · {(page.ms / 1000).toFixed(2)} s
          </span>
          <div className="ml-auto flex items-center gap-2">
            <div className="flex rounded-none border border-ink-600 p-0.5">
              {["Rendered", "Markdown"].map((label, index) => (
                <button
                  key={label}
                  onClick={() => setRaw(index === 1)}
                  className={clsx("rounded px-2 py-0.5", raw === (index === 1) ? "bg-ink-100 text-ink-900" : "hover:text-ink-200")}
                >
                  {label}
                </button>
              ))}
            </div>
            <CopyButton text={markdown} label="Copy" />
            <button
              onClick={download}
              className="inline-flex items-center gap-1.5 rounded-none border border-ink-600 bg-ink-800 px-2 py-1 text-xs text-ink-200 transition hover:border-ink-500 hover:text-ink-100"
            >
              <Download className="h-3.5 w-3.5" /> .md
            </button>
          </div>
        </div>
      )}

      <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-5">
        {loading && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-ink-300">
              <LoaderCircle className="h-4 w-4 animate-spin text-shard-400" /> Reading {hostOf(url)}… pages behind a bot check take a few seconds more.
            </div>
            {[90, 75, 85, 60, 80, 70].map((width, index) => (
              <div key={index} className="skeleton h-3.5" style={{ width: `${width}%` }} />
            ))}
          </div>
        )}
        {!loading && error && <ErrorCard error={error} onRetry={onRetry} />}
        {!loading && page && !page.text && <p className="text-sm text-ink-400">This page has no readable text.</p>}
        {!loading && page && page.text && (
          <>
            {raw ? (
              <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-ink-200">{markdown}</pre>
            ) : (
              <article className="prose prose-sm max-w-none prose-headings:font-display prose-a:text-shard-300 prose-a:no-underline hover:prose-a:underline prose-pre:bg-ink-950 prose-pre:text-ink-100 prose-code:text-shard-300">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    a: ({ href, children }) => (
                      <a href={href} target="_blank" rel="noopener noreferrer nofollow">
                        {children}
                      </a>
                    ),
                    img: () => null,
                  }}
                >
                  {markdown}
                </ReactMarkdown>
              </article>
            )}
            {page.end < page.length && (
              <button
                onClick={onMore}
                disabled={moreLoading}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-none border border-ink-600 py-2.5 text-sm text-ink-200 transition hover:border-shard-500/50 hover:text-ink-100 disabled:opacity-60"
              >
                {moreLoading && <LoaderCircle className="h-4 w-4 animate-spin" />}
                Load more ({Math.round((page.end / page.length) * 100)}% shown)
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="space-y-2.5" aria-busy="true" aria-label="Searching">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="space-y-2.5 rounded-none border border-ink-700/70 bg-ink-850 p-4">
          <div className="skeleton h-3 w-32" />
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-3 w-full" />
          <div className="skeleton h-3 w-5/6" />
        </div>
      ))}
    </div>
  );
}

function ErrorCard({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-none border border-shard-500/30 bg-shard-500/5 p-4 text-sm">
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-shard-400" />
      <div className="flex-1">
        <p className="text-ink-100">{error.message}</p>
        {error.status === 422 && <p className="mt-1 text-xs text-ink-400">Some sites refuse every automated reader. Opening the site directly still works.</p>}
      </div>
      {onRetry && error.status !== 401 && (
        <button onClick={onRetry} className="rounded-none border border-ink-600 px-2.5 py-1 text-xs text-ink-200 hover:text-ink-100">
          Try again
        </button>
      )}
    </div>
  );
}

const EXAMPLES: { mode: Mode; value: string; label: string }[] = [
  { mode: "search", value: "model context protocol specification", label: "Search: model context protocol specification" },
  { mode: "search", value: "best open source search engines", label: "Search: best open source search engines" },
  { mode: "read", value: "https://www.reddit.com/r/programming/", label: "Read: reddit.com/r/programming (bot check)" },
  { mode: "read", value: "https://news.ycombinator.com/", label: "Read: news.ycombinator.com" },
];

function Welcome({ history, onPick, onClear }: { history: HistoryItem[]; onPick: (item: HistoryItem) => void; onClear: () => void }) {
  return (
    <div className="mx-auto max-w-2xl py-10">
      <h1 className="font-display text-4xl font-normal tracking-[-0.04em] leading-[1.02] text-ink-100">Search the web, then read any result as clean Markdown.</h1>
      <p className="mt-3 text-ink-300">
        Type a question to search, or paste a link to read the page. Press <kbd className="rounded border border-ink-600 bg-ink-800 px-1.5 text-xs">/</kbd> to jump to the box.
      </p>
      <div className="mt-8 grid gap-2 sm:grid-cols-2">
        {EXAMPLES.map((example) => (
          <button
            key={example.value}
            onClick={() => onPick({ ...example, at: 0 })}
            className="flex items-center gap-2 rounded-none border border-ink-700 bg-ink-850 px-3.5 py-3 text-left text-sm text-ink-200 transition hover:border-shard-500/40 hover:text-ink-100"
          >
            {example.mode === "search" ? <SearchIcon className="h-4 w-4 shrink-0 text-shard-400" /> : <FileText className="h-4 w-4 shrink-0 text-shard-400" />}
            {example.label}
          </button>
        ))}
      </div>
      {history.length > 0 && (
        <div className="mt-10">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-ink-400">
            <span className="flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" /> Recent on this device
            </span>
            <button onClick={onClear} className="flex items-center gap-1 normal-case tracking-normal hover:text-ink-100">
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          </div>
          <ul className="divide-y divide-ink-700/60 rounded-none border border-ink-700 bg-ink-850">
            {history.map((item) => (
              <li key={item.value}>
                <button onClick={() => onPick(item)} className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-ink-200 hover:text-ink-100">
                  {item.mode === "search" ? <SearchIcon className="h-3.5 w-3.5 text-ink-400" /> : <FileText className="h-3.5 w-3.5 text-ink-400" />}
                  <span className="truncate">{item.value}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function KeyDialog({ onClose }: { onClose: () => void }) {
  const [value, setValue] = useState(accessKey.get());
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <form
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          accessKey.set(value.trim());
          onClose();
        }}
        className="w-full max-w-md rounded-none border border-ink-600 bg-ink-850 p-6 shadow-2xl"
      >
        <div className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
          <KeyRound className="h-5 w-5 text-shard-400" /> Access key
        </div>
        <p className="mt-2 text-sm text-ink-300">
          If the owner of this server set an access key, enter it here. It's kept in this browser only and sent with each request.
        </p>
        <input
          type="password"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="mt-4 w-full rounded-none border border-ink-600 bg-ink-900 px-3 py-2 text-ink-100 focus:border-shard-500/60 focus:outline-none"
          placeholder="Access key"
          autoFocus
        />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-none px-3 py-2 text-sm text-ink-300 hover:text-ink-100">
            Cancel
          </button>
          <button type="submit" className="rounded-none bg-shard-500 px-3.5 py-2 text-sm font-semibold text-white hover:bg-shard-400">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
