import { createRoot } from "react-dom/client";
import { type CSSProperties, useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  Plus,
  LockKeyhole,
  ArrowUpRight,
  Moon,
  Sun,
  Menu,
  X,
  Search,
  Check,
  Upload,
} from "lucide-react";
import { Mascot } from "./Mascot";
import { useSettings, type T } from "./settings";
import { registry, type Tool } from "./tools";
import { useSession, type Session } from "./session";
import "./style.css";
import Editor from "./Editor";
import { prepareReader } from "./reader";
function DocumentTabs({ s, pick, t }: { s: Session; pick: () => void; t: T }) {
  const d = s.current;
  const activeTab = useRef<HTMLDivElement>(null);
  useEffect(() => {
    activeTab.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [d.pdf]);
  return (
    <div className="tabs">
      <button title={t("Открыть ещё", "Open more")} onClick={pick}>
        <Plus />
      </button>
      {s.docs.map((doc, i) => (
        <div
          className="document-tab"
          key={i}
          ref={i === s.active ? activeTab : null}
        >
          <button aria-pressed={i === s.active} onClick={() => s.select(i)}>
            {doc.pages !== doc.original ? "• " : ""}
            {doc.file.name}
          </button>
          {i === s.active && (
            <button
              className="close-tab"
              title={t("Закрыть документ", "Close document")}
              aria-label={
                t("Закрыть документ ", "Close document ") + doc.file.name
              }
              onClick={s.close}
            >
              <X />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function showProgress(panel: HTMLDialogElement | null) {
  panel?.showModal();
}
function Copyright() {
  return (
    <footer className="copyright">
      © 2027 <strong>SHERUS</strong>
    </footer>
  );
}

function App() {
  const { t, dark, setDark, en, setEn } = useSettings();
  const session = useSession(t);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        prepareReader();
      } catch {
        // Retry on file selection and report any error then.
      }
      if (import.meta.env.PROD && "serviceWorker" in navigator) {
        void navigator.serviceWorker.register("./sw.js").catch(() => {});
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const { current, busy, error, setError } = session;
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [menu, setMenu] = useState("");
  const [drag, setDrag] = useState(false);
  const [query, setQuery] = useState("");
  const [route, setRoute] = useState(location.hash);
  const tools = registry(t);
  const tool = tools.find((x) => x.route === route);
  const catalog = route === "#tools",
    help = route === "#help";
  const modal = !!(tool || catalog || help);
  const all = t("Все инструменты", "All tools"),
    how = t("Как это работает", "How it works"),
    choose = t("Выбрать файл", "Choose file"),
    close = t("Закрыть", "Close"),
    soon = t("В разработке", "In development");
  function go(hash = "") {
    location.hash = hash;
    setMenu("");
  }
  function pick() {
    input.current?.click();
  }
  function open(files: FileList | null) {
    setDrag(false);
    if (files?.length && !busy) {
      go();
      void session.open(Array.from(files));
    }
  }
  useEffect(() => {
    function change() {
      setRoute(location.hash);
      setQuery("");
      setMenu("");
    }
    function outside(e: Event) {
      if (!(e.target as Element).closest("header")) setMenu("");
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") setMenu("");
    }
    window.addEventListener("hashchange", change);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("hashchange", change);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  function card(item: Tool, small = false) {
    return (
      <button
        className="card"
        key={item.id}
        style={{ "--accent": item.color } as CSSProperties}
        onClick={() => go(item.route)}
      >
        {item.id === "word" ? <span className="word">W</span> : <item.Icon />}
        <span>
          {item.title}
          {small && <small>{item.ready ? item.description : soon}</small>}
        </span>
      </button>
    );
  }
  const filtered = tools.filter((x) =>
    [x.title, x.category, x.description]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const links = (
    <>
      <button onClick={() => go("#tools")}>
        {all} <ChevronDown />
      </button>
      <button onClick={() => go("#help")}>{how}</button>
    </>
  );
  return (
    <div
      className={"app " + (current ? "working" : "")}
      onDragOver={(e) => {
        e.preventDefault();
        if (!busy && !modal) setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (!modal) open(e.dataTransfer.files);
      }}
    >
      <input
        ref={input}
        hidden
        type="file"
        accept=".pdf,application/pdf"
        multiple
        onChange={(e) => {
          open(e.target.files);
          e.target.value = "";
        }}
      />
      <header>
        <div className="bar">
          <button
            className="brand"
            onClick={() => {
              if (session.closeAll()) go();
            }}
          >
            <img alt="" src="./leaf.svg" />
            Листок.pdf
          </button>
          {current && <DocumentTabs s={session} pick={pick} t={t} />}
          <nav>{links}</nav>
          <button
            aria-label={t("Сменить тему", "Toggle theme")}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <span className="line" />
          <button
            onClick={() => setMenu(menu === "lang" ? "" : "lang")}
            aria-expanded={menu === "lang"}
          >
            {en ? "EN" : "RU"}
            <ChevronDown />
          </button>
          <button
            className="mobile"
            aria-label={t("Меню", "Menu")}
            onClick={() => setMenu(menu === "nav" ? "" : "nav")}
          >
            <Menu />
          </button>
        </div>
        {menu && (
          <div className="popover">
            {menu === "nav"
              ? links
              : [false, true].map((v) => (
                  <button
                    key={String(v)}
                    onClick={() => {
                      setEn(v);
                      setMenu("");
                    }}
                  >
                    {v ? "English" : "Русский"}
                    {en === v && <Check />}
                  </button>
                ))}
          </div>
        )}
      </header>
      {current ? (
        <Editor session={session} t={t} />
      ) : (
        <main>
          <section className="hero">
            <div className="intro">
              <h1>
                {t("Что сделаем", "What shall we do")} <br />
                {t("с ", "with ")}
                <strong>PDF</strong>?
              </h1>
              <div className="action">
                <button className="primary" onClick={pick}>
                  <svg
                    className="folder"
                    viewBox="0 0 40 34"
                    aria-hidden="true"
                  >
                    <path
                      fill="#e8a838"
                      d="M2 8a4 4 0 0 1 4-4h8l5 5h13a3 3 0 0 1 3 3v15a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z"
                    />
                    <g className="folder-sheet">
                      <rect
                        x="8"
                        y="5"
                        width="23"
                        height="22"
                        rx="2"
                        fill="#fffdf2"
                      />
                      <path
                        d="M13 10h12m-12 4h8"
                        stroke="#b2c9b6"
                        strokeLinecap="round"
                      />
                    </g>
                    <path
                      fill="#ffda70"
                      d="M3 29 7 16q.6-2 3-2h26q3 0 2 3l-4 11q-1 3-4 3H6q-2 0-3-2Z"
                    />
                  </svg>
                  <span>{choose}</span>
                </button>
                <span>{t("или перетащите сюда", "or drop it here")}</span>
              </div>
              <p>
                <LockKeyhole />
                {t("Файлы остаются на устройстве", "Files stay on your device")}
              </p>
            </div>
            <svg
              className="doodles"
              viewBox="0 0 500 360"
              fill="none"
              aria-hidden="true"
            >
              <path d="M126 94l-23 -18m38 4 -7 -26m-19 58 -29 -3M403 126q8 22 23 21 -19 5 -21 24 -6 -20 -21 -22 17 -5 19 -23Z" />
            </svg>
            <Mascot t={t} />
          </section>
          <section className="popular">
            <div className="heading">
              <h2>{t("Работа со страницами", "Page tools")}</h2>
              <button onClick={() => go("#tools")}>
                {all}
                <ArrowUpRight />
              </button>
            </div>
            <div className="cards">
              {tools.filter((x) => x.ready).map((x) => card(x))}
            </div>
          </section>
        </main>
      )}
      <Copyright />
      <dialog
        ref={dialog}
        onCancel={() => go()}
        onClick={(e) => {
          if (e.target === dialog.current) go();
        }}
        className={catalog ? "wide" : ""}
      >
        <div className="inside" key={route}>
          <div className="heading">
            <h2>{catalog ? all : help ? how : tool?.title}</h2>
            <button aria-label={close} onClick={() => go()}>
              <X />
            </button>
          </div>
          {catalog ? (
            <>
              <label className="search">
                <Search />
                <input
                  autoFocus
                  placeholder={t("Найти инструмент", "Search tools")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              {!filtered.length && (
                <p>{t("Ничего не найдено", "No results")}</p>
              )}
              {Array.from(new Set(filtered.map((x) => x.category))).map(
                (name) => (
                  <section key={name}>
                    <h3>{name}</h3>
                    <div className="cards">
                      {filtered
                        .filter((x) => x.category === name)
                        .map((x) => card(x, true))}
                    </div>
                  </section>
                ),
              )}
            </>
          ) : help ? (
            <>
              <ol>
                <li>
                  {t(
                    "Выберите один или несколько PDF либо перетащите их в окно.",
                    "Choose or drop one or more PDF files.",
                  )}
                </li>
                <li>
                  {t(
                    "Выберите страницу. Поверните, переместите, продублируйте или удалите её на панели редактора.",
                    "Select a page to rotate, move, duplicate or delete it in the editor.",
                  )}
                </li>
                <li>
                  {t(
                    "Скачайте результат до обновления страницы. Файлы хранятся только в памяти вкладки.",
                    "Download before refreshing. Files stay in tab memory only.",
                  )}
                </li>
              </ol>
              <a
                className="back inline-block"
                href="./vendor/NOTICES.txt"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("Лицензии и авторские права", "Licenses and copyright")}
              </a>
            </>
          ) : (
            tool && (
              <>
                <p>
                  {tool.ready
                    ? tool.description
                    : soon +
                      ". " +
                      t(
                        "Этот инструмент пока недоступен.",
                        "This tool is currently unavailable.",
                      )}
                </p>
                {tool.ready && (
                  <button
                    className="primary"
                    onClick={() => {
                      go();
                      session.focusTool(tool.id);
                      if (!current) pick();
                    }}
                  >
                    {current ? t("Перейти в редактор", "Open editor") : choose}
                  </button>
                )}
                <button className="back" onClick={() => go("#tools")}>
                  {all} <ArrowUpRight />
                </button>
              </>
            )
          )}
          <Copyright />
        </div>
      </dialog>
      {drag && (
        <div className="overlay drop">
          <Upload />
          {t("Отпустите, чтобы открыть PDF", "Drop to open PDF")}
        </div>
      )}
      {busy && (
        <dialog
          className="load-panel"
          ref={showProgress}
          aria-labelledby="load-stage"
          onCancel={session.cancel}
        >
          <img src="./leaf.svg" alt="" width="46" height="46" />
          <div className="load-label">
            <strong role="status" id="load-stage">
              {busy}
            </strong>
            {session.percent !== null && <b>{session.percent}%</b>}
          </div>
          <progress
            aria-labelledby="load-stage"
            max={100}
            value={session.percent ?? undefined}
          />
          <button onClick={session.cancel}>{t("Отменить", "Cancel")}</button>
        </dialog>
      )}
      {error && (
        <div role="alert">
          {error}
          <button aria-label={close} onClick={() => setError("")}>
            <X />
          </button>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
