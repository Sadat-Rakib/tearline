IMAGE := sharp-search-mcp
PYTHON := /usr/local/searxng/.venv/bin/python

.PHONY: build test check bots web-build web web-dev

build:
	docker build -t $(IMAGE) .

# Offline tests, inside the image with networking disabled.
test: build
	docker run --rm --network none -v "$(CURDIR)/tests/test.py:/app/test.py:ro" -w /app --entrypoint $(PYTHON) $(IMAGE) -m unittest -v test

# End-to-end tests of both transports against the live web.
check: build
	./tests/check.sh $(IMAGE)

# Fetches pages behind bot detection on the live web, and prints the failures and a score.
bots: build
	docker run --rm -v "$(CURDIR)/tests/bots.py:/app/bots.py:ro" -w /app --entrypoint $(PYTHON) $(IMAGE) bots.py

# The web app: landing page, playground, JSON API and MCP over HTTP on one port.
WEB_IMAGE := sharp-search-web

web-build:
	docker build --target web -t $(WEB_IMAGE) .

web: web-build
	docker run --rm -p 8080:8080 $(WEB_IMAGE)

# Frontend with hot reload; run `make web` (or the server with --web) alongside it.
web-dev:
	cd web && npm install && npm run dev
