import React from 'react';
import { ShieldCheck, Eye, EyeOff, FolderArchive, PlusCircle, Database } from 'lucide-react';

export const Header = ({
  privacyMode,
  onTogglePrivacy,
  onOpenNewModal,
  onOpenHistory,
  caseCount,
  dbStatus,
  currentCaseId
}) => {
  const isDbConnected = Boolean(dbStatus?.connected);

  return (
    <header className="sticky top-0 z-40 bg-soc-card/95 backdrop-blur-md border-b border-soc-border no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          {/* Compact Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-soc-blue/15 border border-soc-blue/35 flex items-center justify-center text-soc-blue flex-shrink-0">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex items-center gap-2.5 flex-wrap">
              <h1 className="text-sm sm:text-[15px] font-bold tracking-tight text-soc-text leading-none">
                AegisMail Forensics
              </h1>
              <span className="hidden sm:inline-block w-px h-3.5 bg-soc-border-strong" aria-hidden="true" />
              <span className="text-[11px] font-medium text-soc-muted truncate">
                P7 SOC Email Threat Intelligence
              </span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {currentCaseId && (
              <div
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-soc-surface border border-soc-border text-[11px] font-mono text-soc-text"
                aria-label={`Active case ID ${currentCaseId}`}
              >
                <span className="font-sans text-[10px] uppercase tracking-wider text-soc-muted">Case</span>
                <strong className="font-semibold text-blue-300">{currentCaseId}</strong>
              </div>
            )}

            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                isDbConnected
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
              }`}
              title={
                isDbConnected
                  ? `Connected to ${dbStatus?.engine || 'MongoDB'}`
                  : 'MongoDB unavailable; cases are kept in memory until backend restart'
              }
            >
              <Database className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
              <span>{isDbConnected ? 'MongoDB' : 'In-Memory'}</span>
            </div>

            <span className="hidden sm:block w-px h-5 bg-soc-border mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={onTogglePrivacy}
              aria-pressed={privacyMode}
              title="Masks email addresses in the Protocol Authentication identity alignment panel only"
              className={`btn-secondary !py-1.5 !px-2.5 ${
                privacyMode
                  ? '!bg-amber-500/15 !border-amber-500/40 !text-amber-200'
                  : ''
              }`}
            >
              {privacyMode ? (
                <EyeOff className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              )}
              <span>{privacyMode ? 'PII Masked' : 'Mask PII'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenHistory}
              className="btn-secondary !py-1.5 !px-2.5"
            >
              <FolderArchive className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              <span>Cases ({caseCount || 0})</span>
            </button>

            <button
              type="button"
              onClick={onOpenNewModal}
              className="btn-primary !py-1.5 !px-3"
            >
              <PlusCircle className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              <span>Investigate</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
