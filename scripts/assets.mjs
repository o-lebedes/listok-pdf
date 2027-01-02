import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { inflateSync } from "node:zlib";

const check = process.argv.includes("--check");
const text = (file) => readFileSync(file, "utf8");
const json = (file) => JSON.parse(text(file));
const sha = (data) => createHash("sha256").update(data).digest("hex");
const lock = json("package-lock.json").packages;
const reviewed = json("scripts/checksums.json");
const assets = new Map();
const notices = [
  text("LICENSE").trim(),
  "Сторонние компоненты / Third-party notices",
];

function add(path, data, title) {
  assert(data.length > 0, path);
  assets.set(path, Buffer.from(data));
  if (title) notices.push(title + "\n\n" + data.toString().trim());
}

for (const [path, hash] of Object.entries(reviewed)) {
  const data =
    path === "package-lock.json"
      ? text(path).replaceAll("\r\n", "\n")
      : readFileSync(path);
  assert.equal(sha(data), hash, "Review the licenses and source of " + path);
}

const licenses = {
  "@fontsource-variable/onest": "LICENSE",
  "lucide-react": "LICENSE",
  react: "LICENSE",
  "react-dom": "LICENSE",
  scheduler: "LICENSE",
  "pdfjs-dist": "LICENSE",
  "pdf-lib": "LICENSE.md",
  "@pdf-lib/standard-fonts": "LICENSE.md",
  "@pdf-lib/upng": "LICENSE",
  pako: "LICENSE",
  tslib: "LICENSE.txt",
  tailwindcss: "LICENSE",
  vite: "LICENSE.md",
  rolldown: "LICENSE",
};

for (const name of Object.keys(json("package.json").dependencies)) {
  assert(Object.hasOwn(licenses, name), "Add the license for " + name);
}
for (const [name, file] of Object.entries(licenses)) {
  const dir = "node_modules/" + name;
  const { version, license } = json(dir + "/package.json");
  assert.equal(lock[dir].version, version, name);
  assert.equal(lock[dir].license, license, name);
  let data = text(dir + "/" + file);
  if (name === "vite")
    data = data.split("# Licenses of bundled dependencies")[0];
  add(
    name.replace("/", "-") + ".txt",
    data,
    name + " " + version + " · " + license,
  );
}

const pdf = "node_modules/pdfjs-dist/";
for (const dir of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
  for (const name of readdirSync(pdf + dir).sort()) {
    // Only copy Foxit fonts from PDF.js. The four TTF files ship separately.
    if (
      dir === "standard_fonts" &&
      !/^(Foxit.*\.pfb|LICENSE_FOXIT)$/.test(name)
    )
      continue;
    const file = dir + "/" + name;
    add(
      file,
      readFileSync(pdf + file),
      name.startsWith("LICENSE") ? file : null,
    );
  }
}
for (const file of [
  "cmaps/LICENSE",
  "iccs/LICENSE",
  "standard_fonts/LICENSE_FOXIT",
  ...["JBIG2", "OPENJPEG", "QCMS", "QUICKJS"].flatMap((name) => [
    "wasm/LICENSE_" + name,
    "wasm/LICENSE_PDFJS_" + name,
  ]),
]) {
  assert(assets.has(file), file);
}
for (const face of ["Regular", "Italic", "Bold", "BoldItalic"]) {
  const file = "LiberationSans-" + face + ".ttf";
  const source = "third-party/liberation/" + file;
  assert(reviewed[source], source);
  add("standard_fonts/" + file, readFileSync(source));
}
add(
  "standard_fonts/LICENSE_LIBERATION",
  readFileSync("third-party/liberation/LICENSE.txt"),
  "Liberation Sans 2.1.5 · SIL OFL 1.1",
);

const metrics = "node_modules/@pdf-lib/standard-fonts/es/";
const tables = readdirSync(metrics)
  .filter((f) => f.endsWith(".compressed.json") && !f.startsWith("all-"))
  .sort();
assert.equal(tables.length, 14);
const credits = tables.map((file) => {
  const data = JSON.parse(
    inflateSync(Buffer.from(json(metrics + file), "base64")),
  );
  assert(data.Notice?.includes("Adobe"), file);
  return data.FontName + " — " + data.Notice;
});
notices.push(
  "Adobe AFM · Metrics converted to compressed JSON by @pdf-lib/standard-fonts.\n" +
    credits.join("\n"),
);
add(
  "Adobe-AFM.txt",
  readFileSync("third-party/Adobe-AFM.txt"),
  "Adobe · Original readme",
);

const mit = text("node_modules/pdf-lib/LICENSE.md");
assert(mit.includes("Permission is hereby granted"));
notices.push(
  [
    "PDFKit svgPath · Copyright (c) 2014 Devon Govett. Adapted for pdf-lib and TypeScript by Jeremy Messenger.",
    "base64-arraybuffer · Copyright (c) 2012 Niklas von Hertzen",
    "afm · Copyright 2015–2018 Christopher Brown",
    "MIT License",
    mit.slice(mit.indexOf("Permission is hereby granted")),
  ].join("\n"),
);
notices.push(
  "Apache-2.0 · PDF.js · Copyright 2024 Mozilla Foundation. Bundled and minified by SHERUS.\n" +
    "pdf-lib stream ports from PDF.js · Copyright 2012 Mozilla Foundation.\n" +
    "FlateStream from XPDF · Copyright 1996-2003 Glyph & Cog, LLC. Ported to JavaScript and TypeScript.",
);
const zlib = text("node_modules/pako/lib/zlib/deflate.js").match(
  /\/\/ \(C\) 1995[\s\S]*?any source distribution\./,
);
assert(zlib, "Check the zlib license in pako");
notices.push("pako · Zlib\n" + zlib[0]);
add(
  "NOTICES.txt",
  notices.join("\n\n────────────────────────────────────\n\n") + "\n",
);

if (check) {
  const files = readdirSync("dist/vendor", {
    recursive: true,
    withFileTypes: true,
  }).filter((entry) => entry.isFile());
  assert.equal(
    files.length,
    assets.size,
    "Unexpected or missing files in dist/vendor",
  );
  for (const [file, data] of assets) {
    assert.equal(sha(readFileSync("dist/vendor/" + file)), sha(data), file);
  }
  const chunks = readdirSync("dist/assets");
  const chunk = (prefix) =>
    text(
      "dist/assets/" +
        chunks.find((name) => name.startsWith(prefix) && name.endsWith(".js")),
    );
  assert(chunk("export.worker-").includes("Adobe AFM metrics converted"));
  assert(chunk("pdf-").includes("PDF.js © 2024 Mozilla Foundation"));
  assert(chunk("index-").includes("vendor/NOTICES.txt"));
  console.log(
    "Verified licenses, notices and site assets (" +
      assets.size +
      " files).",
  );
} else {
  for (const [file, data] of assets) {
    const dest = "public/vendor/" + file;
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, data);
  }
}
