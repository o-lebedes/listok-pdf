# Interface

The home page offers file selection, a local processing notice and six available tools. Search the catalog by name, description or category.

## Layout

[Styles](../src/style.css) define the cream hero in light mode and the green hero in dark mode. Locally served Onest supports Cyrillic. The root variable `--scale` sets the interface scale to 95%. PDF zoom is independent.

| Window width | Home grid | Navigation |
| --- | --- | --- |
| 1001 px and above | Three columns | Full |
| 741–1000 px | Two columns | Full |
| 621–740 px | Two columns | Menu |
| Up to 620 px | One column | Menu |

The centered © 2027 SHERUS credit follows the content on the home page and in the catalog, help and tool dialogs. The editor reserves a compact row below the workspace so the credit never covers the PDF.

## Workspace

The editor spans the window. On wide screens the header contains document tabs. History, page navigation, zoom and download controls sit below. Thumbnails on the left and actions on the right scroll independently of the page. Actions move below the document at 1000 px and switch to icons at 740 px.

Fit page accounts for rotation and window size. Pressing the button again restores the previous zoom. Each document remembers its own setting.

## Interaction

- The opening dialog shows a logo, stage, percentage, progress bar and current file number for batches. Press Escape or Cancel to stop.
- Hovering over a tool card matches its title and border to the icon color. At rest, only the icon carries the accent.
- A green background groups the active file name and its close button. Switching tabs preserves each document's history.
- Hovering over or focusing the file picker lifts a sheet from the folder.
- The [mascot](../src/Mascot.tsx) blinks and moves its sprout and shoes. SVG paths align with the 1490 × 1056 [artwork](../public/listok-paper.webp). Reduced motion disables animations.

[Home](images/home.png) · [Editor](images/editor.png)
