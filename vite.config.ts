import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
const pdfNotice =
  "/*! PDF.js © 2024 Mozilla Foundation, Apache-2.0. Bundled and minified by SHERUS. See vendor/NOTICES.txt. */\n";

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    tailwind(),
    {
      name: "pdf-copyright",
      apply: "build",
      enforce: "post",
      augmentChunkHash(chunk) {
        return chunk.name === "pdf" ? pdfNotice : "";
      },
      generateBundle(_, bundle) {
        const assets = Object.keys(bundle).filter((path) =>
          path.startsWith("assets/"),
        );
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: readFileSync("scripts/sw.js", "utf8").replace(
            "ASSET_PATHS",
            JSON.stringify(assets),
          ),
        });
        for (const chunk of Object.values(bundle)) {
          if (chunk.type === "chunk" && chunk.name === "pdf") {
            chunk.code = pdfNotice + chunk.code;
          }
        }
      },
    },
  ],
  worker: {
    format: "es",
    rolldownOptions: {
      output: {
        banner:
          "/*! Bundled by SHERUS. Adobe AFM metrics converted to compressed JSON by @pdf-lib/standard-fonts. PDF.js stream code ported to TypeScript by pdf-lib. See vendor/Adobe-AFM.txt and vendor/NOTICES.txt. */",
      },
    },
  },
});
