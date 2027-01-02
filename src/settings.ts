import { useState, useEffect } from "react";
export type T = (ru: string, en: string) => string;
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
export function useSettings() {
  const [dark, setDark] = useState(read("theme") === "dark");
  const [en, setEn] = useState(read("language") === "en");
  const t: T = (ru, enText) => (en ? enText : ru);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.lang = en ? "en" : "ru";
    document.title = en
      ? "Листок.pdf — PDF tools"
      : "Листок.pdf — инструменты для PDF";
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
      localStorage.setItem("language", root.lang);
    } catch {
      /* Private browsing */
    }
  }, [dark, en]);
  return { t, dark, setDark, en, setEn };
}
