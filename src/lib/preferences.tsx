import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type Lang = "ar" | "en";
export type Theme = "dark" | "light";
export type L = { ar: string; en: string };

export const LANG_KEY = "atp1-lang";
export const THEME_KEY = "atp1-theme";

// Runs before paint so a returning visitor never sees the wrong theme or direction.
export const PREFS_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem("${THEME_KEY}");if(t==="light"){d.classList.remove("dark")}var l=localStorage.getItem("${LANG_KEY}");if(l==="en"){d.lang="en";d.dir="ltr";d.classList.add("prefs-pending")}}catch(e){}})();`;

type Prefs = {
  lang: Lang;
  dir: "rtl" | "ltr";
  theme: Theme;
  toggleLang: () => void;
  toggleTheme: () => void;
  tr: (ar: string, en: string) => string;
  pick: (value: L) => string;
};

const fallback: Prefs = {
  lang: "ar",
  dir: "rtl",
  theme: "dark",
  toggleLang: () => {},
  toggleTheme: () => {},
  tr: (ar) => ar,
  pick: (value) => value.ar || value.en,
};

const PrefsContext = createContext<Prefs>(fallback);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("ar");
  const [theme, setTheme] = useState<Theme>("dark");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(LANG_KEY) === "en") setLang("en");
      if (localStorage.getItem(THEME_KEY) === "light") setTheme("light");
    } catch {
      // storage unavailable: keep defaults
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    root.classList.toggle("dark", theme === "dark");
    root.classList.remove("prefs-pending");
    root.setAttribute("data-ready", "true");
    try {
      localStorage.setItem(LANG_KEY, lang);
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [lang, theme, ready]);

  const toggleLang = useCallback(() => setLang((l) => (l === "ar" ? "en" : "ar")), []);
  const toggleTheme = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);

  const value = useMemo<Prefs>(
    () => ({
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      theme,
      toggleLang,
      toggleTheme,
      tr: (ar, en) => (lang === "ar" ? ar : en),
      pick: (v) => (lang === "ar" ? v.ar || v.en : v.en || v.ar),
    }),
    [lang, theme, toggleLang, toggleTheme],
  );

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs() {
  return useContext(PrefsContext);
}
