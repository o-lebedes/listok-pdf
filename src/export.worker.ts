import { PDFDocument, degrees } from "pdf-lib";
import type { Page } from "./session";
self.onmessage = async ({ data }: { data: { file: File; pages: Page[] } }) => {
  try {
    const src = await PDFDocument.load(await data.file.arrayBuffer(), {
      updateMetadata: false,
    });
    const out = await PDFDocument.create();
    for (const page of data.pages) {
      const [copy] = await out.copyPages(src, [page.number - 1]);
      copy.setRotation(degrees((copy.getRotation().angle + page.angle) % 360));
      out.addPage(copy);
    }
    const bytes = await out.save();
    self.postMessage(
      new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
    );
  } catch {
    self.postMessage(null);
  }
};
