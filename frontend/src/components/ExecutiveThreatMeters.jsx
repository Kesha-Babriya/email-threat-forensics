import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Server,
  FileText,
  Mail,
  MapPin,
  Info,
  Clock
} from 'lucide-react';

const SEVERITY_CONFIG = {
  CRITICAL: {
    banner: 'bg-soc-card border-soc-critical/45 border-l-4 border-l-soc-critical',
    tint: 'bg-red-500/15 text-red-400 border border-red-500/30',
    badge: 'badge-critical',
    label: 'CRITICAL',
    gaugeColor: '#EF4444',
    Icon: ShieldAlert
  },
  HIGH: {
    banner: 'bg-soc-card border-orange-500/45 border-l-4 border-l-orange-500',
    tint: 'bg-orange-500/15 text-orange-400 border border-orange-500/30',
    badge: 'badge-high',
    label: 'HIGH',
    gaugeColor: '#F97316',
    Icon: ShieldAlert
  },
  MEDIUM: {
    banner: 'bg-soc-card border-soc-warning/45 border-l-4 border-l-soc-warning',
    tint: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
    badge: 'badge-warning',
    label: 'MEDIUM',
    gaugeColor: '#F59E0B',
    Icon: AlertTriangle
  },
  LOW: {
    banner: 'bg-soc-card border-soc-success/45 border-l-4 border-l-soc-success',
    tint: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
    badge: 'badge-safe',
    label: 'LOW',
    gaugeColor: '#10B981',
    Icon: CheckCircle2
  }
};

function CircularGauge({ value = 0, max = 100, color = '#3B82F6', unit = '', label }) {
  const clamped = Math.max(0, Math.min(max, Number(value) || 0));
  const size = 84;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / max) * circumference;

  return (
    <div
      className="relative flex-shrink-0"
      style={{ width: size, height: size }}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#1E2D45"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 400ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[19px] font-extrabold font-mono leading-none text-soc-text">
          {clamped}
          {unit && <span className="text-[10px] font-semibold text-soc-muted">{unit}</span>}
        </span>
        <span className="text-[9px] uppercase tracking-wider font-semibold text-soc-muted mt-0.5">
          / {max}
        </span>
      </div>
    </div>
  );
}

function getAuthBadgeClass(status) {
  const normalized = String(status || '').toUpperCase();
  if (normalized === 'PASS') return 'badge-safe';
  if (normalized === 'SOFTFAIL' || normalized === 'NEUTRAL' || normalized === 'NONE') return 'badge-warning';
  return 'badge-critical';
}

function formatInfraLabel(type) {
  if (!type) return 'UNCLASSIFIED';
  return String(type).replace(/_/g, ' ');
}

export const ExecutiveThreatMeters = ({
  report,
  onOpenReportModal
}) => {
  const { risk, headers, earliestReliableGeo, parsedEmail, authentication } = report;
  const { fraudScore, fraudLevel, attributionConfidence, classification } = risk;

  const sevKey = SEVERITY_CONFIG[fraudLevel]
    ? fraudLevel
    : fraudScore >= 80
      ? 'CRITICAL'
      : fraudScore >= 60
        ? 'HIGH'
        : fraudScore >= 30
          ? 'MEDIUM'
          : 'LOW';
  const severity = SEVERITY_CONFIG[sevKey];
  const SeverityIcon = severity.Icon;

  const fromName = parsedEmail?.from?.value?.[0]?.name || '';
  const fromAddr = parsedEmail?.from?.address || '';
  const toText = parsedEmail?.to?.text || '';
  const replyToAddr = parsedEmail?.replyTo?.address || '';
  const hasReplyToMismatch = Boolean(
    headers?.replyToMismatch ||
    (replyToAddr && fromAddr && replyToAddr.toLowerCase() !== fromAddr.toLowerCase())
  );
  const formattedDate = parsedEmail?.date
    ? new Date(parsedEmail.date).toUTCString()
    : 'Timestamp not present';

  const authRows = [
    { label: 'SPF', status: authentication?.spf?.status || 'NONE' },
    { label: 'DKIM', status: authentication?.dkim?.status || 'NONE' },
    { label: 'DMARC', status: authentication?.dmarc?.status || 'NONE' }
  ];

  const allAuthPassed = authRows.every((r) => r.status === 'PASS');
  const anyAuthFailed = authRows.some((r) => r.status === 'FAIL');

  return (
    <section aria-label="Investigation Overview" className="mb-4 flex flex-col gap-3">
      {/* 1. Primary Threat Verdict Banner */}
      <div
        role="status"
        className={`rounded-xl border px-4 py-3.5 shadow-soc flex flex-col md:flex-row md:items-center md:justify-between gap-3 ${severity.banner}`}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${severity.tint}`}>
            <SeverityIcon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`badge ${severity.badge}`}>
                {severity.label} RISK
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-soc-muted">
                {classification?.category || 'UNCLASSIFIED'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-soc-text mt-1 leading-snug tracking-tight">
              {classification?.primaryThreat || 'Unclassified Email'}
            </h2>
            <p className="text-xs text-soc-muted mt-0.5 max-w-4xl leading-relaxed">
              {classification?.description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenReportModal}
          className="btn-primary !py-2 !px-3.5 flex-shrink-0 self-start md:self-center"
        >
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Forensic Report</span>
        </button>
      </div>

      {/* 2. Cohesive 4-Column Analytics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* Fraud Risk Gauge */}
        <div className="panel p-3.5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-soc-muted">
              Fraud Risk Score
            </h3>
            <span className={`badge ${severity.badge}`}>{severity.label}</span>
          </div>

          <div className="flex items-center gap-3.5">
            <CircularGauge
              value={fraudScore}
              max={100}
              color={severity.gaugeColor}
              label={`Fraud risk heuristic score ${fraudScore} out of 100`}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-soc-text">Heuristic Index</p>
              <p className="text-[11px] text-soc-muted mt-0.5 leading-snug">
                Weighted auth, NLP, domain &amp; relay signals. Not model accuracy.
              </p>
            </div>
          </div>
        </div>

        {/* Attribution Estimate Gauge */}
        <div className="panel p-3.5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-soc-muted">
              Attribution Estimate
            </h3>
            <span className="badge badge-info">
              {attributionConfidence >= 70 ? 'Higher' : attributionConfidence >= 40 ? 'Moderate' : 'Low'}
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <CircularGauge
              value={attributionConfidence}
              max={100}
              color="#3B82F6"
              unit="%"
              label={`Attribution confidence estimate ${attributionConfidence} percent`}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-soc-text">Origin Reliability</p>
              <p className="text-[11px] text-soc-muted mt-0.5 leading-snug">
                Infrastructure estimate only; not proof of sender identity.
              </p>
            </div>
          </div>
        </div>

        {/* Origin Infrastructure */}
        <div className="panel p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-soc-muted flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-soc-blue" aria-hidden="true" />
              Origin Relay Node
            </h3>
            <span className={`badge ${
              earliestReliableGeo?.infraType === 'TOR_EXIT' || earliestReliableGeo?.infraType === 'VPN_PROXY'
                ? 'badge-warning'
                : earliestReliableGeo?.infraType === 'CORPORATE'
                  ? 'badge-safe'
                  : 'badge-neutral'
            }`}>
              {formatInfraLabel(earliestReliableGeo?.infraType)}
            </span>
          </div>

          <div className="min-w-0">
            <div className="text-base font-bold font-mono text-soc-text break-all tracking-tight">
              {headers?.earliestReliableIp || 'No public IP'}
            </div>
            <div className="text-xs text-slate-200 mt-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-soc-blue flex-shrink-0" aria-hidden="true" />
              <span className="truncate">
                {earliestReliableGeo
                  ? `${earliestReliableGeo.city ? `${earliestReliableGeo.city}, ` : ''}${earliestReliableGeo.country}`
                  : 'Private / unavailable'}
              </span>
            </div>
            <div className="text-[11px] text-soc-muted truncate mt-0.5">
              {earliestReliableGeo?.isp || earliestReliableGeo?.organization || 'Standard mail transit'}
            </div>
          </div>

          <div className="pt-2 border-t border-soc-border flex items-center justify-between gap-1.5 text-[10px]">
            <span className="text-soc-muted">Autonomous System</span>
            <span className="font-mono font-semibold text-slate-200">
              {earliestReliableGeo?.asn || 'Unknown'}
            </span>
          </div>
        </div>

        {/* Parsed Auth Status */}
        <div className="panel p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-soc-muted flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-soc-blue" aria-hidden="true" />
              Auth Headers
            </h3>
            <span className="text-[10px] text-soc-muted">Parsed</span>
          </div>

          <div className="flex flex-col gap-1.5">
            {authRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between text-xs py-1 px-2.5 rounded-md bg-soc-surface border border-soc-border"
              >
                <span className="font-mono font-semibold text-slate-200">{row.label}</span>
                <span className={`badge ${getAuthBadgeClass(row.status)}`}>{row.status}</span>
              </div>
            ))}
          </div>

          <div className="pt-1.5 border-t border-soc-border text-[10px] text-soc-muted flex items-center gap-1.5">
            {allAuthPassed ? (
              <>
                <CheckCircle2 className="w-3 h-3 text-soc-success flex-shrink-0" aria-hidden="true" />
                <span className="text-emerald-300">All parsed headers report PASS</span>
              </>
            ) : anyAuthFailed ? (
              <>
                <AlertTriangle className="w-3 h-3 text-soc-critical flex-shrink-0" aria-hidden="true" />
                <span className="text-red-300">Header records include FAIL (not live DNS)</span>
              </>
            ) : (
              <>
                <Info className="w-3 h-3 text-soc-warning flex-shrink-0" aria-hidden="true" />
                <span>Incomplete auth headers (not live DNS)</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. Compact Inspected Email Metadata Strip */}
      <div className="panel px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-soc-border">
          <div className="flex items-center gap-2">
            <Mail className="w-3.5 h-3.5 text-soc-blue flex-shrink-0" aria-hidden="true" />
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-soc-muted">
              Inspected Email Metadata
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-soc-muted font-mono">
            <Clock className="w-3 h-3 text-soc-dim flex-shrink-0" aria-hidden="true" />
            {formattedDate}
          </span>
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-x-5 gap-y-2 text-xs">
          <div className="min-w-0">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-soc-muted">From</dt>
            <dd className="mt-0.5 text-soc-text break-all">
              {fromName && <strong className="font-semibold mr-1">{fromName}</strong>}
              <span className="font-mono text-slate-300">&lt;{fromAddr || 'unknown'}&gt;</span>
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-soc-muted">Subject</dt>
            <dd className="mt-0.5 font-semibold text-soc-text break-words">
              {parsedEmail?.subject || '(No Subject)'}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-soc-muted">Recipient</dt>
            <dd className="mt-0.5 font-mono text-slate-300 break-all">
              {toText || 'Not specified'}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-soc-muted">Reply-To</dt>
            <dd className="mt-0.5 flex flex-wrap items-center gap-1.5 min-w-0">
              <span className={`font-mono break-all ${hasReplyToMismatch ? 'text-red-300 font-semibold' : 'text-slate-300'}`}>
                {replyToAddr || 'Same as From'}
              </span>
              {hasReplyToMismatch && <span className="badge badge-critical">Mismatch</span>}
            </dd>
          </div>
        </dl>

        {hasReplyToMismatch && (
          <div className="mt-2.5 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 flex items-start gap-2 text-[11px] text-red-200">
            <AlertTriangle className="w-3.5 h-3.5 text-soc-critical flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="text-red-300">Suspicious Reply-To Mismatch:</strong> Replies divert to{' '}
              <code className="font-mono bg-red-500/20 px-1 py-0.5 rounded text-red-100 break-all">{replyToAddr}</code>{' '}
              instead of <code className="font-mono bg-red-500/20 px-1 py-0.5 rounded text-red-100 break-all">{fromAddr}</code>.
              This is a spoofing indicator, though by itself it does not prove the mailbox is attacker-controlled.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
