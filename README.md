# HEMTON.AI

A web AI assistant with chat, browser voice input, spoken replies, image requests, per-conversation memory and local conversation history — wrapped in an Apple-inspired Liquid Glass interface (dreamy sky, frosted translucent glass, a floating glass orb).

## Architecture

Browser UI (static `index.html`, `style.css`, `app.js`)
→ `/api/chat` Vercel serverless function → Groq Chat Completions API
→ `/api/image` Vercel serverless function → OpenAI Images API

No build step and no frontend dependencies. API keys live only in Vercel environment variables and are never sent to the browser.

## Deploy

1. Import this repository into Vercel.
2. In Project Settings → Environment Variables add:
   - `GROQ_API_KEY` — required for chat.
   - `GROQ_MODEL` — optional (defaults to `openai/gpt-oss-20b`).
   - `OPENAI_API_KEY` — only needed for image generation.
3. Redeploy and open the Vercel URL.

## Local data

Conversations, the active chat and the memory list are stored in the browser's `localStorage` (`hemton_chats`, `hemton_active_chat`, `hemton_messages`, `hemton_memory`). Each request sends the last 20 messages and the last 30 memory entries to `/api/chat`.

## Design system

All styling is in `style.css`:

- **Tokens** in `:root` — ink colours, blues, glass fills/borders/shadows, blur radius.
- **`.glass`** — the shared frosted surface (top bar, composer, sidebar): translucent gradient, thin light border, inner highlight, top reflection and `backdrop-filter`, with a solid fallback where blur is unsupported.
- **`.orb`** — the glass sphere, built from CSS gradients and sized with `font-size` (hero, avatar, thinking indicator).
- Chat bubbles intentionally skip `backdrop-filter`, phones use a lighter blur, and `prefers-reduced-motion` disables animation — to stay smooth on lower-end Android devices.
