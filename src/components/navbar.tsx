import { Link, useNavigate } from "@tanstack/react-router";
import { Languages, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth";
import { usePrefs } from "@/lib/preferences";
import { NAV_LINKS } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { btn } from "./ui-kit";

const iconBtn =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:border-primary hover:text-primary";

export function Navbar() {
  const { tr, pick, lang, theme, toggleLang, toggleTheme } = usePrefs();
  const { session } = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const signOut = async () => {
    setOpen(false);
    await supabase?.auth.signOut();
    void navigate({ to: "/" });
  };

  const controls = (
    <>
      <button
        type="button"
        onClick={toggleLang}
        className={cn(iconBtn, "w-auto gap-1.5 px-3 text-xs font-bold")}
        aria-label={tr("التبديل إلى الإنجليزية", "Switch to Arabic")}
      >
        <Languages className="size-4" aria-hidden="true" />
        {lang === "ar" ? "EN" : "ع"}
      </button>
      <button
        type="button"
        onClick={toggleTheme}
        className={iconBtn}
        aria-label={theme === "dark" ? tr("الوضع الفاتح", "Light mode") : tr("الوضع الداكن", "Dark mode")}
      >
        {theme === "dark" ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
      </button>
    </>
  );

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 transition-all duration-300",
          scrolled ? "border-b border-border bg-background/80 backdrop-blur-xl" : "border-b border-transparent",
        )}
      >
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" aria-label="AT_PLUS_1" className="shrink-0">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 xl:flex" aria-label={tr("التنقل الرئيسي", "Main navigation")}>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                activeOptions={{ exact: link.to === "/" }}
                className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "text-primary! bg-primary/10" }}
              >
                {pick(link.label)}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 sm:flex">{controls}</div>
            <div className="hidden items-center gap-2 lg:flex">
              {session ? (
                <button type="button" onClick={signOut} className={btn("ghost", "sm")}>
                  <LogOut className="size-4" aria-hidden="true" />
                  {tr("تسجيل الخروج", "Sign out")}
                </button>
              ) : (
                <Link to="/login" className={btn("ghost", "sm")}>
                  {tr("تسجيل الدخول", "Sign in")}
                </Link>
              )}
              <Link to="/contact" className={btn("primary", "sm")}>
                {tr("اطلب موقعك", "Get your website")}
              </Link>
            </div>
            <button
              type="button"
              className={cn(iconBtn, "xl:hidden")}
              onClick={() => setOpen(true)}
              aria-label={tr("فتح القائمة", "Open menu")}
              aria-expanded={open}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile side menu */}
      <div
        className={cn(
          "fixed inset-0 z-50 xl:hidden",
          open ? "visible" : "pointer-events-none invisible delay-300",
        )}
        aria-hidden={!open}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label={tr("إغلاق القائمة", "Close menu")}
          onClick={() => setOpen(false)}
          className={cn(
            "absolute inset-0 bg-background/70 backdrop-blur-sm transition-opacity duration-300",
            open ? "opacity-100" : "opacity-0",
          )}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label={tr("القائمة", "Menu")}
          className={cn(
            "absolute inset-y-0 end-0 flex w-80 max-w-[86vw] flex-col border-s border-border bg-card p-5 shadow-2xl transition-transform duration-300",
            open ? "translate-x-0" : "ltr:translate-x-full rtl:-translate-x-full",
          )}
        >
          <div className="flex items-center justify-between">
            <Logo />
            <button type="button" className={iconBtn} onClick={() => setOpen(false)} aria-label={tr("إغلاق القائمة", "Close menu")}>
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <nav className="mt-6 flex flex-1 flex-col gap-1 overflow-y-auto" aria-label={tr("قائمة الموبايل", "Mobile navigation")}>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                activeOptions={{ exact: link.to === "/" }}
                onClick={() => setOpen(false)}
                className="rounded-xl px-4 py-3 text-base font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                activeProps={{ className: "text-primary! bg-primary/10" }}
              >
                {pick(link.label)}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center gap-2">{controls}</div>
          <div className="mt-4 grid gap-2">
            {session ? (
              <button type="button" onClick={signOut} className={btn("outline", "md")}>
                <LogOut className="size-4" aria-hidden="true" />
                {tr("تسجيل الخروج", "Sign out")}
              </button>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className={btn("outline", "md")}>
                  {tr("تسجيل الدخول", "Sign in")}
                </Link>
                <Link to="/signup" onClick={() => setOpen(false)} className={btn("outline", "md")}>
                  {tr("إنشاء حساب", "Create account")}
                </Link>
              </>
            )}
            <Link to="/contact" onClick={() => setOpen(false)} className={btn("primary", "md")}>
              {tr("اطلب موقعك", "Get your website")}
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
