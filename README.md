<p align="center"><img src="docs/banner.svg" alt="Tearline. Passes bot checks. No browser."></p>

<p align="center">Give your AI agent a web it can actually read.</p>

<p align="center"><a href="https://tearline-agent.vercel.app">Website</a> · <a href="#install">Install</a> · <a href="#how-it-works">How it works</a> · <a href="#host-it-yourself">Host it yourself</a></p>

## The problem

You ask your AI agent to look something up. It finds the right link, opens it, and gets back a page that says "Checking your browser..." or "Access denied".

That page is a bot check. Lots of sites put one in front of their content to keep robots out. Your agent is a robot, so it gets stopped at the door. It never sees the real page, and it either gives up or makes up an answer.

The usual fix is to run a whole hidden Chrome browser so the agent looks more like a person. That works sometimes, but it's slow (several seconds a page), it eats over a gigabyte of memory, and it's one more heavy thing to keep running.

Search has its own version of the problem. Most search tools for agents need an API key, a paid plan, or both.

## The fix

Tearline is a small tool your agent plugs into. It gives the agent two things:

- **search**: look something up on the web
- **fetch**: open a page and get it back as clean, readable text

Here's the simple version of how it gets past the door.

A bot check is like a doorman who hands you a little puzzle and only lets you in once you solve it. A normal browser solves the puzzle without you noticing. Most agent tools don't solve it at all, so they're stuck outside.

Tearline takes the puzzle, solves it in a locked room where the puzzle can't touch anything else, and then walks in with the answer. No full browser needed. It also knocks the way Safari does, so many sites don't hand it a puzzle in the first place. If a site still says no, it tries again the way a Slack or iMessage link preview would, since sites usually let those through.

For search, Tearline runs its own small search engine inside the box. It asks several search engines at once and merges what they say, so you don't need a key or an account anywhere.

## How well it works

These numbers come from a benchmark against 64 bot-protected pages and 30 test searches:

- It read **42 of 64** pages that are protected by bot checks. Claude Code's built-in fetch read 8.
- It found the right page in the top 5 for **30 of 30** test searches.
- A page takes about **one second**.
- It uses about **235 MB** of memory. Tools that run a hidden browser use 800 MB to 2.7 GB.

<picture>
  <source media="(max-width: 767px)" srcset="docs/bench-stacked.svg">
  <img src="docs/bench.svg" width="100%" alt="Bot-protected pages fetched, out of 64: Exa 69%, Tearline 66%, Scrapling stealth 48%, mcp-searxng 38%, Scrapling HTTP 33%, wigolo 31%, DuckDuckGo MCP 23%, Fetch MCP 16%, open-webSearch 13%, Claude Code 13%, Playwright MCP 9%. Peak memory: Tearline 235 MB against 773 MB to 2,682 MB for tools that run a headless browser.">
</picture>

It can't read everything. Sites that need you to log in, or that use the hardest checks, still say no.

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
