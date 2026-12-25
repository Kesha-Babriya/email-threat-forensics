import React, { useState, useRef } from 'react';
import {
  ShieldCheck,
  Cpu,
  Hash,
  Terminal,
  Award,
  Copy,
  Check,
  Search,
  X,
  Info,
  AlertTriangle
} from 'lucide-react';

const TABS = [
  { id: 'auth', label: 'Protocol Authentication', shortLabel: 'Auth', Icon: ShieldCheck },
  { id: 'nlp', label: 'NLP & Threat Analysis', shortLabel: 'NLP', Icon: Cpu },
  { id: 'iocs', label: 'Extracted IOCs', shortLabel: 'IOCs', Icon: Hash },
  { id: 'headers', label: 'Full Email Headers', shortLabel: 'Headers', Icon: Terminal },
  { id: 'custody', label: 'Evidence & Chain of Custody', shortLabel: 'Evidence', Icon: Award }
];

function getAuthBadge(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'PASS') return 'badge-safe';
  if (s === 'SOFTFAIL' || s === 'NEUTRAL' || s === 'NONE') return 'badge-warning';
  return 'badge-critical';
}

export const ForensicsTabs = ({ report, privacyMode }) => {
  const [activeTab, setActiveTab] = useState('auth');
  const [headerSearch, setHeaderSearch] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);
  const tabRefs = useRef({});

  const { authentication, nlp, headers, parsedEmail, iocs, chainOfCustody, domainIntel } = report || {};

  const maskEmail = (email) => {
    if (!email || !privacyMode) return email || '';
    const parts = email.split('@');
    if (parts.length !== 2) return '***@***';
    return `${parts[0].slice(0, 2)}***@${parts[1]}`;
  };

  const copyToClipboard = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;
    else return;

    e.preventDefault();
    const nextId = TABS[nextIdx].id;
    setActiveTab(nextId);
    tabRefs.current[nextId]?.focus();
  };

  const CopyBtn = ({ value, id, label = 'Copy' }) => {
    const isCopied = copiedKey === id;
    return (
      <button
        type="button"
        onClick={() => copyToClipboard(value, id)}
        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-soc-card border border-soc-border-strong text-slate-200 hover:bg-soc-elevated hover:border-blue-400/50 transition flex-shrink-0"
        title={`Copy ${label}`}
        aria-label={`Copy ${label}`}
      >
        {isCopied ? (
          <>
            <Check className="w-3 h-3 text-soc-success" aria-hidden="true" />
            <span className="text-emerald-300">Copied</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3 text-soc-muted" aria-hidden="true" />
            <span>{label}</span>
          </>
        )}
      </button>
    );
  };

  const rawHeaderEntries = parsedEmail?.rawHeaders
    ? Object.entries(parsedEmail.rawHeaders).filter(([k, v]) => {
        if (!headerSearch.trim()) return true;
        const term = headerSearch.toLowerCase();
        const valText = Array.isArray(v) ? v.join(' ') : String(v);
        return `${k} ${valText}`.toLowerCase().includes(term);
      })
    : [];

  return (
    <section className="panel overflow-hidden mb-4" aria-label="Forensic Investigation Workspace">
      {/* Cohesive Workspace Tab Bar */}
      <div
        role="tablist"
        aria-label="Forensic inspection sections"
        className="flex bg-soc-surface/80 border-b border-soc-border overflow-x-auto px-2 pt-2 gap-1"
      >
        {TABS.map((tab, idx) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.Icon;
          return (
            <button
              key={tab.id}
              ref={(el) => { tabRefs.current[tab.id] = el; }}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`py-2 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition rounded-t-lg border-t border-x ${
                isActive
                  ? 'bg-soc-card border-soc-border text-blue-300 -mb-px pb-[9px]'
                  : 'border-transparent text-soc-muted hover:text-soc-text hover:bg-soc-card/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Workspace Body */}
      <div className="p-4">
        {/* Tab 1: Protocol Authentication */}
        {activeTab === 'auth' && (
          <div role="tabpanel" id="panel-auth" aria-labelledby="tab-auth" className="space-y-3">
            {!authentication ? (
              <p className="text-xs text-soc-muted">No protocol authentication data available.</p>
            ) : (
              <>
                <div className="px-3 py-2 rounded-lg bg-soc-surface border border-soc-border text-[11px] text-soc-muted flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-soc-blue flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    Values below are <strong className="text-soc-text">parsed from existing email headers</strong> (<code className="font-mono text-slate-300">Received-SPF</code>, <code className="font-mono text-slate-300">Authentication-Results</code>, <code className="font-mono text-slate-300">DKIM-Signature</code>). Live DNS lookups and cryptographic key verification are not performed.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="subpanel p-3.5">
                    <div className="flex justify-between items-center gap-2 mb-1.5">
                      <h4 className="font-bold text-xs text-soc-text">SPF Policy Header</h4>
                      <span className={`badge ${getAuthBadge(authentication.spf?.status)}`}>
                        {authentication.spf?.status || 'NONE'}
                      </span>
                    </div>
                    <p className="text-xs text-soc-muted leading-relaxed">
                      {authentication.spf?.details || 'No SPF header recorded.'}
                    </p>
                    {authentication.spf?.ipChecked && (
                      <div className="text-[11px] text-soc-muted font-mono mt-2 pt-2 border-t border-soc-border break-all">
                        Relay IP: <strong className="text-blue-300">{authentication.spf.ipChecked}</strong>
                      </div>
                    )}
                  </div>

                  <div className="subpanel p-3.5">
                    <div className="flex justify-between items-center gap-2 mb-1.5">
                      <h4 className="font-bold text-xs text-soc-text">DKIM Signature Header</h4>
                      <span className={`badge ${getAuthBadge(authentication.dkim?.status)}`}>
                        {authentication.dkim?.status || 'NONE'}
                      </span>
                    </div>
                    <p className="text-xs text-soc-muted leading-relaxed">
                      {authentication.dkim?.details || 'No DKIM signature header found.'}
                    </p>
                    <div className="text-[11px] text-soc-muted font-mono mt-2 pt-2 border-t border-soc-border">
                      Alignment: <strong className="text-soc-text">{authentication.dkim?.alignment ? 'ALIGNED' : 'NOT ALIGNED'}</strong>
                    </div>
                  </div>

                  <div className="subpanel p-3.5">
                    <div className="flex justify-between items-center gap-2 mb-1.5">
                      <h4 className="font-bold text-xs text-soc-text">DMARC Policy Header</h4>
                      <span className={`badge ${getAuthBadge(authentication.dmarc?.status)}`}>
                        {authentication.dmarc?.status || 'NONE'}
                      </span>
                    </div>
                    <p className="text-xs text-soc-muted leading-relaxed">
                      {authentication.dmarc?.details || 'No DMARC evaluation header found.'}
                    </p>
                    <div className="text-[11px] text-soc-muted font-mono mt-2 pt-2 border-t border-soc-border">
                      Policy Hint: <strong className="text-soc-text">{authentication.dmarc?.policy || 'unknown'}</strong>
                    </div>
                  </div>
                </div>

                {/* Identity Alignment */}
                <div className="subpanel p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <h4 className="text-xs font-bold text-soc-text">Header Identity Alignment</h4>
                    <span className="text-[11px] text-soc-muted">
                      {privacyMode
                        ? 'PII masking active for addresses in this panel'
                        : 'Use "Mask PII" in header to redact addresses here'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                    <div className="bg-soc-card p-3 rounded-lg border border-soc-border min-w-0">
                      <span className="text-soc-muted block text-[10px] uppercase tracking-wider font-semibold mb-1">From Address</span>
                      <span className="text-soc-text font-mono font-semibold break-all">
                        {maskEmail(parsedEmail?.from?.address) || 'Not present'}
                      </span>
                    </div>

                    <div className="bg-soc-card p-3 rounded-lg border border-soc-border min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-soc-muted text-[10px] uppercase tracking-wider font-semibold">Return-Path</span>
                        {headers?.returnPathMismatch && <span className="badge badge-warning">Mismatch</span>}
                      </div>
                      <span className={`font-mono font-semibold break-all ${headers?.returnPathMismatch ? 'text-amber-300' : 'text-soc-text'}`}>
                        {maskEmail(parsedEmail?.returnPath) || 'Not present'}
                      </span>
                    </div>

                    <div className="bg-soc-card p-3 rounded-lg border border-soc-border min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-soc-muted text-[10px] uppercase tracking-wider font-semibold">Reply-To</span>
                        {headers?.replyToMismatch && <span className="badge badge-critical">Mismatch</span>}
                      </div>
                      <span className={`font-mono font-semibold break-all ${headers?.replyToMismatch ? 'text-red-300' : 'text-soc-text'}`}>
                        {maskEmail(parsedEmail?.replyTo?.address) || 'Same as From'}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 2: NLP & Content Threat Analysis */}
        {activeTab === 'nlp' && (
          <div role="tabpanel" id="panel-nlp" aria-labelledby="tab-nlp" className="space-y-3">
            {!nlp ? (
              <p className="text-xs text-soc-muted">No NLP heuristic analysis available.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-soc-surface border border-soc-border text-xs">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-3.5 h-3.5 text-soc-blue flex-shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-soc-text">Engine:</span>
                    <span className="text-slate-300">{nlp.engine || 'Rule-based Heuristic Engine'}</span>
                  </div>
                  <span className="badge badge-neutral font-mono">
                    Urgency Index: {nlp.urgencyScore ?? 0}/100
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="subpanel p-3.5">
                    <div className="text-xs font-bold text-amber-300 mb-2 flex items-center justify-between">
                      <span>Urgency &amp; Pressure Cues</span>
                      <span className="badge badge-warning">{nlp.urgencyCues?.length || 0}</span>
                    </div>
                    {nlp.urgencyCues?.length > 0 ? (
                      <ul className="pl-4 text-xs text-slate-200 list-disc space-y-1">
                        {nlp.urgencyCues.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    ) : (
                      <p className="text-xs text-soc-muted">No urgency or coercion patterns matched.</p>
                    )}
                  </div>

                  <div className="subpanel p-3.5">
                    <div className="text-xs font-bold text-red-300 mb-2 flex items-center justify-between">
                      <span>BEC &amp; Financial Diversion Cues</span>
                      <span className="badge badge-critical">{nlp.becIndicators?.length || 0}</span>
                    </div>
                    {nlp.becIndicators?.length > 0 ? (
                      <ul className="pl-4 text-xs text-slate-200 list-disc space-y-1">
                        {nlp.becIndicators.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    ) : (
                      <p className="text-xs text-soc-muted">No wire-transfer, invoice, or gift-card patterns matched.</p>
                    )}
                  </div>

                  <div className="subpanel p-3.5">
                    <div className="text-xs font-bold text-soc-text mb-2 flex items-center justify-between">
                      <span>Executive Impersonation Cues</span>
                      <span className={`badge ${nlp.executiveImpersonation?.detected ? 'badge-high' : 'badge-neutral'}`}>
                        {nlp.executiveImpersonation?.cues?.length || 0}
                      </span>
                    </div>
                    {nlp.executiveImpersonation?.cues?.length > 0 ? (
                      <ul className="pl-4 text-xs text-slate-200 list-disc space-y-1">
                        {nlp.executiveImpersonation.cues.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    ) : (
                      <p className="text-xs text-soc-muted">No executive baiting or title-spoofing patterns matched.</p>
                    )}
                  </div>

                  <div className="subpanel p-3.5">
                    <div className="text-xs font-bold text-soc-text mb-2 flex items-center justify-between">
                      <span>Credential Harvesting Cues</span>
                      <span className={`badge ${nlp.credentialHarvesting?.detected ? 'badge-critical' : 'badge-neutral'}`}>
                        {nlp.credentialHarvesting?.cues?.length || 0}
                      </span>
                    </div>
                    {nlp.credentialHarvesting?.cues?.length > 0 ? (
                      <ul className="pl-4 text-xs text-slate-200 list-disc space-y-1">
                        {nlp.credentialHarvesting.cues.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    ) : (
                      <p className="text-xs text-soc-muted">No credential-verification lure patterns matched.</p>
                    )}
                  </div>
                </div>

                {nlp.lookalikeDomains?.length > 0 && (
                  <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/35">
                    <h4 className="text-xs font-bold text-red-300 mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-soc-critical" aria-hidden="true" />
                      Detected Lookalike / Typosquatting Domains
                    </h4>
                    <div className="space-y-1.5">
                      {nlp.lookalikeDomains.map((l, i) => (
                        <div key={i} className="flex flex-wrap items-center justify-between gap-2 text-xs bg-soc-card p-2.5 rounded-md border border-red-500/30">
                          <span className="break-all">
                            <strong className="text-red-300 font-mono">{l.domain}</strong>
                            <span className="text-soc-muted mx-1.5">resembles</span>
                            <strong className="text-blue-300 font-mono">{l.target}</strong>
                          </span>
                          <span className="badge badge-critical">{l.technique || l.type || 'Typosquatting'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {domainIntel && (
                  <div className="subpanel p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h4 className="font-bold text-soc-text">Sender Domain Heuristics (Simulated — Not Live WHOIS)</h4>
                      <span className={`badge ${domainIntel.reputation === 'MALICIOUS' ? 'badge-critical' : domainIntel.reputation === 'SUSPICIOUS' ? 'badge-warning' : 'badge-safe'}`}>
                        {domainIntel.reputation}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-soc-muted">
                      <div>Domain: <strong className="font-mono text-soc-text break-all">{domainIntel.domain}</strong></div>
                      <div>Est. Age: <strong className="text-soc-text">{domainIntel.ageDays} days</strong></div>
                      <div>Registrar Hint: <strong className="text-soc-text">{domainIntel.registrar}</strong></div>
                    </div>
                  </div>
                )}

                <div className="subpanel p-3.5">
                  <h4 className="text-xs font-bold text-soc-text mb-2">Extracted Plain-Text Body</h4>
                  <div className="bg-soc-bg p-3 rounded-md border border-soc-border text-xs text-slate-200 max-h-52 overflow-y-auto whitespace-pre-wrap leading-relaxed font-sans">
                    {parsedEmail?.textBody || '(No plain text body content found in this email)'}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 3: Extracted IOCs */}
        {activeTab === 'iocs' && (
          <div role="tabpanel" id="panel-iocs" aria-labelledby="tab-iocs" className="space-y-3">
            {!iocs ? (
              <p className="text-xs text-soc-muted">No indicators of compromise extracted.</p>
            ) : (
              <>
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <p className="text-xs text-soc-muted">
                    Observed IPs, domains, URLs, and SHA-256 hashes extracted from this message.
                  </p>
                  <div className="flex gap-2">
                    <CopyBtn value={JSON.stringify(iocs, null, 2)} id="iocs-json" label="Export JSON" />
                    <CopyBtn
                      value={[
                        'Type,Value',
                        ...(iocs.ips || []).map((ip) => `IP,${ip}`),
                        ...(iocs.domains || []).map((d) => `Domain,${d}`),
                        ...(iocs.urls || []).map((u) => `URL,"${u}"`),
                        ...(iocs.hashes || []).map((h) => `SHA256,${h}`)
                      ].join('\n')}
                      id="iocs-csv"
                      label="Export CSV"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {[
                    { key: 'ips', title: 'Origin & Relay IPs', items: iocs.ips || [] },
                    { key: 'domains', title: 'Domains', items: iocs.domains || [] },
                    { key: 'urls', title: 'URLs', items: iocs.urls || [] },
                    { key: 'hashes', title: 'SHA-256 Hashes', items: iocs.hashes || [] }
                  ].map((group) => (
                    <div key={group.key} className="rounded-lg border border-soc-border overflow-hidden bg-soc-card">
                      <div className="px-3.5 py-2 bg-soc-surface border-b border-soc-border flex items-center justify-between">
                        <h4 className="text-xs font-bold text-soc-text">{group.title}</h4>
                        <span className="badge badge-neutral font-mono">{group.items.length}</span>
                      </div>
                      {group.items.length === 0 ? (
                        <div className="p-3.5 text-xs text-soc-muted">None extracted.</div>
                      ) : (
                        <ul className="divide-y divide-soc-border max-h-48 overflow-y-auto">
                          {group.items.map((item, idx) => (
                            <li key={idx} className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs hover:bg-soc-surface/40">
                              <span className="font-mono text-slate-200 break-all">{item}</span>
                              <CopyBtn value={item} id={`ioc-${group.key}-${idx}`} label="Copy" />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 4: Full Email Headers */}
        {activeTab === 'headers' && (
          <div role="tabpanel" id="panel-headers" aria-labelledby="tab-headers" className="space-y-3">
            {!parsedEmail?.rawHeaders ? (
              <p className="text-xs text-soc-muted">No raw headers available for this message.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 bg-soc-bg px-3 py-1.5 rounded-lg border border-soc-border-strong focus-within:border-soc-blue w-full sm:w-80">
                    <Search className="w-3.5 h-3.5 text-soc-dim flex-shrink-0" aria-hidden="true" />
                    <input
                      type="text"
                      value={headerSearch}
                      onChange={(e) => setHeaderSearch(e.target.value)}
                      placeholder="Filter headers by name or value..."
                      aria-label="Filter email headers"
                      className="bg-transparent border-0 outline-none text-soc-text placeholder:text-soc-dim text-xs w-full"
                    />
                    {headerSearch && (
                      <button
                        type="button"
                        onClick={() => setHeaderSearch('')}
                        aria-label="Clear header filter"
                        className="text-soc-muted hover:text-soc-text"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-soc-muted font-mono">
                      {rawHeaderEntries.length} header{rawHeaderEntries.length === 1 ? '' : 's'}
                    </span>
                    <CopyBtn
                      value={Object.entries(parsedEmail.rawHeaders)
                        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join('\n  ') : v}`)
                        .join('\n')}
                      id="raw-headers"
                      label="Copy All"
                    />
                  </div>
                </div>

                {rawHeaderEntries.length === 0 ? (
                  <div className="p-6 text-center rounded-lg border border-dashed border-soc-border-strong bg-soc-surface text-xs text-soc-muted">
                    No headers match <strong className="text-soc-text">&ldquo;{headerSearch}&rdquo;</strong>.
                  </div>
                ) : (
                  <div className="rounded-lg border border-soc-border max-h-96 overflow-auto bg-soc-bg">
                    <table className="w-full text-left border-collapse text-[11px] font-mono">
                      <tbody className="divide-y divide-soc-border">
                        {rawHeaderEntries.map(([key, val], idx) => {
                          const valStr = Array.isArray(val) ? val.join('\n') : String(val);
                          const lowerKey = key.toLowerCase();
                          const isHighlight =
                            lowerKey === 'received' ||
                            lowerKey.includes('auth') ||
                            lowerKey.includes('dkim') ||
                            lowerKey.includes('spf') ||
                            lowerKey === 'reply-to' ||
                            lowerKey === 'return-path';
                          return (
                            <tr key={idx} className={isHighlight ? 'bg-blue-500/10' : 'hover:bg-soc-surface/40'}>
                              <th scope="row" className={`px-3 py-2 align-top whitespace-nowrap font-semibold w-44 ${isHighlight ? 'text-blue-300' : 'text-soc-muted'}`}>
                                {key}
                              </th>
                              <td className="px-3 py-2 align-top text-slate-200 break-all whitespace-pre-wrap">
                                {valStr}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Tab 5: Evidence Integrity & Chain of Custody */}
        {activeTab === 'custody' && (
          <div role="tabpanel" id="panel-custody" aria-labelledby="tab-custody" className="space-y-3">
            {!chainOfCustody ? (
              <p className="text-xs text-soc-muted">No evidence metadata recorded for this case.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Fingerprint Record */}
                <div className="subpanel p-4 space-y-3">
                  <h4 className="text-[11px] font-bold text-soc-text uppercase tracking-wider border-b border-soc-border pb-2">
                    Evidence Fingerprint Record
                  </h4>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        Evidence ID
                      </span>
                      <CopyBtn value={chainOfCustody.evidenceId} id="ev-id" label="Copy" />
                    </div>
                    <div className="font-mono text-xs font-bold text-soc-text bg-soc-bg px-3 py-2 rounded-md border border-soc-border">
                      {chainOfCustody.evidenceId}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        SHA-256 Digest (Raw Email Bytes)
                      </span>
                      <CopyBtn value={chainOfCustody.sha256IntegrityHash} id="ev-sha256" label="Copy" />
                    </div>
                    <code className="block font-mono text-[11px] font-semibold text-blue-300 break-all bg-soc-bg px-3 py-2 rounded-md border border-soc-border">
                      {chainOfCustody.sha256IntegrityHash}
                    </code>
                  </div>

                  {report.md5 && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                          MD5 Digest (Secondary Reference)
                        </span>
                        <CopyBtn value={report.md5} id="ev-md5" label="Copy" />
                      </div>
                      <code className="block font-mono text-[11px] text-slate-200 break-all bg-soc-bg px-3 py-2 rounded-md border border-soc-border">
                        {report.md5}
                      </code>
                    </div>
                  )}

                  <div className="text-xs text-slate-300 pt-1">
                    <span className="font-semibold text-soc-muted">Intake Timestamp (UTC): </span>
                    <strong className="font-mono text-soc-text">{chainOfCustody.intakeTimestamp}</strong>
                  </div>
                </div>

                {/* Handling Metadata */}
                <div className="subpanel p-4 space-y-3">
                  <h4 className="text-[11px] font-bold text-soc-text uppercase tracking-wider border-b border-soc-border pb-2">
                    Handling Metadata &amp; Storage Scope
                  </h4>

                  <dl className="space-y-2 text-xs">
                    <div className="bg-soc-bg px-3 py-2 rounded-md border border-soc-border flex items-center justify-between gap-2">
                      <dt className="font-semibold text-slate-300">Case ID</dt>
                      <dd className="font-mono font-bold text-blue-300">{report.caseId}</dd>
                    </div>
                    <div className="bg-soc-bg px-3 py-2 rounded-md border border-soc-border flex items-center justify-between gap-2">
                      <dt className="font-semibold text-slate-300">Submitted By</dt>
                      <dd className="font-semibold text-soc-text break-all text-right">{report.analyst || 'Unspecified'}</dd>
                    </div>
                    <div className="bg-soc-bg px-3 py-2 rounded-md border border-soc-border flex items-center justify-between gap-2">
                      <dt className="font-semibold text-slate-300">Source File Label</dt>
                      <dd className="font-mono text-slate-200 break-all text-right">{report.fileName || 'N/A'}</dd>
                    </div>
                    <div className="bg-soc-bg px-3 py-2 rounded-md border border-soc-border flex items-center justify-between gap-2">
                      <dt className="font-semibold text-slate-300">Retention Field (Metadata)</dt>
                      <dd className="font-semibold text-soc-text">
                        {chainOfCustody.legalRetentionDays ? `${chainOfCustody.legalRetentionDays} days (label only)` : 'Not configured'}
                      </dd>
                    </div>
                  </dl>

                  <div className="p-3 rounded-md bg-amber-500/10 border border-amber-500/35 text-[11px] text-amber-100 flex items-start gap-2 leading-relaxed">
                    <Info className="w-3.5 h-3.5 text-soc-warning flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <p>
                      <strong className="text-amber-300">Scope Notice:</strong> SHA-256 and MD5 hashes are computed at intake for reference. This prototype does <strong>not</strong> enforce immutable/read-only WORM storage, automated retention deletion, or independently certified ISO/IEC 27037 compliance.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
