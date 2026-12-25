import React, { useEffect } from 'react';
import { X, Printer, FileText } from 'lucide-react';

export const ForensicReportModal = ({
  isOpen,
  onClose,
  report
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !report) return null;

  const handlePrint = () => {
    window.print();
  };

  const { risk, parsedEmail, headers, authentication, earliestReliableGeo, chainOfCustody, iocs } = report;
  const isElevated = risk.fraudLevel === 'CRITICAL' || risk.fraudLevel === 'HIGH';
  const isMedium = risk.fraudLevel === 'MEDIUM';

  const summaryBoxClass = isElevated
    ? 'bg-red-50 border-red-300'
    : isMedium
      ? 'bg-amber-50 border-amber-300'
      : 'bg-emerald-50 border-emerald-300';

  const summaryTitleClass = isElevated
    ? 'text-red-900'
    : isMedium
      ? 'text-amber-900'
      : 'text-emerald-900';

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-[3px] flex items-center justify-center z-[9999] p-4 report-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="forensic-report-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white text-slate-900 rounded-xl border border-soc-border-strong shadow-soc-lg flex flex-col report-modal-panel"
      >
        {/* Dark Midnight SOC Modal Chrome (hidden when printing) */}
        <div className="px-5 py-3 bg-soc-bg text-soc-text border-b border-soc-border flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-soc-blue flex-shrink-0" aria-hidden="true" />
            <span id="forensic-report-title" className="font-bold text-sm truncate">
              Forensic Investigation Report Preview
            </span>
            <span className="hidden sm:inline-flex text-[10px] px-2 py-0.5 rounded bg-soc-surface border border-soc-border text-soc-muted">
              Print-optimized light A4
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={handlePrint} className="btn-primary !py-1.5 !px-3.5">
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close forensic report"
              className="p-1.5 rounded-md text-soc-muted hover:text-soc-text hover:bg-soc-surface transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Light, Clean, Print-Optimized Document Body */}
        <article id="forensic-printable-content" className="p-6 sm:p-10 text-[12.5px] leading-relaxed text-slate-900 bg-white">
          <header className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 border-b-2 border-slate-900 pb-4 mb-5">
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                EMAIL FORENSIC INVESTIGATION REPORT
              </h1>
              <p className="text-xs text-slate-600 mt-0.5 font-medium">
                AegisMail Forensics — Problem Statement 7 (P7) Analytical Dossier
              </p>
            </div>
            <div className="sm:text-right text-[11px] font-mono text-slate-700 space-y-0.5">
              <div><strong className="text-slate-900">CASE ID:</strong> {report.caseId}</div>
              <div><strong className="text-slate-900">EVIDENCE ID:</strong> {chainOfCustody?.evidenceId || 'N/A'}</div>
              <div><strong className="text-slate-900">GENERATED:</strong> {new Date(report.analyzedAt).toUTCString()}</div>
            </div>
          </header>

          <section className={`rounded-lg p-4 mb-5 border ${summaryBoxClass}`}>
            <div className="flex flex-wrap justify-between items-center gap-2 mb-1.5">
              <span className={`font-extrabold text-xs uppercase tracking-wide ${summaryTitleClass}`}>
                {risk.fraudLevel} RISK — {risk.classification?.primaryThreat || 'Unclassified'}
              </span>
              <span className="font-mono font-bold text-[11px] text-slate-900">
                Fraud Risk (Heuristic): {risk.fraudScore}/100 &nbsp;|&nbsp; Attribution Estimate: {risk.attributionConfidence}%
              </span>
            </div>
            <p className="text-slate-800 text-xs leading-relaxed">
              {risk.classification?.description}
            </p>
          </section>

          <section className="mb-5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
              1. Evidence Intake &amp; Hash Digest Reference
            </h2>
            <p className="text-[11px] text-slate-600 mb-2 italic">
              Layout modeled on evidence-handling documentation concepts (ISO/IEC 27037). This prototype is not independently certified and does not enforce immutable storage.
            </p>
            <table className="w-full border-collapse text-xs">
              <tbody>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 w-52 text-slate-600 font-semibold">Original File Label</th>
                  <td className="py-1.5 font-mono text-slate-900 break-all">{report.fileName || 'N/A'}</td>
                </tr>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">SHA-256 Digest</th>
                  <td className="py-1.5 font-mono text-[11px] text-slate-900 break-all">{chainOfCustody?.sha256IntegrityHash || report.sha256 || 'N/A'}</td>
                </tr>
                {report.md5 && (
                  <tr className="border-b border-slate-200">
                    <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">MD5 Digest</th>
                    <td className="py-1.5 font-mono text-[11px] text-slate-900 break-all">{report.md5}</td>
                  </tr>
                )}
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">Submitted By</th>
                  <td className="py-1.5 font-semibold text-slate-900">{report.analyst || 'Unspecified'}</td>
                </tr>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">Intake Timestamp (UTC)</th>
                  <td className="py-1.5 font-mono text-slate-800">{chainOfCustody?.intakeTimestamp || report.analyzedAt}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="mb-5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
              2. Email Metadata &amp; Parsed Authentication Headers
            </h2>
            <p className="text-[11px] text-slate-600 mb-2 italic">
              SPF, DKIM, and DMARC values are parsed from headers present in the message and are not independently verified via live DNS or cryptographic key lookups.
            </p>
            <table className="w-full border-collapse text-xs">
              <tbody>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 w-52 text-slate-600 font-semibold">From (Declared)</th>
                  <td className="py-1.5 text-slate-900 break-all">{parsedEmail?.from?.text || 'N/A'}</td>
                </tr>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">Subject</th>
                  <td className="py-1.5 font-semibold text-slate-900 break-words">{parsedEmail?.subject || '(No Subject)'}</td>
                </tr>
                {parsedEmail?.replyTo?.address && (
                  <tr className="border-b border-slate-200">
                    <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">Reply-To</th>
                    <td className="py-1.5 font-mono text-slate-900 break-all">
                      {parsedEmail.replyTo.address}
                      {headers?.replyToMismatch ? ' (Suspicious mismatch with From)' : ''}
                    </td>
                  </tr>
                )}
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">SPF Header</th>
                  <td className="py-1.5 text-slate-800"><strong>{authentication?.spf?.status || 'NONE'}</strong> — {authentication?.spf?.details}</td>
                </tr>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">DKIM Header</th>
                  <td className="py-1.5 text-slate-800"><strong>{authentication?.dkim?.status || 'NONE'}</strong> — {authentication?.dkim?.details}</td>
                </tr>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">DMARC Header</th>
                  <td className="py-1.5 text-slate-800"><strong>{authentication?.dmarc?.status || 'NONE'}</strong> — {authentication?.dmarc?.details}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="mb-5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
              3. Origin Traceability &amp; Infrastructure Geolocation
            </h2>
            <p className="text-[11px] text-slate-600 mb-2 italic">
              {risk?.attributionAssessment?.disclaimer || 'IP geolocation estimates network relay infrastructure location, not the verified physical location of an individual.'}
            </p>
            <table className="w-full border-collapse text-xs">
              <tbody>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 w-52 text-slate-600 font-semibold">Earliest Public Relay IP</th>
                  <td className="py-1.5 font-mono font-bold text-slate-900">{headers?.earliestReliableIp || 'No public IP found'}</td>
                </tr>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">Estimated Relay Location</th>
                  <td className="py-1.5 text-slate-800">
                    {earliestReliableGeo
                      ? `${earliestReliableGeo.city ? `${earliestReliableGeo.city}, ` : ''}${earliestReliableGeo.country}`
                      : 'Private / Unavailable'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">ISP / ASN</th>
                  <td className="py-1.5 text-slate-800">
                    {earliestReliableGeo?.isp || 'Unknown'} {earliestReliableGeo?.asn ? `(${earliestReliableGeo.asn})` : ''}
                  </td>
                </tr>
                <tr className="border-b border-slate-200">
                  <th scope="row" className="text-left py-1.5 pr-4 text-slate-600 font-semibold">Infrastructure Category</th>
                  <td className="py-1.5 font-semibold text-slate-900">
                    {String(earliestReliableGeo?.infraType || 'UNKNOWN').replace(/_/g, ' ')}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="mb-5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
              4. Extracted Indicators of Compromise (IOCs)
            </h2>
            <div className="text-[11px] font-mono bg-slate-50 p-3.5 rounded-md border border-slate-200 text-slate-800 space-y-1.5">
              <div className="break-all"><strong>[IPs]</strong> {iocs?.ips?.length ? iocs.ips.join(', ') : 'None observed'}</div>
              <div className="break-all"><strong>[DOMAINS]</strong> {iocs?.domains?.length ? iocs.domains.join(', ') : 'None observed'}</div>
              <div className="break-all"><strong>[URLS]</strong> {iocs?.urls?.length ? iocs.urls.join(', ') : 'None observed'}</div>
              <div className="break-all"><strong>[SHA-256 HASHES]</strong> {iocs?.hashes?.length ? iocs.hashes.join(', ') : 'None observed'}</div>
            </div>
          </section>

          <footer className="mt-8 pt-4 border-t border-slate-900 flex flex-col sm:flex-row sm:justify-between gap-2 text-[11px] text-slate-700">
            <div>
              <strong className="text-slate-900">Digest Reference Prefix:</strong><br />
              <span className="font-mono text-slate-600">
                SHA256-{(chainOfCustody?.sha256IntegrityHash || report.sha256 || '').slice(0, 16) || 'N/A'}
              </span>
            </div>
            <div className="sm:text-right">
              <strong className="text-slate-900">Prepared For Review By:</strong><br />
              <span className="font-semibold text-slate-800">{report.analyst || 'Unspecified'}</span>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
};
