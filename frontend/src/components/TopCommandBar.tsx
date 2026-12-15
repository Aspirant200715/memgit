"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  Loader2,
  MessagesSquare,
  Network,
  RotateCcw,
  ShieldCheck,
  Undo2,
  WifiOff,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { TABS, type TabId, useCockpit } from "./CockpitProvider";
import { Button, ThemeToggle } from "./ui";

function ChainPill() {
  const { verify, refreshVerify, setTab, graph } = useCockpit();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  let pill;
  if (verify.kind === "loading") {
    pill = (
      <span className="flex items-center gap-1.5 text-secondary">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Verifying…
      </span>
    );
  } else if (verify.kind === "error") {
    pill = (
      <span className="flex items-center gap-1.5 text-muted">
        <WifiOff className="h-3.5 w-3.5" aria-hidden /> Chain status unavailable
      </span>
    );
  } else if (verify.result.valid) {
    pill = (
      <span className="flex items-center gap-1.5 text-verified">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
        <span className="hidden sm:inline">Chain intact, {verify.result.checked} entries</span>
        <span className="sm:hidden">Intact</span>
      </span>
    );
  } else {
    pill = (
      <span className="flex items-center gap-1.5 font-medium text-poisoned">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
        Tamper detected at entry #{verify.result.broken_seq ?? "?"}
      </span>
    );
  }

  const tampered = verify.kind === "ok" && !verify.result.valid;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen((o) => !o);
          void refreshVerify();
        }}
        className={`flex h-9 items-center rounded-[4px] border px-3 text-[13px] font-medium transition-colors ${
          tampered
            ? "border-poisoned/60 bg-poisoned/10"
            : "border-subtle bg-surface hover:border-secondary/50"
        }`}
      >
        {pill}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Verification summary"
          className="absolute right-0 top-11 z-40 w-80 rounded-card border border-subtle bg-elevated p-4 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.7)]"
        >
          <h3 className="text-[15px] font-medium">Verification summary</h3>
          {verify.kind === "ok" ? (
            <dl className="mt-3 space-y-1.5 text-[13px]">
              <Row label="Entries checked">
                {verify.result.checked}/{verify.result.checked}
              </Row>
              <Row label="Status">
                <span className={verify.result.valid ? "text-verified" : "text-poisoned"}>
                  {verify.result.valid ? "Hash chain and Ed25519 valid" : "Broken"}
                </span>
              </Row>
              {!verify.result.valid && (
                <Row label="Broken seq">
                  <span className="text-poisoned">#{verify.result.broken_seq}</span>
                </Row>
              )}
              <Row label="Sources tracked">{graph?.nodes.filter((n) => n.type === "source").length ?? 0}</Row>
              <Row label="Verify latency">{verify.latencyMs.toFixed(1)} ms</Row>
              {verify.result.error && (
                <p className="mt-2 break-words font-mono text-xs text-poisoned">{verify.result.error}</p>
              )}
            </dl>
          ) : (
            <p className="mt-2 text-[13px] text-secondary">
              {verify.kind === "error" ? verify.message : "Checking…"}
            </p>
          )}
          {tampered && (
            <Button
              variant="danger"
              className="mt-3 w-full"
              onClick={() => {
                setOpen(false);
                setTab("security");
              }}
            >
              Open the security log
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-secondary">{label}</dt>
      <dd className="font-mono">{children}</dd>
    </div>
  );
}

function ResetButton() {
  const { resetDemo } = useCockpit();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!confirming) {
    return (
      <Button variant="ghost" onClick={() => setConfirming(true)}>
        <RotateCcw className="h-3.5 w-3.5" aria-hidden /> <span className="hidden sm:inline">Reset demo</span>
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-secondary">Reset to the clean Acme Corp baseline?</span>
      <Button
        variant="danger"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          await resetDemo();
          setBusy(false);
          setConfirming(false);
        }}
      >
        Reset
      </Button>
      <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
        Cancel
      </Button>
    </div>
  );
}

const TAB_META: Record<TabId, { icon: typeof Network; title: string; lede: string }> = {
  demo: {
    icon: MessagesSquare,
    title: "Live demo",
    lede: "Feed the finance agent documents and emails, then ask it questions. Every answer cites the facts it used.",
  },
  graph: {
    icon: Network,
    title: "Provenance graph",
    lede: "Sources on the left, facts in the middle, agent actions on the right. Select a node to see where it came from.",
  },
  rollback: {
    icon: Undo2,
    title: "Rollback center",
    lede: "Preview what a rollback revokes, rebuilds and flags before you confirm it.",
  },
  security: {
    icon: ShieldCheck,
    title: "Security log",
    lede: "Every write is hash-chained and signed with Ed25519. Snapshot it, tamper with it, restore it.",
  },
};

function StackMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <rect x="2" y="2.5" width="20" height="5.5" rx="2.75" />
      <rect x="2" y="9.25" width="14" height="5.5" rx="2.75" />
      <rect x="2" y="16" width="8" height="5.5" rx="2.75" />
    </svg>
  );
}

function TabList() {
  const { tab, setTab } = useCockpit();
  return (
    <nav aria-label="Cockpit sections" role="tablist" className="flex gap-1 overflow-x-auto">
      {TABS.map((t) => {
        const Icon = TAB_META[t.id].icon;
        const on = tab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => setTab(t.id)}
            className={`relative flex h-9 shrink-0 items-center gap-2 rounded-[4px] px-3 text-[13.5px] font-medium transition-colors duration-150 active:scale-[0.98] ${
              on ? "bg-elevated text-primary" : "text-secondary hover:bg-elevated/70 hover:text-primary"
            }`}
          >
            <Icon className={`h-4 w-4 transition-colors ${on ? "text-accent" : ""}`} aria-hidden />
            {t.label}
            <span
              aria-hidden
              className={`absolute inset-x-3 -bottom-[11px] h-0.5 rounded-full bg-accent transition-opacity duration-200 ${on ? "opacity-100" : "opacity-0"}`}
            />
          </button>
        );
      })}
    </nav>
  );
}

export function TopCommandBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-subtle bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
        <a href="/" className="flex shrink-0 items-center gap-2.5" aria-label="MemGit home">
          <StackMark className="h-5 w-5 text-accent" />
          <span className="text-[16px] font-medium tracking-[-0.01em]">MemGit</span>
        </a>
        <span className="hidden h-5 w-px bg-subtle xl:block" aria-hidden />
        <span className="hidden truncate text-[13px] text-secondary xl:block">Acme Corp finance agent</span>
        <div className="mx-auto hidden lg:block">
          <TabList />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:ml-0">
          <ChainPill />
          <ResetButton />
          <ThemeToggle />
          <a
            href="/"
            aria-label="Back to the website"
            className="hidden h-9 w-9 items-center justify-center rounded-[4px] text-secondary transition-colors hover:bg-elevated hover:text-primary sm:inline-flex"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      </div>
      <div className="border-t border-subtle px-4 py-2 lg:hidden">
        <TabList />
      </div>
    </header>
  );
}

export function PageHeading() {
  const { tab } = useCockpit();
  const meta = TAB_META[tab];
  return (
    <div key={tab} className="mg-enter mb-5">
      <h1 className="text-[28px] font-medium leading-tight tracking-[-0.02em]">{meta.title}</h1>
      <p className="mt-1 max-w-3xl text-[14.5px] text-secondary">{meta.lede}</p>
    </div>
  );
}
