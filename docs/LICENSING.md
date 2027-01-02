# Licensing and attribution

SHERUS is the author of Listok.pdf. The [SHERUS terms](../LICENSE) cover the project's own code and assets. Third-party components retain their respective rights and licenses.

Open **How it works → Licenses and copyright** to read the local `vendor/NOTICES.txt` file with attribution and license texts. Publish the complete `dist` directory including `vendor`.

## Distributed components

| Component | License and use |
| --- | --- |
| React, React DOM, Scheduler, Tailwind CSS | MIT. Interface and styles |
| [Lucide](https://lucide.dev/license) and Feather icons | ISC and MIT |
| [Onest](https://github.com/google/fonts/tree/main/ofl/onest) | SIL OFL 1.1. Local WOFF2 interface fonts from Fontsource |
| [PDF.js](https://github.com/mozilla/pdf.js) | Apache-2.0. Document rendering |
| CMaps, Foxit, ICC | Adobe and PDFium terms, CC0 for the color profile |
| JBIG2, OpenJPEG, qcms, QuickJS and PDF.js wrappers | BSD, MIT and Apache-2.0. Notices in `vendor/wasm` |
| Liberation Sans 2.1.5 | SIL OFL 1.1. Four styles for PDF rendering |
| [pdf-lib](https://github.com/Hopding/pdf-lib), @pdf-lib/upng, @pdf-lib/standard-fonts | MIT. PDF export, image processing and font metrics |
| PDFKit, base64-arraybuffer, afm | MIT. Embedded code notices in NOTICES |
| PDF.js and XPDF streams in pdf-lib | Apache-2.0. Mozilla Foundation and Glyph & Cog attribution |
| pako, tslib | MIT and Zlib for pako, 0BSD for tslib |
| Vite and Rolldown | MIT. Build tools and runtime helpers |

## Fonts and metrics

The four [Liberation Sans files](../third-party/liberation/) come unchanged from [Debian fonts-liberation2 2.1.5-1](https://deb.debian.org/debian/pool/main/f/fonts-liberation2/fonts-liberation2_2.1.5-1_all.deb). Package SHA-256 is `35ffaa54f117e633e89a5da89af235a073b34dbe582726fbf6989568f7fd9bda`. The [license file](../third-party/liberation/LICENSE.txt) preserves the relevant section of the [Debian copyright file](https://metadata.ftp-master.debian.org/changelogs/main/f/fonts-liberation2/fonts-liberation2_2.1.5-1_copyright). The build copies only Foxit fonts and their license from the PDF.js standard font directory.

[Adobe AFM terms](../third-party/Adobe-AFM.txt) are unchanged from the [Matplotlib distribution](https://raw.githubusercontent.com/matplotlib/matplotlib/main/lib/matplotlib/mpl-data/fonts/pdfcorefonts/readme.txt). @pdf-lib/standard-fonts converts metrics for the 14 standard PDF fonts to compressed JSON tables. The build extracts their original notices into NOTICES and records the conversion in the export worker.

## Dependency updates

1. Review the license, bundled data, lockfile changes and code that reaches browsers.
2. Update [the asset script](../scripts/assets.mjs) and supporting files. Update [checksums](../scripts/checksums.json) only after review. Hash the lockfile with LF line endings and other files as raw bytes.
3. Run `npm ci`, `npm run build` and the browser tests. Missing notices, mismatched hashes or extra vendor files fail the build. Run `npm run check:licenses` to check an existing build.

Automated checks verify the files. Review new license terms separately.
