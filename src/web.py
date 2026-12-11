"""The public web app: the landing page and playground, a JSON API for people, and MCP over HTTP for agents.

Routes
  GET  /                 the web app (static files built from web/, with index.html for unknown paths)
  GET  /api/health       {"ok", "version", "uptime", "engine", "access_key"}
  POST /api/search       {"query", "limit"?}  -> {"query", "answers", "infoboxes", "results", "unresponsive", "ms"}
  POST /api/fetch        {"url", "offset"?}   -> {"url", "title", "text", "offset", "end", "length", "ms"}
  POST /mcp              MCP Streamable HTTP, as in server.py --http, for remote agents

Settings, from the environment
  PORT                       port to listen on (default 8080)
  SHARP_SEARCH_ACCESS_KEY    if set, /api and /mcp need "authorization: Bearer <key>"
  SHARP_SEARCH_PROXY_HOPS    reverse proxies in front of the app, to find the client's IP in x-forwarded-for (default 0)
  SHARP_SEARCH_RATE          tool calls a client may make per minute, searches and fetches together (default 30)
  SHARP_SEARCH_WEB           directory of the built web app (default: web/ next to this file)
"""

import hmac
import json
import mimetypes
import os
import sys
import threading
import time
import traceback
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import fetch
import server

VERSION = "1.2.1"
STARTED = time.time()
MAX_BODY = 1 << 16
MAX_QUERY = 400
MAX_URL = 2000
LOCAL = ("localhost", "127.0.0.1", "::1")


def setting(name, default):
    value = os.environ.get(name, "").strip()
    try:
        return int(value) if value else default
    except ValueError:
        sys.exit(f"{name} must be a whole number")


class Limiter:
    """A token bucket per client: `rate` calls a minute, in bursts of up to `rate`."""

    def __init__(self, rate):
        self.rate = max(1, rate)
        self.buckets = {}
        self.lock = threading.Lock()

    def take(self, client):
        """Returns 0 if the call may go ahead, or the seconds to wait."""
        now = time.monotonic()
        with self.lock:
            if len(self.buckets) > 10000:
                # Drop clients whose buckets have refilled.
                self.buckets = {key: value for key, value in self.buckets.items() if now - value[1] < 60}
            tokens, then = self.buckets.get(client, (self.rate, now))
            tokens = min(self.rate, tokens + (now - then) * self.rate / 60)
            if tokens < 1:
                self.buckets[client] = (tokens, now)
                return max(1, round((1 - tokens) * 60 / self.rate))
            self.buckets[client] = (tokens - 1, now)
            return 0


class App:
    def __init__(self):
        self.key = os.environ.get("SHARP_SEARCH_ACCESS_KEY", "").strip()
        self.hops = setting("SHARP_SEARCH_PROXY_HOPS", 0)
        self.limiter = Limiter(setting("SHARP_SEARCH_RATE", 30))
        here = os.path.dirname(os.path.abspath(__file__))
        self.root = os.path.realpath(os.environ.get("SHARP_SEARCH_WEB") or os.path.join(here, "web"))
        self.counts = {"search": 0, "fetch": 0}
        self.counts_lock = threading.Lock()

    def count(self, name):
        with self.counts_lock:
            self.counts[name] += 1


APP = None


class ApiError(Exception):
    def __init__(self, status, message, headers=None):
        super().__init__(message)
        self.status, self.headers = status, headers or {}


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "sharp-search"
    sys_version = ""

    # MARK: Routing

    def do_GET(self):
        path = self.path.partition("?")[0]
        if path == "/mcp":
            return self.send_json(405, {"error": "Use POST"}, {"allow": "POST"})
        if path == "/api/health":
            return self.send_json(200, self.health())
        if path.startswith("/api/"):
            return self.send_json(404, {"error": "Not found"})
        self.send_static(path, head=False)

    def do_HEAD(self):
        self.send_static(self.path.partition("?")[0], head=True)

    def do_POST(self):
        path = self.path.partition("?")[0]
        try:
            if path not in ("/mcp", "/api/search", "/api/fetch"):
                raise ApiError(404, "Not found")
            self.check_origin()
            self.check_key()
            body = self.read_body()
            if path == "/mcp":
                return self.mcp(body)
            arguments = self.json_object(body)
            self.check_rate()
            started = time.monotonic()
            result = self.search(arguments) if path == "/api/search" else self.fetch(arguments)
            result["ms"] = round((time.monotonic() - started) * 1000)
            self.send_json(200, result)
        except ApiError as error:
            self.send_json(error.status, {"error": str(error)}, error.headers)
        except Exception:
            traceback.print_exc()
            self.send_json(500, {"error": "Something went wrong on the server"})

    def do_OPTIONS(self):
        # No cross-origin access: browsers on other sites can't call the API.
        self.send_json(405, {"error": "Not allowed"}, {"allow": "GET, HEAD, POST"})

    do_DELETE = do_PUT = do_PATCH = do_OPTIONS

    # MARK: Checks

    def client(self):
        if APP.hops > 0:
            forwarded = [part.strip() for part in (self.headers.get("x-forwarded-for") or "").split(",") if part.strip()]
            if len(forwarded) >= APP.hops:
                return forwarded[-APP.hops]
        return self.client_address[0]

    def check_origin(self):
        """Browsers may only call from this site. Agents send no Origin."""
        origin = self.headers.get("origin")
        if not origin:
            return
        parts = urllib.parse.urlsplit(origin)
        host = (self.headers.get("x-forwarded-host") if APP.hops else None) or self.headers.get("host") or ""
        if parts.hostname in LOCAL or parts.netloc == host:
            return
        raise ApiError(403, "Requests from other websites are not allowed")

    def check_key(self):
        if not APP.key:
            return
        given = (self.headers.get("authorization") or "").removeprefix("Bearer ").strip()
        if not hmac.compare_digest(given.encode(), APP.key.encode()):
            raise ApiError(401, "This server needs an access key", {"www-authenticate": 'Bearer realm="sharp-search"'})

    def check_rate(self):
        wait = APP.limiter.take(self.client())
        if wait:
            raise ApiError(429, f"Too many requests. Try again in {wait} s", {"retry-after": str(wait)})

    def read_body(self):
        try:
            length = int(self.headers.get("content-length") or 0)
        except ValueError:
            length = -1
        if not 0 < length <= MAX_BODY:
            raise ApiError(400 if length <= 0 else 413, "The request body is missing or too large")
        return self.rfile.read(length)

    @staticmethod
    def json_object(body):
        try:
            value = json.loads(body)
        except ValueError:
            raise ApiError(400, "The request body is not valid JSON") from None
        if not isinstance(value, dict):
            raise ApiError(400, "The request body must be a JSON object")
        return value

    # MARK: Endpoints

    def health(self):
        engine = server.engine
        return {"ok": True, "version": VERSION, "uptime": round(time.time() - STARTED),
                "engine": "running" if engine is not None and engine.poll() is None else "starting",
                "access_key": bool(APP.key), "rate_per_minute": APP.limiter.rate, "served": dict(APP.counts)}

    def search(self, arguments):
        query = arguments.get("query").strip() if isinstance(arguments.get("query"), str) else ""
        if not query:
            raise ApiError(400, "Type something to search for")
        if len(query) > MAX_QUERY:
            raise ApiError(400, f"The query is longer than {MAX_QUERY} characters")
        limit = max(1, min(server.number(arguments.get("limit"), server.DEFAULT_LIMIT), server.MAX_LIMIT))
        try:
            with server.WORK:
                found = server.search_items(server.searxng(query), limit)
        except server.ToolError as error:
            raise ApiError(502, str(error)[:1].upper() + str(error)[1:]) from None
        APP.count("search")
        return {"query": query, **found}

    def fetch(self, arguments):
        address = arguments.get("url").strip() if isinstance(arguments.get("url"), str) else ""
        if not address:
            raise ApiError(400, "Enter a URL to read")
        if len(address) > MAX_URL:
            raise ApiError(400, "The URL is too long")
        if "://" not in address:
            address = "https://" + address
        try:
            with server.WORK:
                chunk = server.page_chunk(address, server.number(arguments.get("offset"), 0))
        except fetch.Unreadable as error:
            message = str(error)
            raise ApiError(422, message[:1].upper() + message[1:]) from None
        APP.count("fetch")
        return chunk

    def mcp(self, body):
        message = server.answer_line(body)
        if message is None:
            return self.send_bytes(202, b"", "application/json")
        if isinstance(message.get("result"), dict) and "content" in message["result"]:
            # Tool calls count against the client's rate, like the API.
            wait = APP.limiter.take(self.client())
            if wait:
                message = {"jsonrpc": "2.0", "id": message["id"],
                           "result": {"content": [{"type": "text", "text": f"Too many requests. Try again in {wait} s"}], "isError": True}}
        status = 400 if message.get("id") is None else 200
        self.send_bytes(status, json.dumps(message).encode(), "application/json")

    # MARK: Static files

    def send_static(self, path, head):
        relative = urllib.parse.unquote(path).lstrip("/") or "index.html"
        target = os.path.realpath(os.path.join(APP.root, relative))
        if not target.startswith(APP.root + os.sep) or not os.path.isfile(target):
            # Paths without a file extension are pages of the single-page app.
            if "." in os.path.basename(relative):
                return self.send_bytes(404, b"Not found", "text/plain; charset=utf-8", head=head)
            target = os.path.join(APP.root, "index.html")
        try:
            with open(target, "rb") as file:
                data = file.read()
        except OSError:
            return self.send_bytes(503, b"The web app is not built", "text/plain; charset=utf-8", head=head)
        kind = mimetypes.guess_type(target)[0] or "application/octet-stream"
        if kind.startswith("text/") or kind in ("application/javascript", "image/svg+xml", "application/json"):
            kind += "; charset=utf-8"
        hashed = "/assets/" in target
        self.send_bytes(200, data, kind, {"cache-control": "public, max-age=31536000, immutable" if hashed else "no-cache"}, head=head)

    # MARK: Responses

    def send_json(self, status, value, headers=None):
        self.send_bytes(status, json.dumps(value, ensure_ascii=False).encode(), "application/json; charset=utf-8",
                        {"cache-control": "no-store", **(headers or {})})

    def send_bytes(self, status, data, kind, headers=None, head=False):
        self.send_response(status)
        self.send_header("content-type", kind)
        self.send_header("content-length", str(len(data)))
        self.send_header("x-content-type-options", "nosniff")
        self.send_header("referrer-policy", "strict-origin-when-cross-origin")
        self.send_header("x-frame-options", "DENY")
        self.send_header("content-security-policy",
                         "default-src 'self'; img-src 'self' data: https://images.higgs.ai; style-src 'self' 'unsafe-inline'; "
                         "font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        # A rejected request's body may still be on the connection.
        if status >= 400:
            self.send_header("connection", "close")
        self.end_headers()
        if not head:
            self.wfile.write(data)

    def log_message(self, format, *args):
        print(f"{self.client()} {format % args}", file=sys.stderr, flush=True)


def serve():
    global APP
    APP = App()
    port = setting("PORT", server.HTTP_PORT)
    server.start_engine()
    print(f"sharp-search: web app on http://0.0.0.0:{port}/, MCP at /mcp", file=sys.stderr, flush=True)
    httpd = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    httpd.daemon_threads = True
    httpd.serve_forever()
