# FreeFlow AI Studio

A local-first BYOK chat workspace for OpenRouter `:free` models and eligible Google Gemini Free Tier models. Features include streaming chat, cross-provider failover, image attachments, Burmese/English UI, a structured JSON inspector, and a function-tool sandbox.

Free-tier model availability, quotas, and provider terms can change. The zero-cost selection guard limits selectable routes; it cannot guarantee that a provider will keep a model or free quota available.

## Requirements

- Node.js 20.19+ (or a Node release supported by Vite 8)
- npm
- A browser
- Optional: an OpenRouter API key and/or a Google Gemini API key

## Local development

```sh
cp .env.example .env
npm install
npm run dev
```

Open `http://127.0.0.1:3000`. `server.ts` loads `.env` through `dotenv/config`; dotenv does not automatically load `.env.local`. The built-in `GEMINI_API_KEY` is optional and is used only by the same-origin Gemini proxy. You may instead enter provider keys in the in-app API Key Vault.

- OpenRouter keys are sent from the browser to OpenRouter.
- User-entered Gemini keys are used for direct Gemini requests from the browser.
- The optional server-held Gemini key stays on the server and is not returned by the proxy status endpoint.
- The local server binds to `127.0.0.1` by default. Do not expose it to a network without adding appropriate authentication and deployment controls.

## Build and production server

```sh
npm run lint
npm run build
NODE_ENV=production npm start
```

The production Express server serves the Vite `dist/` output and same-origin Gemini proxy. `npm run preview` only previews the static Vite build and does not provide the Gemini API routes.

## Storage, privacy, and offline behavior

Conversation history, settings, and API keys are stored in this browser's `localStorage`. **API keys are plaintext at rest, not encrypted**; anyone who can access the browser profile or developer tools may read them. Do not use a shared or untrusted browser profile. Portable backups exclude API keys but may contain conversation text, reasoning, tool results, and embedded images; protect backup files accordingly.

The production service worker caches the app shell and same-origin static assets so the interface and browser-stored data can reopen offline after the first successful load. It does not provide local model inference: live provider calls, catalog refreshes, and remote fonts require internet access. The development server does not register the service worker.

## Verification

```sh
npm test
npm run lint
npm run build
```

There is no automated provider integration test in this repository. Test live provider requests manually with your own keys, and verify production offline behavior in a browser after the service worker has installed.
