export type SearchResult = { title: string; url: string; snippet: string; engines: string[] };
export type SearchResponse = {
  query: string;
  answers: string[];
  infoboxes: { title: string; content: string }[];
  results: SearchResult[];
  unresponsive: string[];
  ms: number;
};
export type PageChunk = { url: string; title: string; text: string; offset: number; end: number; length: number; ms: number };
export type Health = {
  ok: boolean;
  version: string;
  uptime: number;
  engine: "running" | "starting";
  access_key: boolean;
  rate_per_minute: number;
  served: { search: number; fetch: number };
};

const KEY = "sharp-search:access-key";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export const accessKey = {
  get: () => localStorage.getItem(KEY) ?? "",
  set: (value: string) => (value ? localStorage.setItem(KEY, value) : localStorage.removeItem(KEY)),
};

async function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const key = accessKey.get();
  if (key) headers.authorization = `Bearer ${key}`;
  let response: Response;
  try {
    response = await fetch(path, { method: "POST", headers, body: JSON.stringify(body), signal });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(data?.error ?? `The server answered ${response.status}`, response.status);
  return data as T;
}

export const api = {
  search: (query: string, limit = 10, signal?: AbortSignal) => post<SearchResponse>("/api/search", { query, limit }, signal),
  fetch: (url: string, offset = 0, signal?: AbortSignal) => post<PageChunk>("/api/fetch", { url, offset }, signal),
  health: async (): Promise<Health> => {
    const response = await fetch("/api/health");
    if (!response.ok) throw new ApiError("Health check failed", response.status);
    return response.json();
  },
};

export function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
