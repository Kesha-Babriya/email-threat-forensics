import React, { useState } from 'react';
import {
  Network,
  ShieldAlert,
  Sparkles,
  Mail,
  User,
  Globe,
  Server,
  Link2,
  Paperclip,
  Info,
  Building2,
  ArrowRight
} from 'lucide-react';

const NODE_STYLE = {
  EMAIL: { bg: 'bg-blue-500/15', text: 'text-blue-200', border: 'border-blue-500/45', Icon: Mail, label: 'Email' },
  SENDER: { bg: 'bg-soc-card', text: 'text-soc-text', border: 'border-soc-border-strong', Icon: User, label: 'Sender' },
  DOMAIN: { bg: 'bg-soc-card', text: 'text-soc-text', border: 'border-soc-border-strong', Icon: Globe, label: 'Domain' },
  IP: { bg: 'bg-amber-500/10', text: 'text-amber-200', border: 'border-amber-500/40', Icon: Server, label: 'IP Node' },
  HOSTING: { bg: 'bg-soc-card', text: 'text-slate-200', border: 'border-soc-border-strong', Icon: Building2, label: 'Host / ISP' },
  URL: { bg: 'bg-red-500/10', text: 'text-red-200', border: 'border-red-500/40', Icon: Link2, label: 'URL' },
  ATTACHMENT: { bg: 'bg-orange-500/10', text: 'text-orange-200', border: 'border-orange-500/40', Icon: Paperclip, label: 'Attachment' },
  CAMPAIGN: { bg: 'bg-purple-500/15', text: 'text-purple-200', border: 'border-purple-500/40 border-dashed', Icon: Sparkles, label: 'Demo Cluster' }
};

function getRiskDotColor(risk) {
  if (risk === 'MALICIOUS') return 'bg-soc-critical';
  if (risk === 'SUSPICIOUS') return 'bg-soc-warning';
  if (risk === 'SAFE') return 'bg-soc-success';
  return 'bg-soc-dim';
}

export const ThreatGraphView = ({ graph, report }) => {
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  const nodes = graph?.nodes || [];
  const edges = graph?.edges || [];
  const campaignCluster = graph?.campaignCluster;
  const { risk, headers, earliestReliableGeo, parsedEmail, nlp, domainIntel } = report || {};

  const isSpoofed =
    headers?.replyToMismatch ||
    headers?.returnPathMismatch ||
    report?.authentication?.spf?.status === 'FAIL' ||
    report?.authentication?.dmarc?.status === 'FAIL';
  const isAnonymized =
    earliestReliableGeo?.infraType === 'VPN_PROXY' ||
    earliestReliableGeo?.infraType === 'TOR_EXIT' ||
    earliestReliableGeo?.infraType === 'CLOUD_HOSTING';
  const isCompromised =
    !isSpoofed && report?.authentication?.spf?.pass && (report?.risk?.fraudScore ?? 0) > 40;

  let attributionVerdict = 'External / Unverified Relay Environment';
  let verdictBadge = 'badge-high';
  let verdictDescription =
    'Inferred from observed headers: message originated outside clearly authenticated corporate infrastructure.';

  if (isSpoofed && isAnonymized) {
    attributionVerdict = 'Possible Spoofed Domain & Anonymized Relay';
    verdictBadge = 'badge-critical';
    verdictDescription =
      'Header records show alignment/auth failures paired with VPN, proxy, Tor, or cloud hosting infrastructure.';
  } else if (isSpoofed) {
    attributionVerdict = 'Possible Spoofed Domain';
    verdictBadge = 'badge-critical';
    verdictDescription =
      'Header records indicate failed authentication or mismatched envelope/reply domains.';
  } else if (isAnonymized) {
    attributionVerdict = 'Cloud / VPN / Proxy Infrastructure';
    verdictBadge = 'badge-warning';
    verdictDescription =
      'Observed relay IP belongs to cloud hosting, VPN, or proxy infrastructure, reducing certainty about the true origin.';
  } else if (isCompromised) {
    attributionVerdict = 'Possible Compromised Account';
    verdictBadge = 'badge-warning';
    verdictDescription =
      'Headers report SPF pass despite elevated heuristic risk signals; account compromise is one possible explanation.';
  } else if ((risk?.fraudScore ?? 0) < 30) {
    attributionVerdict = 'Consistent With Legitimate Infrastructure';
    verdictBadge = 'badge-safe';
    verdictDescription =
      'Parsed headers, domain alignment, and content heuristics show no strong spoofing indicators.';
  }

  const fromAddr = parsedEmail?.from?.address || 'N/A';
  const returnPath = parsedEmail?.returnPath || 'Not present';
  const replyTo = parsedEmail?.replyTo?.address || fromAddr;
  const originIp = headers?.earliestReliableIp || 'No public IP found';
  const attributionValue = risk?.attributionConfidence ?? 0;

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;
  const nodeLabelMap = Object.fromEntries(nodes.map((n) => [n.id, n.label]));

  const emailNodes = nodes.filter((n) => n.type === 'EMAIL');
  const identityNodes = nodes.filter((n) => ['SENDER', 'DOMAIN', 'IP', 'HOSTING'].includes(n.type));
  const artifactNodes = nodes.filter((n) => ['URL', 'ATTACHMENT', 'CAMPAIGN'].includes(n.type));

  const renderNodeCard = (node) => {
    const style = NODE_STYLE[node.type] || NODE_STYLE.DOMAIN;
    const Icon = style.Icon;
    const isSelected = selectedNodeId === node.id;

    return (
      <button
        key={node.id}
        type="button"
        onClick={() => setSelectedNodeId(isSelected ? null : node.id)}
        className={`text-left w-full p-2.5 rounded-lg border transition ${style.bg} ${style.border} ${
          isSelected
            ? 'ring-2 ring-soc-blue ring-offset-1 ring-offset-soc-surface'
            : 'hover:border-soc-blue/60'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider opacity-85 ${style.text}`}>
            <Icon className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
            {style.label}
          </span>
          {node.risk && (
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${getRiskDotColor(node.risk)}`}
              title={`Node risk: ${node.risk}`}
              aria-label={`Risk ${node.risk}`}
            />
          )}
        </div>
        <div className={`text-xs font-semibold font-mono break-all leading-snug ${style.text}`}>
          {node.label}
        </div>
      </button>
    );
  };

  return (
    <section className="panel p-4 mb-4" aria-label="Identity Correlation and Threat Graph">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2.5 mb-3 pb-2.5 border-b border-soc-border">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-soc-text flex items-center gap-2">
            <Network className="w-3.5 h-3.5 text-soc-blue flex-shrink-0" aria-hidden="true" />
            Identity Correlation &amp; Entity Graph
          </h3>
          <p className="text-[11px] text-soc-muted mt-0.5">
            Separates directly observed header evidence from heuristic inferences and static demo labels.
          </p>
        </div>

        {campaignCluster && (
          <span className="badge badge-purple !py-1 !px-2.5 flex-shrink-0">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            Demo Tag: {campaignCluster.name}
          </span>
        )}
      </div>

      {/* Assessment Strip */}
      <div className="subpanel px-3.5 py-2.5 mb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="badge badge-info">Inferred</span>
          <span className={`badge ${verdictBadge}`}>{attributionVerdict}</span>
          <span className="text-[11px] text-soc-muted">{verdictDescription}</span>
        </div>
        <div className="text-[11px] text-soc-muted flex items-center gap-1.5 flex-shrink-0">
          <span>Estimate</span>
          <strong className="font-mono text-sm text-blue-300">{attributionValue}%</strong>
        </div>
      </div>

      {campaignCluster && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-purple-500/10 border border-purple-500/30 text-[11px] text-purple-200 flex items-start gap-2">
          <Info className="w-3.5 h-3.5 text-purple-300 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="text-purple-100">Prototype Note:</strong>{' '}
            <code className="font-mono bg-purple-500/20 px-1 py-0.5 rounded text-purple-100">{campaignCluster.name}</code>{' '}
            is a static demonstration label applied to HIGH/CRITICAL heuristic scores, not verified real-world attribution or cross-case clustering.
          </p>
        </div>
      )}

      {/* Entity Graph Workspace */}
      {nodes.length > 0 && (
        <div className="mb-4 p-3.5 rounded-lg bg-soc-surface border border-soc-border">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-soc-muted">
              Relationship Graph • {nodes.length} Nodes / {edges.length} Edges
            </span>
            <div className="flex items-center gap-3 text-[10px] text-soc-muted">
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-soc-critical" />Malicious</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-soc-warning" />Suspicious</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-soc-success" />Safe</span>
              <span className="hidden sm:inline text-soc-dim">• Click node to inspect</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_auto_1fr] gap-2.5 items-start">
            <div className="space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-soc-muted">
                1. Message Evidence
              </div>
              {emailNodes.map(renderNodeCard)}
              {domainIntel && (
                <div className="p-2.5 rounded-lg bg-soc-card border border-soc-border text-[11px] text-soc-muted">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-semibold text-soc-text">Domain Heuristics</span>
                    <span className="badge badge-neutral">Simulated</span>
                  </div>
                  <div className="font-mono text-blue-300 break-all">{domainIntel.domain}</div>
                  <div className="mt-0.5">
                    Age: <strong className="text-soc-text">{domainIntel.ageDays}d</strong> •{' '}
                    Rep: <strong className="text-soc-text">{domainIntel.reputation}</strong>
                  </div>
                </div>
              )}
            </div>

            <div className="hidden lg:flex items-center justify-center pt-7 text-soc-dim" aria-hidden="true">
              <ArrowRight className="w-4 h-4" />
            </div>

            <div className="space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-soc-muted">
                2. Sender &amp; Relay Chain
              </div>
              {identityNodes.map(renderNodeCard)}
            </div>

            <div className="hidden lg:flex items-center justify-center pt-7 text-soc-dim" aria-hidden="true">
              <ArrowRight className="w-4 h-4" />
            </div>

            <div className="space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-soc-muted">
                3. Artifacts &amp; Tags
              </div>
              {artifactNodes.length > 0 ? (
                artifactNodes.map(renderNodeCard)
              ) : (
                <div className="p-3 rounded-lg bg-soc-card border border-dashed border-soc-border-strong text-[11px] text-soc-muted">
                  No URLs, attachments, or cluster tags attached.
                </div>
              )}
            </div>
          </div>

          {edges.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-soc-border flex flex-wrap gap-1.5">
              {edges.map((edge, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-soc-card border border-soc-border text-[10px] text-slate-300 font-mono"
                >
                  <span className="truncate max-w-[120px]">{nodeLabelMap[edge.from] || edge.from}</span>
                  <span className="text-blue-400 font-semibold">→ {edge.label} →</span>
                  <span className="truncate max-w-[120px]">{nodeLabelMap[edge.to] || edge.to}</span>
                </span>
              ))}
            </div>
          )}

          {selectedNode && (
            <div className="mt-3 p-3 rounded-lg bg-soc-card border border-soc-blue/45 text-xs">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <strong className="text-soc-text">
                  Selected: <span className="font-mono text-blue-300">{selectedNode.label}</span>
                </strong>
                <span className="badge badge-info">{selectedNode.type}</span>
              </div>
              <pre className="text-[11px] font-mono text-slate-200 bg-soc-bg p-2.5 rounded border border-soc-border overflow-x-auto">
                {JSON.stringify(selectedNode.details || {}, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Correlation Matrix Table */}
      <div className="overflow-x-auto rounded-lg border border-soc-border">
        <table className="w-full text-left text-xs border-collapse min-w-[640px]">
          <caption className="sr-only">Correlation matrix comparing declared sender, Return-Path, Reply-To, and origin IP</caption>
          <thead>
            <tr className="bg-soc-surface text-soc-muted border-b border-soc-border uppercase text-[10px] tracking-wider">
              <th scope="col" className="px-3 py-2.5 font-semibold">Entity</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Basis</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Value</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Forensic Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-soc-border bg-soc-card">
            <tr className="hover:bg-soc-surface/50 transition-colors">
              <td className="px-3 py-2.5 font-semibold text-soc-text">Sender (From)</td>
              <td className="px-3 py-2.5"><span className="badge badge-neutral">Observed</span></td>
              <td className="px-3 py-2.5 font-mono text-slate-200 break-all">{fromAddr}</td>
              <td className="px-3 py-2.5"><span className="badge badge-info">Declared</span></td>
              <td className="px-3 py-2.5 text-soc-muted">
                {nlp?.executiveImpersonation?.detected
                  ? 'Heuristic cues suggest possible executive impersonation'
                  : 'Declared identity in From header'}
              </td>
            </tr>

            <tr className="hover:bg-soc-surface/50 transition-colors">
              <td className="px-3 py-2.5 font-semibold text-soc-text">Return-Path</td>
              <td className="px-3 py-2.5"><span className="badge badge-neutral">Observed</span></td>
              <td className="px-3 py-2.5 font-mono text-slate-200 break-all">{returnPath}</td>
              <td className="px-3 py-2.5">
                {headers?.returnPathMismatch ? (
                  <span className="badge badge-warning">Mismatch</span>
                ) : (
                  <span className="badge badge-safe">Aligned</span>
                )}
              </td>
              <td className="px-3 py-2.5 text-soc-muted">
                {headers?.returnPathMismatch
                  ? 'Envelope domain differs from From domain (may also occur with mailing lists)'
                  : 'Envelope domain matches From domain or not provided'}
              </td>
            </tr>

            <tr className="hover:bg-soc-surface/50 transition-colors">
              <td className="px-3 py-2.5 font-semibold text-soc-text">Reply-To</td>
              <td className="px-3 py-2.5"><span className="badge badge-neutral">Observed</span></td>
              <td className="px-3 py-2.5 font-mono text-slate-200 break-all">{replyTo}</td>
              <td className="px-3 py-2.5">
                {headers?.replyToMismatch ? (
                  <span className="badge badge-critical">Mismatch</span>
                ) : (
                  <span className="badge badge-safe">Matches From</span>
                )}
              </td>
              <td className="px-3 py-2.5 text-soc-muted">
                {headers?.replyToMismatch
                  ? 'Suspicious reply redirection; does not independently prove attacker ownership'
                  : 'Replies route to the declared sender address'}
              </td>
            </tr>

            <tr className="hover:bg-soc-surface/50 transition-colors">
              <td className="px-3 py-2.5 font-semibold text-soc-text">Origin Relay IP</td>
              <td className="px-3 py-2.5"><span className="badge badge-info">Inferred Geo</span></td>
              <td className="px-3 py-2.5 font-mono text-slate-200 break-all">
                {originIp}{' '}
                {earliestReliableGeo && (
                  <span className="font-sans text-soc-muted">
                    ({earliestReliableGeo.city ? `${earliestReliableGeo.city}, ` : ''}{earliestReliableGeo.country})
                  </span>
                )}
              </td>
              <td className="px-3 py-2.5">
                {earliestReliableGeo?.infraType === 'VPN_PROXY' || earliestReliableGeo?.infraType === 'TOR_EXIT' ? (
                  <span className="badge badge-warning">Proxy / Tor</span>
                ) : earliestReliableGeo?.infraType === 'CORPORATE' ? (
                  <span className="badge badge-safe">Corporate</span>
                ) : (
                  <span className="badge badge-neutral">Identified</span>
                )}
              </td>
              <td className="px-3 py-2.5 text-soc-muted">
                {earliestReliableGeo?.isp || 'Standard mail transit'} •{' '}
                {String(earliestReliableGeo?.infraType || 'UNKNOWN').replace(/_/g, ' ')}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Lookalike Domains */}
      {nlp?.lookalikeDomains && nlp.lookalikeDomains.length > 0 && (
        <div className="mt-3 p-3 rounded-lg bg-red-500/10 border border-red-500/35">
          <div className="flex items-center gap-1.5 text-red-300 text-xs font-bold mb-2">
            <ShieldAlert className="w-3.5 h-3.5 text-soc-critical flex-shrink-0" aria-hidden="true" />
            <span>Heuristic Lookalike Domain Matches</span>
          </div>
          <div className="space-y-1.5">
            {nlp.lookalikeDomains.map((l, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center justify-between gap-2 text-xs bg-soc-card px-3 py-2 rounded-md border border-red-500/30"
              >
                <span className="break-all">
                  <strong className="font-mono text-red-300">{l.domain}</strong>
                  <span className="text-soc-muted mx-1.5">resembles</span>
                  <strong className="font-mono text-blue-300">{l.target}</strong>
                </span>
                <span className="badge badge-critical">
                  {l.technique || l.type || 'Typosquatting'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
