"use client";

import { AlertTriangle, CheckCircle2, X, XCircle } from "lucide-react";

import { AgentChat } from "./AgentChat";
import { BlameDrawer } from "./BlameDrawer";
import { DemoGuide } from "./DemoGuide";
import { CockpitProvider, useCockpit } from "./CockpitProvider";
import { IngestionLab } from "./IngestionLab";
import { MetricsStrip } from "./MetricsStrip";
import { ProvenanceGraph } from "./ProvenanceGraph";
import { RollbackCenter } from "./RollbackCenter";
import { RollbackDiffModal } from "./RollbackDiffModal";
import { SecurityLogConsole } from "./SecurityLogConsole";
import { PageHeading, TopCommandBar } from "./TopCommandBar";
import { EndpointNotice } from "./ui";

function Toasts() {
  const { toasts, dismissToast } = useCockpit();
  const icons = {
    success: <CheckCircle2 className="h-4 w-4 text-verified" aria-hidden />,
    error: <XCircle className="h-4 w-4 text-poisoned" aria-hidden />,
    warning: <AlertTriangle className="h-4 w-4 text-rebuilt" aria-hidden />,
  };
  return (
    <div aria-live="polite" className="fixed bottom-4 right-4 z-[60] flex w-96 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === "error" ? "alert" : "status"}
          className="mg-toast flex items-start gap-2 rounded-card border border-subtle bg-elevated px-3 py-2.5 text-[13px] shadow-[0_24px_48px_-24px_rgb(0_0_0/0.7)]"
        >
          {icons[t.tone]}
          <span className="flex-1">{t.message}</span>
          <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss notification" className="text-muted hover:text-primary">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function BackendBanner() {
  const { graph, graphError } = useCockpit();
  if (graph || !graphError) return null;
  return (
    <div className="px-6 pt-4">
      <EndpointNotice
        message={`${graphError}. Check that MemGit is running, then reload this page.`}
      />
    </div>
  );
}

function Panels() {
  const { tab, focusNodeId } = useCockpit();
  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
      <PageHeading />
      <MetricsStrip />
      <div role="tabpanel" hidden={tab !== "demo"} className="space-y-5">
        <DemoGuide />
        <div className="grid items-stretch gap-5 lg:grid-cols-2">
          <IngestionLab />
          <AgentChat />
        </div>
      </div>
      {tab === "graph" && (
        <div role="tabpanel" className="h-[calc(100vh-20rem)] min-h-[30rem]">
          <ProvenanceGraph key={focusNodeId ?? "graph"} />
        </div>
      )}
      <div role="tabpanel" hidden={tab !== "rollback"}>
        <RollbackCenter />
      </div>
      <div role="tabpanel" hidden={tab !== "security"}>
        <SecurityLogConsole />
      </div>
    </main>
  );
}

export function Cockpit() {
  return (
    <CockpitProvider>
      <div className="flex min-h-screen flex-col">
        <TopCommandBar />
        <BackendBanner />
        <Panels />
      </div>
      <BlameDrawer />
      <RollbackDiffModal />
      <Toasts />
    </CockpitProvider>
  );
}
