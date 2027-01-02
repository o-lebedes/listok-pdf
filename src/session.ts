import { useRef, useState, useEffect } from "react";
import type { T } from "./settings";
import { loadFile, download } from "./files";
import { ReaderError } from "./reader";
export type Page = { number: number; angle: number };
type Snapshot = { pages: Page[]; at: number };
type Doc = Awaited<ReturnType<typeof loadFile>> &
  Snapshot & {
    past: Snapshot[];
    future: Snapshot[];
    original: Page[];
    zoom: number;
    fitPage: boolean;
  };
export function useSession(t: T) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [active, select] = useState(0);
  const current = docs[active];
  const [error, setError] = useState("");
  const [percent, setPercent] = useState<number | null>(null);
  const [busy, setBusy] = useState("");
  const [highlight, focusTool] = useState("");
  const pending = useRef<AbortController | null>(null);
  const dirty = docs.some((d) => d.pages !== d.original);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function update(change: Partial<Doc>) {
    setDocs((prev) =>
      prev.map((doc, i) => (i === active ? { ...doc, ...change } : doc)),
    );
  }
  function move(action: string) {
    focusTool("");
    const { pages, at, past, future, original } = current;
    const snap = { pages, at };
    if (action === "undo" && past.length)
      return update({
        ...past.at(-1),
        past: past.slice(0, -1),
        future: [snap, ...future],
      });
    if (action === "redo" && future.length)
      return update({
        ...future[0],
        past: [...past, snap],
        future: future.slice(1),
      });
    const next = pages.slice();
    let pos = at;
    switch (action) {
      case "reset":
        return update({
          pages: original,
          at: 0,
          past: [...past, snap],
          future: [],
        });
      case "remove":
        if (next.length === 1) return;
        next.splice(at, 1);
        pos = Math.min(at, next.length - 1);
        break;
      case "duplicate":
        next.splice(++pos, 0, pages[at]);
        break;
      case "rotate":
        next[at] = { ...pages[at], angle: (pages[at].angle + 90) % 360 };
        break;
      case "left":
      case "right":
        pos += action === "left" ? -1 : 1;
        if (!next[pos]) return;
        next.splice(pos, 0, ...next.splice(at, 1));
        break;
      default:
        return;
    }
    update({ pages: next, at: pos, past: [...past, snap], future: [] });
  }
  async function run(work: (s: AbortSignal) => Promise<void>, saving = false) {
    if (pending.current) return;
    const controller = (pending.current = new AbortController());
    setPercent(saving ? null : 0);
    setBusy(
      saving
        ? t("Сохраняем PDF…", "Saving PDF…")
        : t("Готовим редактор", "Preparing editor"),
    );
    setError("");
    try {
      await work(controller.signal);
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          e instanceof ReaderError
            ? t(
                "Не удалось загрузить редактор. Проверьте подключение и обновите страницу.",
                "Could not load the editor. Check your connection and reload.",
              )
            : e instanceof RangeError
              ? t("Недостаточно памяти", "Insufficient memory")
              : saving
                ? t(
                    "Не удалось собрать PDF. Проверьте файл и доступную память.",
                    "Cannot export. Check the file and memory.",
                  )
                : t(
                    "Не удалось открыть PDF. Проверьте формат, целостность и защиту паролем.",
                    "Cannot open PDF. Check format, integrity and password protection.",
                  ),
        );
    } finally {
      pending.current = null;
      setBusy("");
    }
  }
  function open(files: File[]) {
    return run(async (signal) => {
      const batch: Doc[] = [];
      try {
        for (const file of files) {
          const loaded = await loadFile(file, signal, (stage, fraction) => {
            if (signal.aborted) return;
            const labels = [
              t("Готовим редактор", "Preparing editor"),
              t("Читаем PDF", "Reading PDF"),
              t("Открываем PDF", "Opening PDF"),
              t("Готовим страницу", "Preparing page"),
            ];
            const count =
              files.length > 1 ? ` · ${batch.length + 1}/${files.length}` : "";
            setBusy(labels[stage] + count);
            setPercent(
              Math.floor(
                (100 * (batch.length + (stage + fraction) / labels.length)) /
                  files.length,
              ),
            );
          });
          const pages = Array.from({ length: loaded.pdf.numPages }, (_, i) => ({
            number: i + 1,
            angle: 0,
          }));
          batch.push({
            ...loaded,
            pages,
            original: pages,
            at: 0,
            past: [],
            future: [],
            zoom: 1,
            fitPage: false,
          });
          signal.throwIfAborted();
        }
        setDocs([...docs, ...batch]);
        select(docs.length);
      } catch (e) {
        batch.forEach((d) => d.dispose());
        throw e;
      }
    });
  }
  function closeAll() {
    if (
      dirty &&
      !confirm(
        t(
          "Вернуться на главную и закрыть все документы? Несохранённые изменения будут потеряны.",
          "Return home and close all documents? Unsaved changes will be lost.",
        ),
      )
    )
      return false;
    docs.forEach((doc) => doc.dispose());
    setDocs([]);
    select(0);
    focusTool("");
    setError("");
    return true;
  }
  function close() {
    if (
      current.pages !== current.original &&
      !confirm(
        t(
          "Закрыть документ и сбросить изменения в этой вкладке?",
          "Close document and discard session changes?",
        ),
      )
    )
      return;
    current.dispose();
    setDocs(docs.filter((d) => d !== current));
    select(Math.max(0, active - 1));
    setError("");
  }
  return {
    docs,
    current,
    active,
    select,
    move,
    update,
    close,
    closeAll,
    open,
    busy,
    percent,
    error,
    setError,
    highlight,
    focusTool,
    cancel: () => pending.current?.abort(),
    save: () => run((s) => download(current.file, current.pages, s), true),
  };
}
export type Session = ReturnType<typeof useSession>;
