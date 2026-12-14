<div align="center">

# ⚡ PulseMind Studio

**Full-Stack AI Research, Coding & Writing Workspace built with Next.js 15, Vercel AI SDK, and Supabase**

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth%20%2B%20Storage-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

</div>

---

## 📖 Table of Contents

- [✨ Overview](#-overview)
- [🚀 Key Capabilities](#-key-capabilities)
- [🧠 Architecture & Tooling](#-architecture--tooling)
- [📁 Project Structure](#-project-structure)
- [💻 Local Setup & Supabase Migrations](#-local-setup--supabase-migrations)
- [🧪 Tests & Scripts](#-tests--scripts)

---

## ✨ Overview

**PulseMind Studio** is a production-ready, Supabase-backed AI workspace designed for engineering, research, and technical writing workflows. It pairs streaming multi-model responses and a live side-by-side **Canvas** document editor with **persona switching**, **persistent custom instructions**, **SSRF-protected web summarization**, **deterministic math evaluation**, **sidebar chat search**, and **one-click Markdown exports**.

---

## 🚀 Key Capabilities

- **🎭 Multi-Persona Engine (`ai/personas.ts`)**: Switch instantly via the header dropdown (persisted in cookies) between:
  - **Workspace Copilot** — Balanced everyday helper
  - **Code Architect** — TypeScript, Python, SQL & system design focus
  - **Research Analyst** — Trade-off tables, comparisons & web synthesis
  - **Editorial Studio** — PRDs, docs & long-form Canvas drafting
- **⚙️ Persistent Custom Instructions (`WorkspaceSettingsSheet`)**: Slide-over settings panel storing user-defined system context in `localStorage` and injecting it into every `/api/chat` request.
- **🧰 Built-In Deterministic & Web Tools (`lib/tools.ts`, `app/(chat)/api/chat/route.ts`)**:
  - **`evaluateMath`**: Recursive-descent expression parser (`+ - * / % ^`, `sqrt`, `sin`, `cos`, `tan`, `log`, `ln`, `abs`, `round`, `pi`, `e`) with zero `eval`/`Function` usage.
  - **`fetchWebSummary`**: Fetches public `http`/`https` pages with SSRF protections (blocks `localhost`, loopback, `.local`/`.internal`, and private IPv4 ranges) and extracts title, meta description, and text excerpt.
  - **`createDocument` / `updateDocument` / `requestSuggestions`**: Real-time Canvas document generation, diffed edits, and inline suggestions stored in Supabase.
  - **`getWeather`**: Live weather lookup via Open-Meteo.
- **✨ Prompt Library & Smart Starters (`PromptTemplates`, `MultimodalInput`)**: One-click structured prompt templates (Architecture Spec, Code Review, Web Brief, SQL + RLS Plan, Quantitative Calculation) alongside file attachments stored in Supabase Storage.
- **🔍 Sidebar Search & Markdown Export (`SidebarHistory`, `ChatHeader`)**: Real-time chat title filtering in the sidebar and instant `.md` conversation downloads.
- **🔐 Full Supabase Stack (`supabase/migrations/`)**: Row-Level Security (RLS) policies, Postgres chat/message/document/vote tables, auth routes, and file storage buckets.

---

## 🧠 Architecture & Tooling

```mermaid
flowchart LR
    U[Next.js 15 Client<br/>Persona + Model + Instructions] --> API[/api/chat Route Handler/]
    API --> SP[buildSystemPrompt<br/>Persona + Canvas Rules + Custom Context]
    SP --> LLM[OpenAI via AI SDK<br/>GPT-4o Mini / GPT-4o / GPT-4 Turbo]
    LLM --> T1[evaluateMath<br/>Safe Recursive Parser]
    LLM --> T2[fetchWebSummary<br/>SSRF-Guarded HTML Extractor]
    LLM --> T3[Canvas Tools<br/>create / update / suggestions]
    API --> SB[(Supabase<br/>Auth · Postgres · Storage)]
```

---

## 📁 Project Structure

```text
pulsemind-studio/
├── ai/
│   ├── index.ts                              # OpenAI provider + middleware wrapper
│   ├── models.ts                             # GPT-4o Mini, GPT-4o, GPT-4 Turbo configs
│   ├── personas.ts                           # 4 specialized workspace personas
│   └── prompts.ts                            # Dynamic buildSystemPrompt & Canvas rules
├── app/
│   ├── (auth)/                               # Login & registration pages + server actions
│   ├── (chat)/
│   │   ├── api/chat/route.ts                 # Streaming chat & tool-execution API
│   │   ├── api/document|history|vote|files/  # Document, history, voting & upload endpoints
│   │   ├── chat/[id]/page.tsx                # Persisted conversation view
│   │   ├── actions.ts                        # Cookie model/persona & title actions
│   │   └── page.tsx                          # New workspace session
│   └── layout.tsx                            # PulseMind Studio metadata & theme setup
├── components/
│   ├── custom/
│   │   ├── persona-selector.tsx              # Header persona dropdown
│   │   ├── workspace-settings-sheet.tsx      # Slide-over custom instructions panel
│   │   ├── prompt-templates.tsx              # Prompt template picker
│   │   ├── chat-header.tsx                   # Model, persona, export & settings controls
│   │   ├── sidebar-history.tsx               # Searchable Supabase chat history
│   │   ├── overview.tsx                      # Workspace capability cards
│   │   └── block.tsx / message.tsx / chat.tsx
│   └── ui/                                   # Radix UI + Tailwind primitives
├── db/                                       # Supabase queries, mutations & storage helpers
├── lib/
│   ├── tools.ts                              # Safe math parser, URL SSRF guard & MD export
│   └── supabase/                             # SSR/browser clients & DB types
├── supabase/migrations/                      # SQL schema, triggers, indexes & RLS policies
└── tests/
    └── tools.test.mjs                        # Unit tests for math, SSRF guard & MD export
```

---

## 💻 Local Setup & Supabase Migrations

### 1. Prerequisites
- **Node.js** `18+`
- **pnpm** (`npm install -g pnpm`)
- A **Supabase** project and an **OpenAI API key**

### 2. Install & Configure Environment

```bash
git clone https://github.com/hareeshwaraa/pulsemind-studio.git
cd pulsemind-studio
pnpm install
cp .env.example .env.local
```

Populate `.env.local` with:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
OPENAI_API_KEY=your-openai-api-key
```

### 3. Push Database Schema & Run

```bash
npx supabase link --project-ref your-project-id
npx supabase db push
pnpm dev
```

Open **`http://localhost:3000`**.

---

## 🧪 Tests & Scripts

```bash
pnpm dev      # Start Next.js development server (--turbo)
pnpm build    # Build production bundle
pnpm start    # Start production server
pnpm lint     # Run ESLint checks
pnpm test     # Run unit tests (tests/tools.test.mjs)
```
