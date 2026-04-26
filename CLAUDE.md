# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Core Rule

**Never generate novel content, dialogue, or narrative.** This app is an analysis-only assistant. Every Claude API call in `src/main/ipc.ts` includes a Korean system prompt enforcing this absolute rule. Do not remove or weaken it.

## Commands

```bash
npm run dev       # Start Electron + Vite dev server with hot reload
npm run build     # Build for distribution (outputs to out/)
npm run preview   # Preview production build
```

No lint or test scripts are configured.

## Architecture

This is an Electron app using **electron-vite**. Three processes communicate via IPC:

### Main Process (`src/main/`)
- `index.ts` — Creates BrowserWindow, loads `.env` for `ANTHROPIC_API_KEY`, starts the scheduler
- `ipc.ts` — All `ipcMain.handle()` handlers: filesystem ops (`fs:*`), Claude API calls (`ai:*`), settings (`settings:*`)
- `scheduler.ts` — node-cron job (daily 9 AM) + 5s startup delay, both broadcast `scheduler:run-routine` to the renderer

The Main process is the only process with access to Node.js, the filesystem, and the Anthropic SDK.

### Preload (`src/preload/index.ts`)
Context bridge exposing `window.api` to the renderer. This is the security boundary — renderer code never touches Node directly.

### Renderer (`src/renderer/src/`)
React + Zustand app. All filesystem/AI operations go through `window.api` (which calls `ipcRenderer.invoke`).

**IPC pattern:**
```typescript
// Main: ipcMain.handle('fs:read-doc', async (event, path, file) => { ... })
// Renderer: await window.api.readDoc(path, file)
```

## Key Data Flows

**Workspace on disk:**
```
MyNovel/
├── _metadata.json        # Chapter/subchapter hierarchy (single source of truth)
├── _characters.json      # Character profiles + relationships
├── ch1/sub1_1.md         # Subchapter content (markdown)
├── .analysis/sub1_1.json # Cached per-chapter AI analysis
└── .routine/2024-04-24.json # Daily consistency review reports
```

**ID scheme:** Chapters: `ch{key}`, subchapters: `sub{chKey}_{subKey}`, characters: `char_{timestamp}_{random}`

**Auto-save:** EditorView debounces writes at 1500ms via `window.api.writeDoc()`, then calls `updateLastModified()` to sync `_metadata.json`.

## AI Integration

- Model: `claude-sonnet-4-6`, max 4096 tokens
- All calls are in `src/main/ipc.ts`
- Responses are always expected as pure JSON; parsed with `/\{[\s\S]*\}/` regex
- `ai:analyze-doc` extracts characters, background, world-setting from a chapter
- `ai:run-routine` collects all docs modified on a given date + full story context + character profiles, then asks Claude for inconsistencies, character voice issues, speech style issues, setting violations, and grammar issues

## State Management

Zustand store at `src/renderer/src/store/appStore.ts`. All UI state (active tab, editor content, analysis results, character data, routine reports) lives here. Mutations are synchronous and dispatch immediately.

## Styling

Tailwind CSS with a custom dark theme (VS Code palette) defined in `tailwind.config.js`. Background colors: `#1e1e1e` (primary), `#252526` (secondary), `#2d2d30` (tertiary). Text: `#d4d4d4` primary.

## Environment

Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. The key is loaded by the Main process only and never exposed to the renderer.

## Build & Preload 주의사항

`package.json`에 `"type": "module"`이 설정돼 있어 `.js` 파일이 ESM으로 취급된다. Electron 28은 ESM preload를 지원하지 않으므로 preload는 반드시 `.cjs` 확장자를 사용해야 한다.

- **preload 출력**: `out/preload/index.cjs` (CommonJS)
- **main에서 참조**: `join(__dirname, '../preload/index.cjs')`
- **electron.vite.config.ts**: preload `entryFileNames: '[name].cjs'`, `format: 'cjs'` 설정됨

`npx electron .`로 실행 시 `out/` 디렉터리의 빌드된 파일을 직접 사용한다. 개발 중에는 `npm run dev` 권장.

### dialog.showOpenDialog 주의

Windows에서 폴더/파일 선택 다이얼로그가 앱 뒤에 숨는 문제를 방지하려면 반드시 `mainWindow`를 첫 번째 인자로 전달해야 한다:

```typescript
// 올바른 방법
dialog.showOpenDialog(mainWindow, { properties: ['openDirectory'] })

// 잘못된 방법 (다이얼로그가 뒤에 숨음)
dialog.showOpenDialog({ properties: ['openDirectory'] })
```
