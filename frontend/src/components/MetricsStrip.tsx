"use client";

import { useMemo } from "react";

import { computeMetrics } from "@/lib/graph";

import { useCockpit } from "./CockpitProvider";

const BLAME_SLA_MS = 100;

function Metric({ label, value, tone, note }: { label: string; value: string; tone: string; note: string }) {
  return (
    <div className="rounded-card border border-subtle bg-surface px-4 py-3.5 transition-colors hover:border-secondary/40">
      <p className="text-[13px] text-secondary">{label}</p>
      {/* keyed on the value so a change re-runs its entrance */}
      <p key={value} className={`mg-enter mt-1 text-[24px] font-medium leading-tight tracking-[-0.01em] tabular-nums ${tone}`}>{value}</p>
      <p className="hidden text-xs text-muted sm:block">{note}</p>
    </div>
  );
}

export function MetricsStrip() {
  const { graph, rebuiltFacts, lastBlameLatency } = useCockpit();
  const metrics = useMemo(() => (graph ? computeMetrics(graph) : null), [graph]);
  const rebuilt = useMemo(() => {
    if (!graph) return 0;
    const active = new Set(
      graph.nodes.filter((n) => n.type === "fact" && n.data.status === "active").map((n) => n.id),
    );
    return [...rebuiltFacts].filter((id) => active.has(id)).length;
  }, [graph, rebuiltFacts]);

  const latencyTone =
    lastBlameLatency === null
      ? "text-muted"
      : lastBlameLatency < BLAME_SLA_MS
        ? "text-verified"
        : "text-poisoned";

  return (
    <div
      aria-label="Memory metrics"
      className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      <Metric label="Active facts" value={metrics ? String(metrics.activeFacts) : "–"} tone="text-primary" note="Used by the agent" />
      <Metric label="Revoked" value={metrics ? String(metrics.revokedFacts) : "–"} tone="text-poisoned" note="Removed by rollback" />
      <Metric label="Rebuilt" value={metrics ? String(rebuilt) : "–"} tone="text-rebuilt" note="Kept by another source" />
      <Metric
        label="Last blame"
        value={lastBlameLatency === null ? "–" : `${lastBlameLatency.toFixed(1)} ms`}
        tone={latencyTone}
        note={`Target under ${BLAME_SLA_MS} ms`}
      />
    </div>
  );
}
