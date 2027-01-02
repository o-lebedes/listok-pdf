import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Minus,
  Maximize,
  Download,
  RotateCw,
  Trash2,
  Copy,
  Undo2,
  Redo2,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  History,
  PanelLeft,
} from "lucide-react";
import type { Session, Page } from "./session";
import type { T } from "./settings";
type PDF = Session["current"]["pdf"];
function Sheet({
  pdf,
  page,
  width,
  thumb = false,
  t,
}: {
  pdf: PDF;
  page: Page;
  width: number;
  thumb?: boolean;
  t: T;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const host = ref.current!;
    let stale = false,
      stop: (() => void) | undefined;
    async function paint() {
      try {
        const source = await pdf.getPage(page.number);
        if (stale) return;
        const rotation = (source.rotate + page.angle) % 360;
        const raw = source.getViewport({ scale: 1, rotation });
        const scale = Math.min(
          (width * Math.min(devicePixelRatio, 2)) / raw.width,
          Math.sqrt(12000000 / (raw.width * raw.height)),
          4096 / Math.max(raw.width, raw.height),
        );
        const viewport = source.getViewport({ scale, rotation });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const task = source.render({ canvas, viewport });
        stop = () => task.cancel();
        await task.promise;
        if (!stale) host.replaceChildren(canvas);
      } catch {
        if (!stale) fail(true);
      }
    }
    fail(false);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          void paint();
        }
      },
      { rootMargin: "150px" },
    );
    if (thumb) observer.observe(host);
    else void paint();
    return () => {
      stale = true;
      observer.disconnect();
      stop?.();
      host.replaceChildren();
    };
  }, [pdf, page, width, thumb]);
  return (
    <>
      <div className="sheet" style={{ width }} ref={ref} />
      {failed && (
        <span>{t("Ошибка отображения страницы", "Page render failed")}</span>
      )}
    </>
  );
}
export default function Editor({ session: s, t }: { session: Session; t: T }) {
  const { current: d, update, move } = s;
  const [side, toggle] = useState(innerWidth > 700);
  const [fit, setFit] = useState(620);
  const whole = d.fitPage;
  const [height, setHeight] = useState(600);
  const [ratio, setRatio] = useState(0.707);
  const currentPage = d.pages[d.at];
  useEffect(() => {
    if (!whole) return;
    let live = true;
    d.pdf
      .getPage(currentPage.number)
      .then((source) => {
        const view = source.getViewport({
          scale: 1,
          rotation: source.rotate + currentPage.angle,
        });
        if (live) setRatio(view.width / view.height);
      })
      .catch(() => {
        if (live) setRatio(0.707);
      });
    return () => {
      live = false;
    };
  }, [whole, currentPage, d.pdf]);
  const zoom = whole ? Math.min(1, (height * ratio) / fit) : d.zoom;
  function changeZoom(value: number) {
    update({ fitPage: false, zoom: Math.max(0.25, Math.min(4, value)) });
  }
  const area = useRef<HTMLDivElement>(null);
  const selected = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const obs = new ResizeObserver(([entry]) => {
      setFit(Math.min(820, Math.max(100, entry.contentRect.width)));
      setHeight(Math.max(60, entry.contentRect.height));
    });
    obs.observe(area.current!);
    return () => obs.disconnect();
  }, []);
  useEffect(() => {
    area.current?.scrollTo(0, 0);
    selected.current?.scrollIntoView({ block: "nearest" });
  }, [d.at, d.pdf, side, whole]);
  const first = d.at === 0,
    last = d.at === d.pages.length - 1,
    clean = d.pages === d.original;
  const actions = [
    ["undo", Undo2, t("Отменить", "Undo"), !d.past.length],
    ["redo", Redo2, t("Повторить", "Redo"), !d.future.length],
    ["left", ArrowLeft, t("Сдвинуть влево", "Move left"), first],
    ["right", ArrowRight, t("Сдвинуть вправо", "Move right"), last],
    ["rotate", RotateCw, t("Повернуть", "Rotate"), false],
    ["duplicate", Copy, t("Дублировать", "Duplicate"), false],
    ["remove", Trash2, t("Удалить страницу", "Delete page"), first && last],
    ["reset", History, t("К оригиналу", "Restore original"), clean],
  ] as const;
  const page = t("Страница", "Page");
  function action([id, Icon, name, disabled]: (typeof actions)[number]) {
    const highlighted =
      s.highlight === id ||
      (s.highlight === "order" && ["left", "right"].includes(id));
    return (
      <button
        key={id}
        title={name}
        aria-label={name}
        disabled={disabled}
        data-action={id}
        className={highlighted ? "accent" : ""}
        onClick={() => move(id)}
      >
        <Icon />
        <span>{name}</span>
      </button>
    );
  }
  return (
    <section className="editor">
      <div className="controls">
        <div className="history-tools">
          <button
            aria-pressed={side}
            title={t("Миниатюры", "Thumbnails")}
            onClick={() => toggle(!side)}
          >
            <PanelLeft />
          </button>
          <i />
          {actions.slice(0, 2).map(action)}
        </div>
        <div className="view-tools">
          <div className="page-nav">
            <button
              title={t("Предыдущая", "Previous")}
              disabled={first}
              onClick={() => update({ at: d.at - 1 })}
            >
              <ChevronLeft />
            </button>
            <span aria-live="polite">
              {d.at + 1} <span>/ {d.pages.length}</span>
            </span>
            <button
              title={t("Следующая", "Next")}
              disabled={last}
              onClick={() => update({ at: d.at + 1 })}
            >
              <ChevronRight />
            </button>
          </div>
          <i />
          <div className="zoom-tools">
            <button
              title={t("Уменьшить", "Zoom out")}
              disabled={zoom <= 0.25}
              onClick={() => changeZoom((Math.ceil(zoom * 4) - 1) / 4)}
            >
              <Minus />
            </button>
            <button
              title={t("По ширине", "Fit width")}
              onClick={() => changeZoom(1)}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              title={t("Увеличить", "Zoom in")}
              disabled={zoom >= 4}
              onClick={() => changeZoom((Math.floor(zoom * 4) + 1) / 4)}
            >
              <Plus />
            </button>
          </div>
          <button
            title={t("Страница целиком", "Fit page")}
            aria-pressed={whole}
            onClick={() => update({ fitPage: !whole })}
          >
            <Maximize />
          </button>
        </div>
        <button
          className="primary"
          title={t("Скачать", "Download")}
          disabled={clean}
          onClick={() => {
            if (
              confirm(
                t(
                  "При сборке копии могут потеряться формы, закладки и цифровые подписи. Продолжить?",
                  "Forms, bookmarks and digital signatures may be lost. Continue?",
                ),
              )
            )
              void s.save();
          }}
        >
          <Download />
          {t("Скачать", "Download")}
        </button>
      </div>
      <div className="desk">
        {side && (
          <aside>
            <div className="rail-title">
              {t("Страницы", "Pages")} <span>{d.pages.length}</span>
            </div>
            <div className="thumbnails">
              {d.pages.map((p, i) => (
                <button
                  aria-label={page + " " + (i + 1)}
                  aria-current={d.at === i}
                  ref={d.at === i ? selected : null}
                  key={i}
                  onClick={() => update({ at: i })}
                >
                  <Sheet thumb pdf={d.pdf} page={p} width={108} t={t} />
                  <span>{i + 1}</span>
                </button>
              ))}
            </div>
          </aside>
        )}
        <div className="viewport" ref={area}>
          <Sheet
            pdf={d.pdf}
            page={d.pages[d.at]}
            width={Math.max(1, Math.floor(fit * zoom))}
            t={t}
          />
        </div>
        <div
          className="toolbar"
          role="group"
          aria-label={t("Действия со страницей", "Page actions")}
        >
          <div className="rail-title">
            {page} {d.at + 1}
          </div>
          {actions.slice(2, 7).map(action)}
          <div className="restore">{action(actions[7])}</div>
        </div>
      </div>
    </section>
  );
}
