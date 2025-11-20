# Repository Guidelines

## Project Structure & Module Organization
- `app/` hosts Next.js App Router entry points; `layout.tsx` wires layout/theme and `page.tsx` composes the AGI arena experience.
- `components/` contains client-only React widgets (e.g., `BattleArena`, `StandingsTable`, `ApiKeyInput`); co-locate UI state near the component and keep props typed.
- `lib/` stores pure TypeScript logic for models, judge heuristics, and the OpenRouter client—keep side effects isolated here.
- `store/` defines the persisted Zustand store powering tournament state; extend the slice instead of sprinkling new React state.
- `types/` centralizes tournament, match, and model contracts; update these before wiring data across layers.
- Static assets reside in `public/`, while Tailwind base styles live in `app/globals.css`.

## Build, Test, and Development Commands
- `npm run dev` (or `pnpm dev`) starts the Next.js dev server on `http://localhost:3000`.
- `npm run build` creates an optimized production bundle and type-checks the project.
- `npm run start` serves the last build; use it to verify release artifacts.
- `npm run lint` runs the Next.js ESLint suite; execute before every commit to catch regressions.

## Coding Style & Naming Conventions
- Stick to TypeScript + React function components; client components must begin with `'use client'`.
- Use PascalCase filenames for components (`ModelStatus.tsx`), camelCase for hooks/utilities (`useTournamentStore`), and kebab-case for static assets.
- Keep business logic inside `lib/` modules with explicit return types; components should focus on rendering and event wiring.
- Tailwind utility classes live inline; factor reusable patterns into small components instead of global CSS.
- Honor the ESLint config (`npm run lint`) and Next.js defaults (2-space indent, trailing commas, import aliases via `@/`).

## Testing Guidelines
- No automated tests are present yet—add deterministic unit tests (e.g., Vitest or Next.js Jest) alongside new domain logic in `lib/`.
- Document manual verification steps in PRs, including sample brackets, judge outputs, and model availability flows.
- Treat `npm run lint` and `npm run build` as the current gating checks until the testing toolchain lands.

## Commit & Pull Request Guidelines
- Write imperative, ≤72-character commit subjects (e.g., `Add standings table sorting`) and squash noisy fixups locally.
- Reference issues in the body, explaining motivation and the approach, especially when touching judge logic or model configs.
- PRs should list commands executed, include screenshots/GIFs for UI updates, and mention any API key handling considerations.
- Keep diffs scoped: UI-only changes live in `components/`, reusable logic goes to `lib/` with matching updates in `types/`.

## Security & Configuration Tips
- Never commit OpenRouter API keys; `components/ApiKeyInput.tsx` stores them in `localStorage` via the persisted Zustand store.
- For shared demos, prefer `.env.local` injection and read keys server-side instead of bundling secrets client-side.
- Validate messages before hitting OpenRouter (mirroring checks in `lib/openrouter.ts`) to avoid empty-payload errors and noisy retries.
