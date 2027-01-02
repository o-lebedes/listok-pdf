import { getDocument, PDFWorker } from "pdfjs-dist";
export { PDFWorker };
const root = new URL("./vendor/", document.baseURI).href;
export function readPDF(data: ArrayBuffer, worker: PDFWorker) {
  return getDocument({
    data,
    worker,
    cMapUrl: root + "cmaps/",
    cMapPacked: true,
    standardFontDataUrl: root + "standard_fonts/",
    wasmUrl: root + "wasm/",
    iccUrl: root + "iccs/",
    useSystemFonts: false,
    enableXfa: false,
    stopAtErrors: true,
  });
}
