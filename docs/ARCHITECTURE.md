# Architecture

Listok.pdf is a static React and TypeScript application. The browser reads, renders and exports PDFs locally.

## Interface

- [main.tsx](../src/main.tsx) handles file selection, drag and drop, navigation and dialogs. The routes `#tools`, `#help` and `#tool/<id>` work without server routing. File names stay out of URLs.
- [settings.ts](../src/settings.ts) writes only `theme` and `language` to localStorage. The app also works when storage is unavailable.
- [tools.ts](../src/tools.ts) lists tool names, categories, icons and availability. The home page shows tools marked `ready`. The catalog also lists planned tools.

## Startup and caching

The main bundle includes the editor interface. Once the home page appears, [reader.ts](../src/reader.ts) starts a worker and loads the PDF.js API in parallel. The first document uses this worker. Each subsequent document gets its own. Canceling a wait allows the next attempt to reuse the background preparation.

Files contribute equally to opening progress. Each file has four equally weighted stages. The first tracks the two PDF.js components, the second tracks bytes read by FileReader, and the last two track parsing and retrieving the first page. Percentages do not predict the time remaining.

In production the [service worker](../scripts/sw.js) caches only GET requests for hashed files in the build's `assets/` list. It stores resources as they are requested after activation and removes outdated entries on activation of a new build. HTML, documents, file names and exports stay out of this cache. If the cache is unavailable, the app uses the network.

## Document lifecycle

1. [files.ts](../src/files.ts) checks the PDF signature and reads the file into memory. [pdf.ts](../src/pdf.ts) starts a PDF.js loading task. A failure discards the entire new batch.
2. [session.ts](../src/session.ts) keeps the active tab and a separate history per document. Each page references a source page number and an additional rotation. History entries capture page order and selection.
3. [Editor.tsx](../src/Editor.tsx) renders the page and visible thumbnails on canvases with bounded resolution. It cancels obsolete render tasks when the view changes.
4. [export.worker.ts](../src/export.worker.ts) uses pdf-lib to copy pages and apply rotations. Downloads use a temporary Blob URL. Canceling the export terminates the worker.
5. Closing a tab releases its PDF.js task. Clicking the logo closes all documents after prompting for unsaved changes.

Source data, canvases, history and export copies consume memory. Sessions have no persistent document storage or recovery.

## Build and verification

[Asset preparation](../scripts/assets.mjs) copies fonts, CMaps, ICC profiles, WASM and [notices](LICENSING.md). Vite produces static files. The content security policy in [index.html](../index.html) restricts connections to the current origin. [Browser tests](../tests/browser.mjs) cover the interface, page operations, network requests and exported PDFs.
