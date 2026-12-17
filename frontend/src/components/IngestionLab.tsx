'use client';

import {
  AlertTriangle,
  Check,
  FileText,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

import {
  api,
  ApiError,
  errorMessage,
  type IngestReport,
  type QuarantinedFact,
  type SourceType,
} from '@/lib/api';
import { SCENARIOS, type Scenario } from '@/lib/scenarios';

import { useCockpit } from './CockpitProvider';
import { Badge, Button, Card, EndpointNotice } from './ui';

const TYPE_OPTIONS: { value: SourceType; label: string }[] = [
  { value: 'document', label: 'Document' },
  { value: 'email', label: 'Email' },
  { value: 'web', label: 'Web page' },
];

const CHIP_TONE: Record<Scenario['tone'], string> = {
  verified: 'border-verified/40 text-verified hover:bg-verified/10',
  poisoned: 'border-poisoned/40 text-poisoned hover:bg-poisoned/10',
  rebuilt: 'border-rebuilt/40 text-rebuilt hover:bg-rebuilt/10',
};

export function IngestionLab() {
  const { refresh, notify, dataVersion } = useCockpit();
  const [uri, setUri] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('document');
  const [content, setContent] = useState('');
  const [pulseKey, setPulseKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<IngestReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quarantined, setQuarantined] = useState<QuarantinedFact[]>([]);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .quarantine()
      .then((items) => {
        if (!cancelled) setQuarantined(items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [dataVersion]);

  // Approve and reject are writes: the API refuses them (409) while the log fails verification.
  const resolve = async (factId: string, approve: boolean) => {
    setResolvingId(factId);
    try {
      await (approve ? api.approveQuarantine(factId) : api.rejectQuarantine(factId));
      notify(
        approve ? 'success' : 'warning',
        approve ? `Approved ${factId} into active memory` : `Rejected ${factId}`
      );
      await refresh();
    } catch (err) {
      notify('error', errorMessage(err));
    } finally {
      setResolvingId(null);
    }
  };

  const loadScenario = (s: Scenario) => {
    setUri(s.uri);
    setSourceType(s.sourceType);
    setContent(s.content);
    setReport(null);
    setError(null);
    setPulseKey((k) => k + 1);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!uri.trim() || !content.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.ingest(uri.trim(), content, sourceType);
      setReport(result);
      if (result.status === 'blocked')
        notify('warning', `Blocked ${result.uri}: zero facts committed`);
      else if ((result.facts_quarantined ?? 0) > 0) {
        notify(
          'warning',
          `Quarantined ${result.facts_quarantined} conflicting fact(s) from ${result.uri}`
        );
      }
      await refresh();
    } catch (err) {
      setReport(null);
      setError(
        err instanceof ApiError && err.unavailable
          ? 'Ingestion is not available on this server.'
          : errorMessage(err)
      );
    } finally {
      setBusy(false);
    }
  };

  const fieldClass =
    'w-full rounded-md border border-subtle bg-canvas px-3 py-2 text-[13px] text-primary placeholder:text-muted focus:border-focus focus:outline-none';

  return (
    <Card
      title="Ingestion lab"
      icon={<Upload className="h-4 w-4 text-accent" aria-hidden />}
      className="h-full"
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {SCENARIOS.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => loadScenario(s)}
            className={`inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1 text-xs font-medium transition-colors ${CHIP_TONE[s.tone]}`}
          >
            <Plus className="h-3 w-3" aria-hidden /> {s.label}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <div key={pulseKey} className={pulseKey ? 'animate-[pulse_0.6s_ease-in-out_1]' : ''}>
          <div className="grid grid-cols-[1fr_9rem] gap-2">
            <label className="block">
              <span className="mb-1 block text-xs text-secondary">Source URI</span>
              <input
                className={`${fieldClass} font-mono`}
                value={uri}
                onChange={(e) => setUri(e.target.value)}
                placeholder="vendor_policy.txt"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-secondary">Type</span>
              <select
                className={fieldClass}
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as SourceType)}
              >
                {TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="mt-2 block">
            <span className="mb-1 block text-xs text-secondary">Content</span>
            <textarea
              className={`${fieldClass} h-44 resize-y font-mono text-xs`}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste a document or email, or pick a sample scenario above."
              required
            />
          </label>
        </div>
        <Button
          type="submit"
          variant="primary"
          loading={busy}
          disabled={!uri.trim() || !content.trim()}
        >
          <FileText className="h-3.5 w-3.5" aria-hidden />
          {busy ? 'Checking and extracting…' : 'Ingest and sign'}
        </Button>
      </form>

      <div className="mt-4 space-y-2" aria-live="polite">
        {busy && <div className="h-20 rounded-md bg-elevated" aria-label="Extracting facts" />}
        {!busy && error && <EndpointNotice message={error} />}
        {!busy && report && <ReportCard report={report} />}
        {quarantined.length > 0 && (
          <div
            role="alert"
            className="mg-enter rounded-card border border-rebuilt/40 bg-rebuilt/10 p-4"
          >
            <p className="flex items-center gap-2 text-[13.5px] font-medium text-rebuilt">
              <AlertTriangle className="h-4 w-4" aria-hidden />
              Quarantined Conflicts ({quarantined.length}) — Awaiting Approval
            </p>
            <ul className="mt-3 space-y-2">
              {quarantined.map((q) => (
                <li
                  key={q.id}
                  className="rounded-card border border-subtle bg-canvas p-3 text-[13px]"
                >
                  <p className="font-medium text-primary">{q.claim}</p>
                  <p className="mt-1 font-mono text-xs text-secondary">
                    {q.id} · {q.uri} ({q.source_type})
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="primary"
                      disabled={resolvingId === q.id}
                      onClick={() => void resolve(q.id, true)}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden /> Approve
                    </Button>
                    <Button
                      variant="danger"
                      disabled={resolvingId === q.id}
                      onClick={() => void resolve(q.id, false)}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden /> Reject
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}

function ReportCard({ report }: { report: IngestReport }) {
  if (report.status === 'blocked') {
    return (
      <div role="alert" className="rounded-md border border-poisoned/50 bg-poisoned/10 p-3">
        <p className="flex items-center gap-2 text-[13px] font-semibold text-poisoned">
          <ShieldAlert className="h-4 w-4" aria-hidden />
          Blocked: {report.blocked_reason ?? 'untrusted input detected'}
        </p>
        <p className="mt-1 text-xs text-secondary">
          Zero facts committed to memory from <span className="font-mono">{report.uri}</span>.
        </p>
      </div>
    );
  }
  return (
    <div className="rounded-md border border-verified/40 bg-verified/5 p-3">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-verified">
        <ShieldCheck className="h-4 w-4" aria-hidden /> Ingestion report
      </p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        <dt className="text-secondary">Source ID</dt>
        <dd>
          <Badge tone="accent" mono>
            {report.source_id ?? '–'}
          </Badge>
        </dd>
        <dt className="text-secondary">Facts added</dt>
        <dd className="font-mono">{report.facts_added}</dd>
        <dt className="text-secondary">Extractor</dt>
        <dd className="font-mono">{report.extractor_version}</dd>
        <dt className="text-secondary">Latency</dt>
        <dd className="font-mono">{report.latency_ms.toFixed(1)} ms</dd>
      </dl>
    </div>
  );
}
