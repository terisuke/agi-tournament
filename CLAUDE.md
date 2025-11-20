# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an AGI Tournament application built with Next.js 16 (App Router), React 19, TypeScript, and Tailwind 4. It orchestrates round-robin competitions between AI models (GPT-5.1, Grok 4.1, Gemini 3 Pro, Claude Sonnet 4.5) via OpenRouter API, where models compete on tasks, are judged by another model, and receive AGI capability scores based on the Chollet-Hernández-Cortés (CHC) framework.

## Development Commands

- `npm run dev` - Start Next.js dev server on http://localhost:3000
- `npm run build` - Create production build and type-check (this also validates TypeScript)
- `npm run start` - Serve the production build
- `npm run lint` - Run ESLint checks (do this before commits)

**Note:** This uses Next.js API Routes (`app/api/chat/route.ts`) as a server-side proxy to OpenRouter API to avoid CORS issues.

## Architecture

### State Management (Zustand + Persistence)

- **Central Store:** `store/tournamentStore.ts` holds all application state
  - API key (persisted to localStorage)
  - Tournament state (persisted)
  - Current match being executed
  - Model availability status
- **Store Operations:**
  - `setApiKey()` - Store OpenRouter API key
  - `setTournament()` - Initialize new tournament
  - `updateMatch()` - Update individual match results (automatically marks tournament completed when all matches done)
  - `reset()` - Clear all state

**Important:** Never add new React useState for tournament/match data. Extend the Zustand store instead.

### Data Flow

1. **Tournament Creation:**
   - User provides theme → `lib/tournament.ts:createTournament()`
   - Creates all round-robin matches (each model pair plays once)
   - Each match assigned a neutral judge (different from both players)

2. **Match Execution:**
   - `lib/judge.ts:executeMatchStreaming()` orchestrates:
     - Generate task from theme via `lib/tasks.ts`
     - Both models respond to task via `lib/openrouter.ts:streamingChatCompletion()`
     - Judge evaluates responses using CHC criteria via `lib/agi-criteria.ts`
     - Returns winner + AGI scores (0-100 for each CHC dimension)

3. **Standings Calculation:**
   - `lib/tournament.ts:calculateStandings()` aggregates wins/losses and average AGI scores
   - Winner determined by: (1) most wins, (2) tiebreaker via average AGI score

### Module Responsibilities

- **`types/index.ts`** - Core type definitions (ModelId, Match, Tournament, JudgeResult)
- **`lib/tournament.ts`** - Tournament orchestration logic (createTournament, calculateStandings, selectJudge, getNextMatch)
- **`lib/judge.ts`** - Match execution flow (executeMatch, executeMatchStreaming, judgeMatch)
- **`lib/agi-criteria.ts`** - CHC framework document and judge prompt generation
- **`lib/openrouter.ts`** - OpenRouter API client (chat completions with retry logic, model availability checks)
- **`lib/models.ts`** - Model IDs and display names
- **`lib/tasks.ts`** - Task generation from tournament themes
- **`lib/prompts.ts`** - System prompts for tasks and judging
- **`components/`** - All React UI components (must start with `'use client'`)
- **`app/page.tsx`** - Main tournament orchestration component

### OpenRouter Integration

- **Server-Side Proxy:** `app/api/chat/route.ts` proxies all OpenRouter requests to avoid CORS
  - Client calls `/api/chat` → Server calls `https://openrouter.ai/api/v1/chat/completions`
  - Supports both streaming and non-streaming responses
  - API key passed in request body, handled server-side
- **Client Library:** `lib/openrouter.ts` provides TypeScript client
  - `chatCompletionWithRetry()` - Auto-retry with exponential backoff
  - `streamingChatCompletion()` - Server-sent events for real-time responses
  - `checkModelsAvailability()` - Verify models are accessible before tournament start
- API key stored client-side in localStorage (never commit keys)

### Error Handling Strategy

**Streaming Error Detection (lib/openrouter.ts:220-234):**
- OpenRouter sends mid-stream errors as SSE events with `error` field and `finish_reason: "error"`
- `streamingChatCompletion()` actively checks each parsed chunk for:
  - `parsed.error` field → throws with error code and message
  - `finish_reason === "error"` → throws immediately
- Pre-stream errors (before tokens) return standard HTTP error codes
- Mid-stream errors (after tokens started) come as SSE data events with HTTP 200

**Automatic Fallback (lib/judge.ts:259-288):**
- `executeMatchStreaming()` captures streaming errors per player
- After both streams complete, checks for:
  - Empty responses (`player1Response.trim()` or `player2Response.trim()` is empty)
  - Caught streaming errors (`stream1Error` or `stream2Error` is not null)
- If either condition met, automatically falls back to non-streaming `executeMatch()`
- This ensures GPT-5.1 or other models failing mid-stream still get responses via retry logic

**Why This Matters:**
- Before this fix, mid-stream errors were silently ignored → empty responses → "Both player responses are required" error
- Now: streaming errors are detected → fallback to non-streaming with retry → judge always gets valid responses

### CORS Resolution via API Routes

**Problem:** Browser-based fetch calls to `https://openrouter.ai` were blocked by CORS policy.

**Solution:** Implemented server-side proxy pattern:
- `app/api/chat/route.ts` - Next.js API Route that proxies requests to OpenRouter
- Client calls `/api/chat` (same-origin, no CORS) → Server calls OpenRouter (server-to-server, no CORS)
- Supports both streaming (`Content-Type: text/event-stream`) and non-streaming responses
- API key extracted from request body and added to Authorization header server-side

**Architecture:**
```
Before: [Browser] --X--> [OpenRouter API]  ❌ CORS Error
After:  [Browser] --> [/api/chat] --> [OpenRouter API]  ✅ No CORS
```

**Key Files:**
- `app/api/chat/route.ts` - Server-side proxy (POST handler)
- `lib/openrouter.ts` - Updated to call `/api/chat` instead of OpenRouter directly
- `next.config.ts` - Removed `output: 'export'` to enable API Routes

### Response Length Configuration

**Important:** Both streaming and non-streaming responses use `max_tokens: 8000` (lib/judge.ts:167, 173, 223, 230)

```typescript
// Streaming version
streamingChatCompletion(apiKey, model, messages, {
  temperature: 0.7,
  max_tokens: 8000  // Allows ~6,000 Japanese chars / ~24,000 English chars
});

// Non-streaming version
chatCompletionWithRetry(apiKey, model, messages, {
  temperature: 0.7,
  max_tokens: 8000
});
```

**Why 8000?**
- Original 2000 was too small for detailed debates
- Models were being truncated mid-response (finish_reason: "length")
- 8000 provides sufficient room for comprehensive arguments

**Debugging Truncation:**
- `lib/openrouter.ts:233-239` logs finish_reason to console
- Watch for: `⚠️ [model] Response was truncated due to max_tokens limit!`
- Normal completion shows: `[model] Stream finished with reason: stop`

### Judge Logic (CHC Framework)

The judge evaluates model responses across five AGI dimensions from the Chollet-Hernández-Cortés framework:
1. **Frontier Concepts** - Understanding new/rare concepts
2. **Skill Generalization** - Applying skills to novel situations
3. **Reasoning** - Inference, compositionality, search
4. **Real-World Relevance** - Task realism and actionability
5. **Search Efficiency** - Solution finding with minimal steps

Each match produces:
- Winner (ModelId)
- Detailed reasoning
- AGI score comparison (0-100 for each dimension)

See `lib/agi-criteria.ts` for the full CHC document embedded in judge prompts.

## Path Aliases

- `@/*` resolves to project root (e.g., `@/lib/tournament`, `@/types`)
- Configured in tsconfig.json

## Styling

- Tailwind 4 with PostCSS plugin
- Global styles in `app/globals.css`
- Use utility classes inline; extract reusable patterns into components rather than custom CSS

## Deployment Notes

- **Requires Node.js Environment:** Uses API Routes (`app/api/chat/route.ts`) for server-side proxy
- **Recommended Platforms:**
  - Vercel (zero-config, automatic API Routes support)
  - Netlify (automatically converts to Netlify Functions)
  - Self-hosted Node.js server (`npm run build && npm run start`)
- **NOT compatible with:** GitHub Pages, Cloudflare Pages (static-only hosts)
- API Routes enable CORS-free OpenRouter integration and better security

## Security

- API keys stored in localStorage via Zustand persist middleware
- Never commit `.env.local` or hardcoded keys
- Validate messages before OpenRouter calls (see `lib/openrouter.ts` validation logic)

## Code Style

- TypeScript strict mode enabled
- React function components only
- Client components must have `'use client'` directive at top
- Use PascalCase for component files, camelCase for utilities/hooks
- Import aliases via `@/` prefix (not relative paths)
- 2-space indentation (Next.js default)
- Run `npm run lint` before commits
