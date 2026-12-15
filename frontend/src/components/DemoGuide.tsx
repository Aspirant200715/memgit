"use client";

import { ArrowRight, Check } from "lucide-react";

import { useCockpit } from "./CockpitProvider";
import { Button } from "./ui";

const STEPS = [
  { title: "Load the vendor policy", hint: "The trusted Acme Corp policy is already in memory." },
  { title: "Ingest the phishing email", hint: "Pick Phishing email in the ingestion lab, then Ingest and sign." },
  { title: "Ask the agent", hint: "Ask where to wire the Acme payment. It now trusts the email." },
  { title: "Roll back the email", hint: "Remove it in the rollback center. The bad answer gets flagged." },
];

/** The demo's story as four steps, each ticked off from what is really in memory. */
export function DemoGuide() {
  const { graph, setTab } = useCockpit();
  const nodes = graph?.nodes ?? [];
  const sources = nodes.flatMap((n) => (n.type === "source" ? [n.data] : []));
  const done = [
    sources.length > 0,
    sources.some((s) => s.source_type === "email"),
    nodes.some((n) => n.type === "action"),
    sources.some((s) => s.status === "rolled_back"),
  ];
  const current = done.indexOf(false);
  const count = done.filter(Boolean).length;

  return (
    <section aria-labelledby="guide-h" className="rounded-card border border-subtle bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle px-5 py-3">
        <h2 id="guide-h" className="text-[15px] font-medium">
          Poison the agent, then recover it
        </h2>
        <p className="text-[13px] text-muted">
          {count === STEPS.length ? "All steps done. Reset the demo to run it again." : `${count} of ${STEPS.length} steps done`}
        </p>
      </header>
      <ol className="grid sm:grid-cols-2 xl:grid-cols-4">
        {STEPS.map((step, i) => {
          const isDone = done[i];
          const isCurrent = i === current;
          return (
            <li
              key={step.title}
              aria-current={isCurrent ? "step" : undefined}
              className={`relative border-subtle px-5 py-4 [&:not(:first-child)]:border-t sm:[&:nth-child(2)]:border-l sm:[&:nth-child(2)]:border-t-0 sm:[&:nth-child(4)]:border-l xl:[&:not(:first-child)]:border-l xl:[&:not(:first-child)]:border-t-0 ${
                isCurrent ? "bg-elevated/60" : ""
              }`}
            >
              {isCurrent && <span className="mg-enter absolute inset-x-0 top-0 h-0.5 bg-accent" aria-hidden />}
              <div className="flex items-center gap-2.5">
                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
                    isDone
                      ? "bg-verified/15 text-verified"
                      : isCurrent
                        ? "bg-accent text-white"
                        : "border border-subtle text-muted"
                  }`}
                >
                  {isDone ? <Check className="mg-pop h-3.5 w-3.5" aria-label="Done" /> : i + 1}
                </span>
                <h3 className={`text-[14px] font-medium ${isDone || isCurrent ? "text-primary" : "text-secondary"}`}>
                  {step.title}
                </h3>
              </div>
              <p className="mt-1.5 pl-[34px] text-[13px] text-secondary">{step.hint}</p>
              {i === 3 && isCurrent && (
                <div className="mt-3 pl-[34px]">
                  <Button variant="primary" onClick={() => setTab("rollback")}>
                    Open the rollback center <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
