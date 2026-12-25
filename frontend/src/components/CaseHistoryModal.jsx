import React, { useState, useEffect } from 'react';
import { X, Search, FolderArchive, ArrowUpRight, RefreshCw, Clock } from 'lucide-react';

function getSeverityMeta(score) {
  if (score >= 80) return { label: 'CRITICAL', badge: 'badge-critical', border: 'border-l-soc-critical' };
  if (score >= 60) return { label: 'HIGH', badge: 'badge-high', border: 'border-l-orange-500' };
  if (score >= 30) return { label: 'MEDIUM', badge: 'badge-warning', border: 'border-l-soc-warning' };
  return { label: 'LOW', badge: 'badge-safe', border: 'border-l-soc-success' };
}

export const CaseHistoryModal = ({
  isOpen,
  onClose,
  cases = [],
  onSelectCase,
  isLoading = false
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredCases = cases.filter((c) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    const caseId = (c.caseId || '').toLowerCase();
    const subj = (c.subject || c.parsedEmail?.subject || '').toLowerCase();
    const sender = (c.sender?.email || c.parsedEmail?.from?.address || '').toLowerCase();
    const threat = (c.classification?.primaryThreat || c.risk?.classification?.primaryThreat || '').toLowerCase();
    return caseId.includes(term) || subj.includes(term) || sender.includes(term) || threat.includes(term);
  });

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-[3px] flex items-center justify-center z-[9999] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-history-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-soc-card border border-soc-border-strong rounded-xl shadow-soc-lg overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-soc-bg border-b border-soc-border flex items-center justify-between gap-3 flex-shrink-0">
          <div>
            <h2 id="case-history-title" className="text-sm font-bold text-soc-text flex items-center gap-2">
              <FolderArchive className="w-4 h-4 text-soc-blue" aria-hidden="true" />
              Saved Cases Archive
            </h2>
            <p className="text-[11px] text-soc-muted mt-0.5">
              Search analyzed cases stored in MongoDB or local in-memory fallback.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved cases modal"
            className="p-1.5 rounded-md text-soc-muted hover:text-soc-text hover:bg-soc-surface transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 py-2.5 border-b border-soc-border bg-soc-surface flex items-center gap-3 flex-shrink-0">
          <div className="flex-1 flex items-center gap-2 bg-soc-bg py-1.5 px-3 rounded-lg border border-soc-border-strong focus-within:border-soc-blue">
            <Search className="w-3.5 h-3.5 text-soc-dim flex-shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Case ID, subject, sender, or threat..."
              aria-label="Search saved cases"
              className="bg-transparent border-0 outline-none text-soc-text placeholder:text-soc-dim text-xs w-full"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="text-soc-muted hover:text-soc-text"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <span className="text-[11px] font-mono text-soc-muted whitespace-nowrap">
            {filteredCases.length} / {cases.length}
          </span>
        </div>

        {/* Cases */}
        <div className="p-5 overflow-y-auto flex-1 flex flex-col gap-2.5">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-soc-muted flex flex-col items-center gap-2">
              <RefreshCw className="w-5 h-5 text-soc-blue animate-spin" aria-hidden="true" />
              <span>Loading saved cases…</span>
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="text-center py-10 px-4 border border-dashed border-soc-border-strong rounded-lg bg-soc-surface text-xs">
              <p className="font-semibold text-soc-text">
                {cases.length === 0 ? 'No cases saved yet' : 'No matching cases found'}
              </p>
              <p className="text-soc-muted mt-1">
                {cases.length === 0
                  ? 'Analyze a scenario, uploaded file, or raw email to create a case.'
                  : 'Try clearing the search query or trying another keyword.'}
              </p>
            </div>
          ) : (
            filteredCases.map((c) => {
              const score = c.risk?.fraudScore ?? 0;
              const sev = getSeverityMeta(score);
              const threat = c.classification?.primaryThreat || c.risk?.classification?.primaryThreat || 'Unclassified';
              const sender = c.sender?.email || c.parsedEmail?.from?.address || 'Unknown';
              const subject = c.subject || c.parsedEmail?.subject || '(No Subject)';
              const timestamp = c.createdAt || c.analyzedAt;

              return (
                <button
                  key={c.caseId}
                  type="button"
                  onClick={() => onSelectCase(c)}
                  className={`text-left w-full p-3.5 border border-soc-border border-l-4 ${sev.border} rounded-lg bg-soc-surface hover:bg-soc-elevated hover:border-soc-blue/60 transition`}
                >
                  <div className="flex flex-wrap justify-between items-start gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] text-blue-300 font-bold">{c.caseId}</span>
                      <div className="text-xs font-semibold text-soc-text mt-0.5 break-words">{subject}</div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`badge ${sev.badge} font-mono`}>
                        {sev.label} • {score}/100
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-soc-muted" aria-hidden="true" />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-soc-muted mt-2 pt-2 border-t border-soc-border">
                    <span>Threat: <strong className="text-slate-200">{threat}</strong></span>
                    <span className="break-all">Sender: <span className="font-mono text-slate-300">{sender}</span></span>
                    {timestamp && (
                      <span className="text-soc-dim ml-auto inline-flex items-center gap-1 font-mono text-[10px]">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {new Date(timestamp).toLocaleString()}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
