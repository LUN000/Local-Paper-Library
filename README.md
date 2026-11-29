# Paper Library — Local Research Workspace

## Folder-based library
Place papers and notes inside `Research/`. Every subfolder is shown as a collapsible category in the sidebar. Nested folders are represented as paths (for example `IQA / Noise`). PDFs are paired with notes of the same base filename within the same folder only.

Supported files: PDF, TXT, MD, MARKDOWN, DOCX.

## Launch
Run `Run_Paper_Library.bat` to start the bundled local server, then open http://127.0.0.1:8765. This version currently uses Python 3 for its local server launcher. A PowerShell-based no-Python launcher can be added separately if required.

## Notes
Markdown and LaTeX preview use CDN-hosted libraries, so preview rendering requires internet access. Editing is non-destructive; download edited notes as Markdown.

## v1.5 Reading layout
- Markdown/TXT notes open in Preview by default; use Edit to modify and download.
- Compact 220px desktop navigation; collapse it via the top toolbar for full-width reading.
- PDF and Notes tabs each use the full remaining workspace. Optional Split view supports a 30–70% PDF width slider on desktop; on narrow mobile screens panels stack vertically.
- Switching papers retains the current reading tab (note-only items open Notes), while Markdown starts in Preview for each paper.

## v1.6 Markdown images
Use image paths relative to the Markdown note, e.g. `![Chart](images/chart.png)` or `![Chart](../shared/chart.png)`. Keep the images inside Research (or the selected folder). PNG, JPEG, GIF, WebP, SVG and other browser-supported formats can be displayed. URLs using HTTP(S) and Markdown data-image URLs are also supported, subject to browser and sanitizer restrictions. When selecting individual files, select the image files as well; relative subfolder paths require opening the entire folder. Absolute Windows paths and `file://` URLs are not supported. Images are not listed as papers. No server changes are required.

## v1.7 Compact reading header
Removed the redundant paper title/type header to increase reading height in PDF, Notes and Split views. The current filename remains in the top breadcrumb and the open-PDF action is now in the tab bar.
