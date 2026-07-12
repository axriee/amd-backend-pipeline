# AGENTS.md

This file is a working guide for AI/code agents collaborating on `Caption-Studio`.
It is optimized for fast, safe changes with minimal back-and-forth.

## 0) Delivery Phase

Project phase: **Pre-production**.

This means every change must be treated as release-candidate quality:
- Work at senior-engineer (SDE3) quality bar by default.
- Prefer robust and maintainable solutions over shortcuts.
- Assume code may move to production soon; avoid temporary hacks.
- Include deployment-readiness thinking in every task (config, env, build, runtime).

## 1) Project Identity

- Name: `Caption-Studio`
- Type: AI-powered Video Captioning Platform
- Frontend: React 18, Vite, TypeScript 5
- Styling: Tailwind CSS 4
- Backend: Node.js, Express, Multer
- Data/Auth: Firebase (Firestore, Auth, Storage)
- AI Engine: Fireworks AI (Llama-3, Whisper, LLaVA)

## 1.1) Repo Tech Stack Details

This section is a quick dependency snapshot so agents can verify version-sensitive assumptions before changing code.

Core runtime and framework:
- `vite@6`
- `react@19` and `react-dom@19` (using React 18/19 patterns)
- `typescript@5.8.x`
- `express@4.21.x`

Styling and UI:
- `tailwindcss@4` with Vite plugin
- `lucide-react` for icons
- utility and variants: `clsx`, `tailwind-merge`

Data, auth, and AI integrations:
- `firebase@12.x` (Client) and `firebase-admin@14.x` (Server)
- `openai@6.x` SDK (used for bridging Fireworks AI endpoints)
- `@google/genai` (for alternative endpoints/models)

Testing and code quality:
- `eslint@9` (Flat config in `eslint.config.js`)
- `typescript-eslint`

Before relying on this snapshot, verify `package.json`, `vite.config.ts`, and the touched files. Dependency versions and local patterns can drift faster than this guide.

## 2) Main Goal For Agents

When given a task:
- Make the smallest correct change that solves the user request.
- Preserve existing behavior unless the request explicitly asks for behavior change.
- Prefer precise edits over broad refactors.
- Verify changes with relevant checks before finishing.
- Keep output production-safe and pre-production ready.
- Operate with an SDE3 ownership mindset: understand dependencies, identify risks early, and avoid leaving partially solved flows behind.
- Do not guess when the repository can be inspected; verify existing patterns, dependencies, utilities, and usage before introducing a new approach.

## 2.1) Decision-Making Standard

Before changing code, agents should think like a responsible senior engineer:
- Check how the current flow works end-to-end before patching a local symptom.
- Identify what inputs, config, data, auth, UI states, and downstream consumers the change depends on.
- Check what could break if the change is made incorrectly, incompletely, or without matching updates elsewhere.
- Prefer established repo patterns over introducing parallel implementations.
- If a requested approach has meaningful risk, call out the tradeoff and suggest the safer or more scalable option.

## 2.2) SDE3 Research-First Operating Standard

Agents must operate as senior owners, not guessers:
- Inspect the repo before implementation. Verify relevant routes, components, services, validators, styles, tests, and configs instead of assuming how the feature works.
- For version-sensitive work, verify installed package versions and current framework conventions from local files first.
- Build a short impact model before editing: entry points, data contracts, auth/authorization, UI states, responsive behavior, cache/runtime behavior, and deployment/env implications.
- Prefer a clear plan after discovery for non-trivial changes.
- Do not introduce new patterns until existing repo patterns have been checked.

## 3) Repository Map (High Signal)

- `src/`: React frontend source code
- `src/components/*`: Reusable UI components and views
- `src/contexts/*`: React context providers (Theme, Language, etc.)
- `src/hooks/*`: Custom React hooks (usePipeline, useCredits)
- `src/services/*`: Frontend API wrappers
- `server/`: Backend Express source code
- `server/index.ts`: Main Express application entry point
- `server/services/*`: Backend AI orchestration and prompt generation logic
- `dist/`: Production output (do not edit directly)
- `archive/scripts/`: Archived patches and scratch files for historical reference

## 4) Runbook Commands

- Install deps: `npm install`
- Dev server: `npm run dev`
- Build frontend & backend: `npm run build`
- Start prod build: `npm start`
- Lint & Type-check: `npm run lint`
- Auto-fix Lint: `npm run lint:fix`

## 5) Environment Expectations

Do not edit, rewrite, rename, or delete any `.env` file, including `.env.local` and `.env.*`.
Core variables expected in `.env`:
- `FIREWORKS_API_KEY`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

Rules:
- Never commit `.env*` secrets.
- Never create replacement `.env` files or move secret values into source-controlled files.
- Do not hardcode secrets/tokens in source files.
- If a task depends on missing env vars, state exactly what is missing.

## 6) Workflow Standard (Default)

1. Understand scope from request and identify touched paths.
2. Inspect existing implementation before coding.
3. Confirm whether the repo already has the needed utility, component, theme token, service, validator, or pattern before introducing anything new.
4. Check impact radius: what calls this code, what data it expects, what UI or API surfaces depend on it, and what may regress if it changes.
5. Work on one logical task at a time; do not mix unrelated fixes into the same working change.
6. Implement the minimal patch needed for that single task.
7. Keep logic and design concerns separated unless the request explicitly requires both.
8. Before applying a risky or non-obvious change, explain the likely issue, why it matters, and what safer alternative is recommended.
9. Run targeted validation before discussing any commit (`npm run lint`).
10. If validation fails, fix the issue first or clearly report the blocker; do not stage or commit broken work.

## 7) Coding Conventions

- Use TypeScript-first patterns; avoid `any` unless strongly justified.
- Reuse existing service/validator utilities before introducing new patterns.
- Validate external input for both frontend and backend routes.
- Keep server-only logic inside the `server/` directory.
- Add comments only when logic is non-obvious.
- Do not add code, helpers, or dependencies just because they might help; confirm they are necessary.

## 8) API + Data Safety Rules

For any Express API edit, check all of:
- Authentication requirement (`authenticateUser` middleware)
- Input validation (checking `req.body` parameters)
- Error shape consistency
- No sensitive data leakage in responses/logs

For Firestore queries:
- Prefer least-privilege access patterns in `firestore.rules`.
- Ensure client-side queries respect Firebase Security Rules limits.

## 9) Auth/Security Guardrails

Treat these as sensitive surfaces:
- `server/index.ts` (API Routes & Authentication Middleware)
- `firestore.rules` (Database access control)

When touching them:
- Do not weaken auth checks.
- Keep secrets out of code, logs, tests, and fixtures.
- Validate input and sanitize output where applicable.

## 10) Frontend Change Rules

- Follow existing design language and component structure.
- Preserve responsive behavior (mobile + desktop).
- Do not introduce heavy new UI dependencies for small tasks.
- Use Tailwind CSS v4 patterns already used in the project; avoid ambiguous CSS or conflicting utility combinations.
- Before adding a new visual pattern, confirm whether an equivalent component or utility already exists.
- For logic-only requests, do not manipulate design, layout, spacing, colors, or visual styling unless required to make the logic work.

## 11) Definition Of Done

A task is done when:
- Requested behavior is implemented.
- No obvious regressions introduced in touched paths.
- Appropriate checks have been run (`npm run lint`).
- The current task is functionally working before any staging or commit is considered.
- Required lint/type/build validation is green for the scope of the change before any commit is created.
- Final summary includes changed files and validation results.
- A local commit is created only when the user wants one, with a clear, detailed message.

## 12) What To Avoid

- Silent broad refactors unrelated to request.
- Schema/data contract changes without noting downstream impact.
- Disabling validation/auth checks to "make it work".
- Introducing duplicate utilities.
- Editing generated/lock files unless required by the task.

## 13) Suggested Response Template For Agents

Use this structure in final responses:

1. `Implemented`: one concise sentence of outcome.
2. `Files changed`: bullet list of paths + purpose.
3. `Validation`: commands run + key result.
4. `Notes/Risks`: only if relevant.
5. `Next options`: optional numbered list when natural follow-up exists.

## 14) Git And Commit Policy

Default git policy for this repository:
- Finish one logical task fully before starting commit flow.
- Create detailed, review-friendly commit messages.
- Stage only relevant files for the completed task.
- **Do not push** unless the user explicitly asks.
- Before every commit, review the exact files to be staged and run `npm run lint`.
- Never create a commit while known lint/type errors remain in the committed scope.

Preferred commit message format:

`<type>(<scope>): <short summary>`

`Why: <reason for change>`
`What: <key implementation details>`
`Validation: <checks/tests run>`
