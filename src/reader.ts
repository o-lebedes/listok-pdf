import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

export class ReaderError extends Error {}

// Load PDF.js and start a dedicated worker for the document in parallel.
function startReader() {
  const port = new Worker(workerUrl, { type: "module" });
  const ready = new Promise<void>((resolve, reject) => {
    port.onmessage = () => resolve();
    port.onerror = () => reject(new ReaderError());
  });
  const module = import("./pdf");
  const result = Promise.all([module, ready]).then(([pdf]) => {
    port.onmessage = port.onerror = null;
    const worker = pdf.PDFWorker.create({ port });
    return {
      read: (data: ArrayBuffer) => pdf.readPDF(data, worker),
      close() {
        worker.destroy();
        port.terminate();
      },
    };
  });
  const reader = { first: Promise.race([module, ready]), result };
  void reader.first.catch(() => {});
  void result.catch(() => {
    port.terminate();
    if (spare === reader) spare = undefined;
  });
  return reader;
}
let spare: ReturnType<typeof startReader> | undefined;
export function prepareReader() {
  return (spare ??= startReader());
}

export async function acquireReader(
  signal: AbortSignal,
  onFirstReady: () => void,
) {
  try {
    const reader = prepareReader();
    const aborted = new Promise<never>((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
    });
    await Promise.race([reader.first, aborted]);
    onFirstReady();
    const engine = await Promise.race([reader.result, aborted]);
    signal.throwIfAborted();
    spare = undefined;
    return engine;
  } catch {
    signal.throwIfAborted();
    throw new ReaderError();
  }
}
