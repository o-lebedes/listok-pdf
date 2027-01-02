import type { Page } from "./session";
import { acquireReader } from "./reader";

function readBytes(
  file: File,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    const abort = () => reader.abort();
    signal.addEventListener("abort", abort, { once: true });
    reader.onloadend = () => signal.removeEventListener("abort", abort);
    reader.onabort = () => reject(signal.reason);
    reader.onerror = () => reject(reader.error);
    reader.onprogress = (e) => progress(e.loaded / file.size);
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.readAsArrayBuffer(file);
  });
}

export async function loadFile(
  file: File,
  signal: AbortSignal,
  progress: (stage: 0 | 1 | 2 | 3, fraction: number) => void,
) {
  if (!file.size || !(await file.slice(0, 1024).text()).includes("%PDF-"))
    throw Error("format");
  signal.throwIfAborted();
  progress(0, 0);
  const engine = await acquireReader(signal, () => progress(0, 0.5));
  let task: ReturnType<typeof engine.read> | undefined;
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (task)
      void task
        .destroy()
        .catch(() => {})
        .finally(engine.close);
    else engine.close();
  };
  try {
    signal.throwIfAborted();
    progress(1, 0);
    const data = await readBytes(file, signal, (n) => progress(1, n));
    signal.throwIfAborted();
    progress(2, 0);
    task = engine.read(data);
    signal.addEventListener("abort", dispose);
    const pdf = await task.promise;
    if (!pdf.numPages) throw Error("empty");
    progress(3, 0);
    await pdf.getPage(1);
    signal.throwIfAborted();
    progress(3, 1);
    return { pdf, file, dispose };
  } catch (error) {
    dispose();
    throw error;
  } finally {
    signal.removeEventListener("abort", dispose);
  }
}
export async function download(file: File, pages: Page[], signal: AbortSignal) {
  const worker = new Worker(new URL("./export.worker.ts", import.meta.url), {
    type: "module",
  });
  try {
    const blob = await new Promise<Blob>((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
      worker.onerror = (e) => {
        e.preventDefault();
        reject(Error("export"));
      };
      worker.onmessage = (e) =>
        e.data ? resolve(e.data) : reject(Error("export"));
      worker.postMessage({ file, pages });
    });
    signal.throwIfAborted();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = file.name.replace(/\.pdf$/i, "") + " — Листок.pdf";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  } finally {
    worker.terminate();
  }
}
