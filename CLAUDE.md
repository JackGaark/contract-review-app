# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A static, single-page contract review app: the left panel previews an uploaded PDF, the right panel is a chat that sends each question plus the PDF to an n8n webhook and renders the answer. Plain HTML/CSS/JS with no framework, no build step, no dependencies (`package.json` only holds the `dev` script), no tests, and no linter.

## Running

1. `cp config.example.js config.js` and set `WEBHOOK_URL` to the n8n webhook.
2. `pnpm run dev` (runs `python3 -m http.server 8080`; there are no dependencies to install), then open http://localhost:8080. Opening `index.html` directly over `file://` also works, but a server is closer to real use.

`config.js` is gitignored on purpose; the webhook URL must never be committed (see commit 9d576ed). Only `config.example.js` is tracked.

## Architecture

- `index.html` loads `config.js` (sets `window.APP_CONFIG`) before `app.js`, so `app.js` reads `WEBHOOK_URL` at load time. Fonts come from Google Fonts; there are no other external dependencies.
- `app.js` keeps all state in module-level variables (`contractFile`, `fileUrl`, `busy`) and looks up DOM nodes by id via `$`. Element ids in `index.html` are the contract between the two files.
- The PDF is shown through a blob URL in an `<iframe>`. The previous URL is revoked when a file is replaced. Document-level `dragover`/`drop` handlers stop a stray drop from navigating the tab away.
- **Webhook contract** (`askWebhook`): every question sends a `multipart/form-data` POST with fields `file` (the whole PDF, re-sent each time; there is no server-side session) and `message`. The response must be JSON shaped like `{ response: string, citation: string[], reasoning: string }`, or the UI shows a shape error. The webhook must allow CORS from wherever the page is served.
- All webhook content is rendered with `textContent`, never `innerHTML`. Keep it that way, since responses quote untrusted contract text.
- On error, the pending bot message becomes an error message and the question is put back in the input.
