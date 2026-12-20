<p align="center"><img src="docs/banner.svg" alt="Tearline. Passes bot checks. No browser."></p>

<p align="center">Give your AI agent a web it can actually read.</p>

<p align="center"><a href="https://tearline-agent.vercel.app">Website</a> · <a href="#install">Install</a> · <a href="#how-it-works">How it works</a> · <a href="#host-it-yourself">Host it yourself</a></p>

## Why I built Tearline

If you're tired of AI tools like Claude Code, Codex and others not being able to reach bot-protected sites, I made this.

Scroll any feed and you'll see tool after tool for AI search and scraping. Most of them want a monthly plan or an API key before you can even try them. The free ones run a whole hidden browser, or they hit a bot check and give up.

I ran into this while building my startup. My agents needed to read the web, and they kept hitting the same wall. They'd find the right link, open it, and get "Checking your browser..." instead of the page. In my tests, Claude Code's built-in fetch got through 8 of 64 bot-protected pages.

So I tried what was already out there.

- **Hosted search APIs** like Exa work well, but you need an account and an API key, you pay as you go, and every search goes through someone else's servers.
- **Headless browser tools** like Scrapling, Playwright MCP and wigolo run a hidden Chrome. They're slow, up to 7 seconds a page, and heavy, up to 2.7 GB of memory. They still missed a lot of pages.
- **Free search tools** were hit or miss. DuckDuckGo MCP found the right page in 0 of 30 test searches.
- **Most of them are bloated.** Every tool sends its description with every request your agent makes. Playwright MCP adds about 22,000 characters. Scrapling adds about 50,000. That's context your agent could have spent on the actual work.

None of them did what I needed: read the page, fast, for free, on my own machine. So I built my own. Tearline needs no plan, no key and no signup, and it runs with the AI coding tool you already use. You keep your money, your time and your data.

## What Tearline does differently

- **It gets past the bot check.** It runs the site's check script in a locked sandbox, gets the answer, and asks for the real page. No browser. It read 42 of 64 protected pages, more than any other tool I tested that runs on your own machine.
- **It reads Reddit.** Reddit puts a bot check in front of its pages, and most fetch tools get blocked there. Tearline gets through.
- **It's fast and light.** About a second a page and 235 MB of memory.
- **Search is free and it works.** Tearline runs its own search engine inside the container. It asks several search engines at once and merges the results. It found the right page in 30 of 30 test searches. No account, no key.
- **It stays out of the way.** Two tools, `search` and `fetch`, described in 974 characters.
- **It works with what you already use.** Claude Code, Codex, Cursor, VS Code, OpenCode, or any app that supports MCP, including free ones. Tearline itself costs nothing.

### How it compares

<picture>
  <source media="(max-width: 767px)" srcset="docs/bench-stacked.svg">
  <img src="docs/bench.svg" width="100%" alt="Bot-protected pages fetched, out of 64: Exa 69%, Tearline 66%, Scrapling stealth 48%, mcp-searxng 38%, Scrapling HTTP 33%, wigolo 31%, DuckDuckGo MCP 23%, Fetch MCP 16%, open-webSearch 13%, Claude Code 13%, Playwright MCP 9%. Peak memory: Tearline 235 MB against 773 MB to 2,682 MB for tools that run a headless browser.">
</picture>

| | Protected pages read | Search hits | Time per page | Memory | Tool text |
|---|--:|--:|--:|--:|--:|
| **Tearline** | **42/64** | **30/30** | **0.95 s** | **235 MB** | **974** |
| Exa (hosted, needs a key) | 44/64 | 29/30 | 0.52 s | n/a | 2,430 |
| Scrapling stealth (browser) | 31/64 | n/a | 6.68 s | 1,226 MB | 49,861 |
| mcp-searxng with FlareSolverr (browser) | 24/64 | 29/30 | 2.42 s | 1,243 MB | 7,602 |
| wigolo (browser) | 20/64 | 7/30 | 3.67 s | 2,682 MB | 36,043 |
| Claude Code built-in | 8/64 | 24/30 | 2.18 s | n/a | 2,024 |
| Playwright MCP (browser) | 6/64 | n/a | 0.82 s | 773 MB | 22,260 |

Exa reads two more pages than Tearline, but it needs an account and a key, and your searches go through their servers. Tearline runs on your machine.

It can't read everything. Pages that need you to log in, and sites with the toughest checks, still say no.

## Install

Tearline itself is free. You don't need a Claude Code or Codex subscription: it works with any coding tool that supports MCP, including free, open-source ones like OpenCode.

You need [Docker](https://www.docker.com/). Pull the image once first, so your agent doesn't time out while it downloads:

```sh
docker pull ghcr.io/sadat-rakib/tearline
```

Then add it to your agent.

Claude Code:

```sh
claude mcp add -s user tearline -- docker run -i --rm --pull=always ghcr.io/sadat-rakib/tearline
```

Codex:

```sh
codex mcp add tearline -- docker run -i --rm --pull=always ghcr.io/sadat-rakib/tearline
```

Cursor, in `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "tearline": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "--pull=always", "ghcr.io/sadat-rakib/tearline"]
    }
  }
}
```

VS Code:

```sh
code --add-mcp '{"name":"tearline","command":"docker","args":["run","-i","--rm","--pull=always","ghcr.io/sadat-rakib/tearline"]}'
```

OpenCode, in `opencode.json`:

```json
{
  "mcp": {
    "tearline": {
      "type": "local",
      "command": ["docker", "run", "-i", "--rm", "--pull=always", "ghcr.io/sadat-rakib/tearline"]
    }
  }
}
```

That's it. Ask your agent to search for something or read a page, and it will use Tearline.

## How it works

![Your agent talks to Tearline over MCP. search goes through SearXNG to several search engines; fetch goes to the website, and bot checks are solved in a Deno sandbox.](docs/how-it-works.svg)

- **search** goes through SearXNG, an open-source search engine that runs inside the container.
- **fetch** asks for the page the way Safari would and turns the result into Markdown.
- **Bot checks** are JavaScript puzzles. Tearline runs them offline with happy-dom, inside a Deno sandbox that has no access to your files, your other programs or the network, and has a time and memory limit.

## Is it safe?

- Fetch only talks to public websites, even after redirects. It can't reach `localhost` or other machines on your home or office network.
- The puzzle-solving sandbox can't read files, start programs or make its own network calls.
- It keeps nothing about you. It only holds the last few pages in memory, so a long page can be read in parts.

To lock the container down even more:

```sh
docker run -i --rm --pull=always --read-only --tmpfs /tmp --cap-drop ALL \
  --security-opt no-new-privileges --memory 512m ghcr.io/sadat-rakib/tearline
```

If you'd rather a site never be retried as a link preview, add `--no-fallbacks` to the end of the command.

## Host it yourself

The same image can also run a website: a landing page, a playground to search and read pages, a JSON API, and the MCP server over HTTP at `/mcp`.

```sh
docker build --target web -t tearline-web .
docker run --rm -p 8080:8080 tearline-web
```

Or `make web`, which does the same and serves it on http://localhost:8080.

Routes:

- `GET /` and `GET /app`: the landing page and the playground.
- `GET /api/health`: whether the search engine is up, and the server's limits.
- `POST /api/search` with `{"query": "...", "limit": 10}`: answers, infoboxes and results as JSON.
- `POST /api/fetch` with `{"url": "...", "offset": 0}`: a page as Markdown, 40,000 characters at a time.
- `POST /mcp`: the MCP server, for `claude mcp add --transport http tearline https://your-host/mcp`.

Settings:

| Variable | Default | What it does |
| --- | --- | --- |
| `PORT` | `8080` | Port to listen on. |
| `TEARLINE_SERVE` | none | `web` turns on the website without the `--web` flag. |
| `TEARLINE_RATE` | `30` | Searches and reads each visitor may make per minute. |
| `TEARLINE_ACCESS_KEY` | none | If set, `/api` and `/mcp` need `Authorization: Bearer <key>`. The playground asks for it. |
| `TEARLINE_PROXY_HOPS` | `0` | Proxies in front of the app, so the rate limit sees each visitor's own IP. Set `1` on Fly.io, Render and Cloud Run. |

Browsers can only call the API from the site itself. Agents and curl, which send no `Origin` header, are allowed.

`fly.toml` (Fly.io) and `render.yaml` (Render) are ready to use, and any host that runs a Dockerfile works with `--target web`. Give it about 1 GB of memory, since it runs the search engine and solves bot checks.

## This repo

This repo holds the Tearline server (`src/`, with the `Dockerfile` that builds the image) and the website (`web/`, built with Vite, React and Tailwind). Every change to the server on `main` publishes a new image to `ghcr.io/sadat-rakib/tearline`.

To run the website locally:

```sh
cd web
npm install
npm run dev
```

For the playground and API in development, run the server with `make web`, then `make web-dev` for hot reload on http://localhost:5173.

`npm run build:static` builds the landing page on its own, which is what the live site uses.
