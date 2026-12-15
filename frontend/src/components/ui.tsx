"use client";

import { Loader2, Moon, PlugZap, Sun } from "lucide-react";
import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-action text-white hover:brightness-110 active:translate-y-px",
  secondary: "border border-subtle bg-surface text-primary hover:border-secondary/50 active:translate-y-px",
  danger: "bg-poisoned text-canvas hover:brightness-110 active:translate-y-px",
  ghost: "text-secondary hover:bg-elevated hover:text-primary",
};

export function Button({
  variant = "secondary",
  loading = false,
  className = "",
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[4px] px-3.5 text-[13px] font-medium transition-[background,filter,border-color,transform] duration-150 enabled:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Card({
  title,
  icon,
  actions,
  className = "",
  bodyClassName = "",
  children,
}: {
  title?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`rounded-card border border-subtle bg-surface shadow-[0_1px_0_rgb(255_255_255/0.03)_inset,0_12px_32px_-24px_rgb(0_0_0/0.6)] ${className}`}
    >
      {(title || actions) && (
        <header className="flex min-h-14 items-center justify-between gap-3 border-b border-subtle px-5 py-3">
          <h2 className="flex items-center gap-2.5 text-[15px] font-medium tracking-[-0.01em]">
            {icon}
            {title}
          </h2>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

export type Tone = "verified" | "poisoned" | "rebuilt" | "derived" | "accent" | "muted";

const TONES: Record<Tone, string> = {
  verified: "border-verified/30 bg-verified/10 text-verified",
  poisoned: "border-poisoned/35 bg-poisoned/10 text-poisoned",
  rebuilt: "border-rebuilt/35 bg-rebuilt/10 text-rebuilt",
  derived: "border-derived/35 bg-derived/10 text-derived",
  accent: "border-accent/35 bg-accent/10 text-accent",
  muted: "border-subtle bg-elevated text-secondary",
};

export function Badge({
  tone = "muted",
  mono = false,
  className = "",
  children,
}: {
  tone?: Tone;
  mono?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-xs font-medium ${mono ? "font-mono" : ""} ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Shown when a backend route this panel relies on is missing or unreachable. */
export function EndpointNotice({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-md border border-rebuilt/30 bg-rebuilt/5 px-3 py-2 text-[13px] text-rebuilt"
    >
      <PlugZap className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-[13px] text-muted">{children}</p>;
}

export function factTone(status: string, rebuilt: boolean): Tone {
  if (status === "revoked") return "poisoned";
  if (rebuilt) return "rebuilt";
  return "verified";
}

export type Theme = "dark" | "light";

/** The page theme from <html data-theme>, kept in sync when it changes. */
export function useTheme(): Theme {
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(root.dataset.theme === "light" ? "light" : "dark");
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useTheme();
  const next: Theme = theme === "light" ? "dark" : "light";
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem("memgit-theme", next);
        } catch {
          // Private mode: the choice lasts for this page only.
        }
      }}
      aria-label={`Switch to ${next} theme`}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-[4px] text-secondary transition-colors hover:bg-elevated hover:text-primary ${className}`}
    >
      {theme === "light" ? <Moon className="h-4 w-4" aria-hidden /> : <Sun className="h-4 w-4" aria-hidden />}
    </button>
  );
}
