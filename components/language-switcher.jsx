"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { normalizeLang, t as translate } from "@/lib/i18n";

const LanguageContext = createContext({
  lang: "en",
  setLang: () => {},
  t: (key) => translate("en", key),
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("rti_lang");
      const next = normalizeLang(saved);
      setLangState(next);
      document.documentElement.lang = next;
    } catch {}
  }, []);

  const setLang = (nextValue) => {
    const next = normalizeLang(nextValue);
    setLangState(next);
    try {
      window.localStorage.setItem("rti_lang", next);
      document.cookie = `rti_lang=${next}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = next;
    } catch {}
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t: (key) => translate(lang, key),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}

export function LanguageToggle() {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold shadow-sm"
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-md px-2 py-1 transition ${
          lang === "en" ? "bg-emerald-700 text-white" : "text-slate-600 hover:text-navy"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("hi")}
        className={`rounded-md px-2 py-1 transition ${
          lang === "hi" ? "bg-emerald-700 text-white" : "text-slate-600 hover:text-navy"
        }`}
      >
        हिन्दी
      </button>
    </div>
  );
}

export function NavText({ k }) {
  const { t } = useLang();
  return <>{t(k)}</>;
}
