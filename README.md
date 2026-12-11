<p align="center"><img src="docs/banner.svg" alt="sharp-search. Passes bot checks. No browser."></p>

<p align="center"><a href="#install">Install</a> / <a href="#comparison">Comparison</a> / <a href="#how-it-works">How it works</a></p>

A minimal, fast and light MCP server that:

- Searches the web and fetches pages
- Passes bot checks
- Needs no browser and no API keys

## Comparison

<picture>
  <source media="(max-width: 767px)" srcset="docs/bench-stacked.svg">
  <img src="docs/bench.svg" width="100%" alt="Bot-protected pages fetched, out of 64: Exa 69%, sharp-search 66%, Scrapling stealth 48%, mcp-searxng 38%, Scrapling HTTP 33%, wigolo 31%, DuckDuckGo MCP 23%, Fetch MCP 16%, open-webSearch 13%, Claude Code 13%, Playwright MCP 9%. Peak memory: Fetch MCP 94 MB, DuckDuckGo MCP 94 MB, open-webSearch 176 MB, sharp-search 235 MB, Scrapling HTTP 240 MB, Playwright MCP 773 MB, Scrapling stealth 1,226 MB, mcp-searxng 1,243 MB, wigolo 2,682 MB. Tool definition size in characters: sharp-search 974, Fetch MCP 1,161, Claude Code 2,024, Exa 2,430, open-webSearch 2,792, DuckDuckGo MCP 3,161, mcp-searxng 7,602, Playwright MCP 22,260, wigolo 36,043, Scrapling 49,861.">
</picture>

<details>
<summary>All results</summary>

| Server | Pages fetched | Search hits | Median fetch | Median search | Peak memory | Image | Tool definitions |
|---|--:|--:|--:|--:|--:|--:|--:|
| Exa <sub>hosted</sub> | 44/64 (69%) | 29/30 | 0.52 s | 0.70 s | – | – | 2,430 (2 tools) |
| **sharp-search** | **42/64 (66%)** | **30/30** | **0.95 s** | **0.92 s** | **235 MB** | **376 MB** | **974 (2 tools)** |
| Scrapling stealth <sub>headless browser</sub> | 31/64 (48%) | – | 6.68 s | – | 1,226 MB | 1,583 MB | 49,861 (17 tools) |
| mcp-searxng <sub>with FlareSolverr, headless browser</sub> | 24/64 (38%) | 29/30 | 2.42 s | 0.42 s | 1,243 MB | 1,218 MB | 7,602 (4 tools) |
| Scrapling HTTP | 21/64 (33%) | – | 0.34 s | – | 240 MB | 1,583 MB | 49,861 (17 tools) |
| wigolo <sub>headless browser</sub> | 20/64 (31%) | 7/30 | 3.67 s | 2.82 s | 2,682 MB | 2,242 MB | 36,043 (10 tools) |
| DuckDuckGo MCP | 15/64 (23%) | 0/30 | 0.22 s | 1.10 s | 94 MB | 193 MB | 3,161 (2 tools) |
| Fetch MCP | 10/64 (16%) | – | 0.48 s | – | 94 MB | 295 MB | 1,161 (1 tool) |
| open-webSearch | 8/64 (13%) | 26/30 | 0.45 s | 1.95 s | 176 MB | 598 MB | 2,792 (6 tools) |
| Claude Code <sub>built-in WebSearch and WebFetch</sub> | 8/64 (13%) | 24/30 | 2.18 s | 5.49 s | – | – | 2,024 (2 tools) |
| Playwright MCP <sub>headless browser</sub> | 6/64 (9%) | – | 0.82 s | – | 773 MB | 1,135 MB | 22,260 (25 tools) |

Search hits: queries, out of 30, with the expected page in the top 5 results.

</details>

## Install

Pull the image first (so the client doesn't time out on the first start while it downloads):

```sh
docker pull ghcr.io/belluxx/sharp-search-mcp
```

Claude Code:

```sh
claude mcp add -s user sharp-search -- docker run -i --rm --pull=always ghcr.io/belluxx/sharp-search-mcp
```

Codex:

```sh
codex mcp add sharp-search -- docker run -i --rm --pull=always ghcr.io/belluxx/sharp-search-mcp
```

Pi:

```sh
pi mcp add sharp-search --exposure direct -- docker run -i --rm --pull=always ghcr.io/belluxx/sharp-search-mcp
```

For Cursor and VS Code, in one click: [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/install-mcp?name=sharp-search&config=eyJjb21tYW5kIjoiZG9ja2VyIiwiYXJncyI6WyJydW4iLCItaSIsIi0tcm0iLCItLXB1bGw9YWx3YXlzIiwiZ2hjci5pby9iZWxsdXh4L3NoYXJwLXNlYXJjaC1tY3AiXX0=) [![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_Server-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=sharp-search&config=%7B%22command%22%3A%22docker%22%2C%22args%22%3A%5B%22run%22%2C%22-i%22%2C%22--rm%22%2C%22--pull%3Dalways%22%2C%22ghcr.io%2Fbelluxx%2Fsharp-search-mcp%22%5D%7D)

## Web app

The same image can also serve a website on one port: a landing page, a playground to search and read pages as Markdown, a JSON API, and the MCP server over HTTP at `/mcp`.

```sh
make web            # builds the "web" target and serves it on http://localhost:8080
```

Or with plain Docker:

```sh
docker build --target web -t sharp-search-web .
docker run --rm -p 8080:8080 sharp-search-web
```

An image built from the default target runs it too, with `--web` or `SHARP_SEARCH_SERVE=web`, for hosts that only let you set environment variables.

Routes:

- `GET /` and `GET /app`: the landing page and the playground.
- `GET /api/health`: whether the search engine is up, and the server's limits.
- `POST /api/search` with `{"query": "...", "limit": 10}`: answers, infoboxes and results as JSON.
- `POST /api/fetch` with `{"url": "...", "offset": 0}`: a page as Markdown, 40,000 characters at a time.
- `POST /mcp`: the MCP server, for `claude mcp add --transport http sharp-search https://your-host/mcp`.

Settings, from the environment:

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `8080` | Port to listen on. |
| `SHARP_SEARCH_SERVE` | none | `web` turns on the web app without the `--web` flag. |
| `SHARP_SEARCH_RATE` | `30` | Searches and fetches each client may make per minute. |
| `SHARP_SEARCH_ACCESS_KEY` | none | If set, `/api` and `/mcp` need `Authorization: Bearer <key>`. The playground asks for it. |
| `SHARP_SEARCH_PROXY_HOPS` | `0` | Reverse proxies in front of the app, so the rate limit sees the client's own IP. Set `1` on Fly.io, Render and Cloud Run. |

Browsers can only call the API from the site itself; other origins get a 403. Requests without an `Origin` header (agents, curl) are allowed.

To deploy, `fly.toml` (Fly.io) and `render.yaml` (Render) are ready to use, and any host that runs a Dockerfile works with `--target web`. The server needs about 1 GB of memory, since it runs SearXNG and solves bot checks in a sandbox. No API keys are needed.

The landing page paints its own pictures. To use your own, add any of these to `web/public/art/` and rebuild:

- `sky.webp`: the sky paper that tears, in the hero and the night band.
- `hero-under.webp`: what shows through the tear in the hero (a browser window by default).
- `pillars.webp`: the feature image behind the benchmark chart (a colonnade by default).
- `night.webp`: what shows through the tear in the night band.

To work on the frontend (`web/`, Vite + React + Tailwind), run the server with `make web`, then `make web-dev` for hot reload on http://localhost:5173.

## How it works

![The agent calls server.py over MCP. search goes through SearXNG to search engines; fetch goes through fetch.py to websites, with bot checks solved in a Deno sandbox.](docs/how-it-works.svg)

- **search** asks a SearXNG instance inside the container, which queries several search engines at once and merges their results
- **fetch** requests the page with Safari's TLS fingerprint and returns it as Markdown
- **Bot checks**: challenge scripts run offline in happy-dom, sandboxed

## Blocked pages

A fetch sends requests as Safari. If a site blocks it, it is fetched again as the link previews
of Slack and iMessage. To skip those retries, add `--no-fallbacks`:

```sh
docker run -i --rm --pull=always ghcr.io/belluxx/sharp-search-mcp --no-fallbacks
```

## Security stuff

- fetch only connects to public IPs, including after redirects, so it can't reach localhost or your
  LAN.
- Bot-check scripts run in [happy-dom](https://github.com/capricorn86/happy-dom), inside a Deno
  sandbox with no file, process or network access + a time and memory limit.

For extra hardening:

```sh
docker run -i --rm --pull=always --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges --memory 512m ghcr.io/belluxx/sharp-search-mcp
```
