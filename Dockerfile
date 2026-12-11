# syntax=docker/dockerfile:1
# Two images from one file:
#   docker build -t sharp-search-mcp .                  the MCP server (stdio by default; --http, --web)
#   docker build --target web -t sharp-search-web .     the same image, starting the web app by default
# Behind a TLS-intercepting proxy, pass its CA: --secret id=ca,src=/path/to/ca.crt
# Where dl.deno.land can't be reached, --build-arg CHALLENGE_BUILD=script runs challenge.mjs with the
# deno binary instead of compiling it, with the same permissions.

FROM --platform=$BUILDPLATFORM denoland/deno:2.9.8 AS challenge
ARG TARGETARCH
ARG CHALLENGE_BUILD=compile
WORKDIR /build
COPY challenge/package.json challenge/deno.lock challenge/challenge.mjs ./
RUN --mount=type=secret,id=ca,required=false \
    if [ -f /run/secrets/ca ]; then export DENO_CERT=/run/secrets/ca; fi \
 && case "$TARGETARCH" in \
      amd64) target=x86_64-unknown-linux-gnu ;; \
      arm64) target=aarch64-unknown-linux-gnu ;; \
      *) echo "unsupported architecture: $TARGETARCH" >&2; exit 1 ;; \
    esac \
 && deno install --frozen \
 && mkdir -p runtime \
 && if [ "$CHALLENGE_BUILD" = script ]; then \
      cp -r node_modules challenge.mjs package.json deno.lock "$(command -v deno)" runtime/ \
   && printf '#!/bin/sh\nexec /app/runtime/deno run --quiet --no-prompt --frozen --cached-only --node-modules-dir=manual --allow-env=WS_NO_BUFFER_UTIL,WS_NO_UTF_8_VALIDATE /app/runtime/challenge.mjs\n' > challenge \
   && chmod +x challenge; \
    else \
      deno compile --frozen --no-prompt --target "$target" --allow-env=WS_NO_BUFFER_UTIL,WS_NO_UTF_8_VALIDATE --output challenge challenge.mjs; \
    fi

# The web app is static files, so it builds once for every architecture.
FROM --platform=$BUILDPLATFORM node:22-alpine AS webapp
WORKDIR /build
COPY web/package.json web/package-lock.json ./
RUN --mount=type=secret,id=ca,required=false \
    if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi \
 && npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

FROM searxng/searxng:2026.11.23-a7163d091 AS base
LABEL io.modelcontextprotocol.server.name="io.github.Belluxx/sharp-search"
COPY --from=challenge /build/challenge /app/challenge
COPY --from=challenge /build/runtime /app/runtime
COPY --chown=searxng:searxng searxng/settings.yml /etc/searxng/settings.yml
COPY --from=webapp /build/dist /app/web
COPY src/server.py src/fetch.py src/web.py /app/
USER searxng
ENTRYPOINT ["/usr/local/searxng/.venv/bin/python", "/app/server.py"]

FROM base AS web
ENV PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD ["/usr/local/searxng/.venv/bin/python", "-c", "import os,urllib.request;urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\",\"8080\")}/api/health',timeout=4)"]
CMD ["--web"]

# The default target: the MCP server, as published to the registry.
FROM base AS mcp
