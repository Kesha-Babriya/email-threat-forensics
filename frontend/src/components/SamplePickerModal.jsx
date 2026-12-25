import React, { useState, useEffect } from 'react';
import {
  X,
  UploadCloud,
  FileText,
  FlaskConical,
  AlertTriangle,
  RefreshCw,
  ArrowRight
} from 'lucide-react';

const ALLOWED_EXTENSIONS = ['.eml', '.txt', '.msg'];

export const SamplePickerModal = ({
  isOpen,
  onClose,
  samples = [],
  onSelectSample,
  onUploadFile,
  onAnalyzeRaw,
  isLoading,
  error,
  onClearError
}) => {
  const [activeTab, setActiveTab] = useState('samples');
  const [analystName, setAnalystName] = useState('SOC-Analyst-01');
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('manual_investigation.eml');
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setLocalError(null);
    setSelectedFile(null);

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isLoading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const displayError = localError || error;

  const validateAndUpload = (file) => {
    if (!file || isLoading) return;
    setLocalError(null);
    onClearError?.();

    const lower = (file.name || '').toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!hasValidExt) {
      setLocalError(`Unsupported file type "${file.name}". Please upload a .eml, .txt, or .msg file.`);
      return;
    }

    setSelectedFile(file.name);
    onUploadFile(file, analystName.trim() || 'SOC-Analyst-01');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndUpload(e.target.files[0]);
      e.target.value = '';
    }
  };

  const handleRawSubmit = () => {
    if (isLoading) return;
    if (!rawText.trim()) {
      setLocalError('Please paste raw RFC 5322 email headers and body text before analyzing.');
      return;
    }
    setLocalError(null);
    onClearError?.();
    onAnalyzeRaw(rawText, fileName.trim() || 'manual_investigation.eml', analystName.trim() || 'SOC-Analyst-01');
  };

  const handleTabChange = (id) => {
    if (isLoading) return;
    setActiveTab(id);
    setLocalError(null);
    onClearError?.();
  };

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-[3px] flex items-center justify-center z-[9999] p-4"
      onClick={() => { if (!isLoading) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sample-picker-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-soc-card border border-soc-border-strong rounded-xl shadow-soc-lg overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-soc-bg border-b border-soc-border flex items-center justify-between gap-3 flex-shrink-0">
          <div>
            <h2 id="sample-picker-title" className="text-sm font-bold text-soc-text">
              Investigate Email
            </h2>
            <p className="text-[11px] text-soc-muted mt-0.5">
              Choose a benchmark scenario, upload an email file, or paste raw RFC 5322 text.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-soc-muted hover:text-soc-text hover:bg-soc-surface transition disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Analyst Label */}
        <div className="px-5 py-2.5 bg-soc-surface border-b border-soc-border flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 flex-shrink-0">
          <label htmlFor="analyst-name-input" className="text-[11px] font-semibold uppercase tracking-wider text-soc-muted whitespace-nowrap">
            Investigator
          </label>
          <input
            id="analyst-name-input"
            type="text"
            value={analystName}
            disabled={isLoading}
            onChange={(e) => setAnalystName(e.target.value)}
            placeholder="SOC-Analyst-01"
            className="bg-soc-bg border border-soc-border-strong rounded-md py-1.5 px-3 text-soc-text placeholder:text-soc-dim text-xs flex-1 outline-none focus:border-soc-blue disabled:opacity-60"
          />
        </div>

        {/* Tabs */}
        <div role="tablist" aria-label="Email input method" className="flex border-b border-soc-border bg-soc-bg/60 flex-shrink-0">
          {[
            { id: 'samples', label: `Scenarios (${samples.length})`, Icon: FlaskConical },
            { id: 'upload', label: 'Upload .EML', Icon: UploadCloud },
            { id: 'raw', label: 'Paste Raw Text', Icon: FileText }
          ].map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={isLoading}
                onClick={() => handleTabChange(id)}
                className={`flex-1 py-2.5 px-2 text-xs font-semibold border-b-2 inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60 ${
                  active
                    ? 'bg-soc-card border-soc-blue text-blue-300'
                    : 'border-transparent text-soc-muted hover:text-soc-text hover:bg-soc-surface/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1">
          {displayError && (
            <div role="alert" className="mb-3.5 p-3 rounded-lg bg-red-500/15 border border-red-500/35 flex items-start gap-2 text-xs text-red-200">
              <AlertTriangle className="w-4 h-4 text-soc-critical flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span className="break-words">{displayError}</span>
            </div>
          )}

          {isLoading && (
            <div role="status" className="mb-3.5 p-3 rounded-lg bg-blue-500/15 border border-blue-500/35 flex items-center gap-2.5 text-xs text-blue-200 font-medium">
              <RefreshCw className="w-4 h-4 text-soc-blue animate-spin flex-shrink-0" aria-hidden="true" />
              <span>Running analysis{selectedFile ? ` on ${selectedFile}` : ''}… Please wait.</span>
            </div>
          )}

          {activeTab === 'samples' && (
            <div className="flex flex-col gap-2.5">
              {samples.length === 0 ? (
                <div className="text-center py-8 text-xs text-soc-muted border border-dashed border-soc-border-strong rounded-lg bg-soc-surface">
                  No benchmark scenarios loaded from the backend API.
                </div>
              ) : (
                samples.map((s) => {
                  const riskText = String(s.expectedRisk || '').toUpperCase();
                  const isCrit = riskText.includes('CRITICAL');
                  const isHigh = riskText.includes('HIGH');
                  const borderAccent = isCrit
                    ? 'border-l-soc-critical'
                    : isHigh
                      ? 'border-l-orange-500'
                      : 'border-l-soc-success';
                  const badgeClass = isCrit
                    ? 'badge-critical'
                    : isHigh
                      ? 'badge-high'
                      : 'badge-safe';

                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={isLoading}
                      onClick={() => onSelectSample(s.id, analystName.trim() || 'SOC-Analyst-01')}
                      className={`text-left w-full p-3.5 border border-soc-border border-l-4 ${borderAccent} rounded-lg bg-soc-surface hover:bg-soc-elevated hover:border-soc-blue/60 transition disabled:opacity-60 disabled:cursor-not-allowed`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-xs text-soc-text">{s.title}</span>
                        <span className={`badge ${badgeClass}`}>{s.expectedRisk}</span>
                      </div>
                      <p className="text-[11px] text-soc-muted leading-relaxed">{s.description}</p>
                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className="text-soc-dim">{s.category}</span>
                        <span className="text-blue-400 font-semibold inline-flex items-center gap-1">
                          Run Analysis <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'upload' && (
            <div>
              <div
                onDragOver={(e) => { e.preventDefault(); if (!isLoading) setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                role="button"
                tabIndex={isLoading ? -1 : 0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !isLoading) {
                    e.preventDefault();
                    document.getElementById('eml-upload-input')?.click();
                  }
                }}
                onClick={() => { if (!isLoading) document.getElementById('eml-upload-input')?.click(); }}
                className={`border-2 border-dashed rounded-xl p-8 sm:p-10 text-center transition ${
                  isLoading
                    ? 'border-soc-border bg-soc-surface cursor-not-allowed opacity-60'
                    : dragOver
                      ? 'border-soc-blue bg-blue-500/10 cursor-pointer'
                      : 'border-soc-border-strong bg-soc-surface hover:border-soc-blue/70 hover:bg-soc-elevated cursor-pointer'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-soc-card border border-soc-border flex items-center justify-center mx-auto mb-3 text-soc-blue">
                  <UploadCloud className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-bold text-soc-text">
                  {dragOver ? 'Release to analyze file' : 'Drop an email file here, or click to browse'}
                </p>
                <p className="text-xs text-soc-muted mt-1">
                  Supported formats: <strong className="font-mono text-slate-200">.eml</strong>, <strong className="font-mono text-slate-200">.txt</strong>, <strong className="font-mono text-slate-200">.msg</strong> (RFC 5322, max 25 MB)
                </p>
                <input
                  id="eml-upload-input"
                  type="file"
                  accept=".eml,.txt,.msg"
                  disabled={isLoading}
                  className="hidden"
                  onChange={handleFileInput}
                />
              </div>
              <p className="text-[11px] text-soc-muted mt-3 text-center">
                Files are parsed locally by the backend and hashed with SHA-256 for reference.
              </p>
            </div>
          )}

          {activeTab === 'raw' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="raw-label-input" className="text-[11px] font-semibold uppercase tracking-wider text-soc-muted block mb-1">
                  Evidence File Label
                </label>
                <input
                  id="raw-label-input"
                  type="text"
                  value={fileName}
                  disabled={isLoading}
                  onChange={(e) => setFileName(e.target.value)}
                  className="w-full bg-soc-bg border border-soc-border-strong rounded-md py-2 px-3 text-soc-text text-xs outline-none focus:border-soc-blue disabled:opacity-60"
                />
              </div>
              <div>
                <label htmlFor="raw-content-textarea" className="text-[11px] font-semibold uppercase tracking-wider text-soc-muted block mb-1">
                  Raw RFC 5322 Headers &amp; Body
                </label>
                <textarea
                  id="raw-content-textarea"
                  value={rawText}
                  disabled={isLoading}
                  onChange={(e) => setRawText(e.target.value)}
                  rows={8}
                  placeholder={'From: sender@example.com\nTo: recipient@company.com\nSubject: Example\n\nPaste complete raw headers and body text here...'}
                  className="w-full bg-soc-bg border border-soc-border-strong rounded-md p-3 text-soc-text placeholder:text-soc-dim font-mono text-xs outline-none focus:border-soc-blue disabled:opacity-60"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-soc-muted font-mono">
                  {rawText.length > 0 ? `${rawText.length} chars` : 'Include Received / Auth headers for best results'}
                </span>
                <button
                  type="button"
                  onClick={handleRawSubmit}
                  disabled={!rawText.trim() || isLoading}
                  className="btn-primary"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      <span>Analyzing…</span>
                    </>
                  ) : (
                    <span>Analyze Raw Email</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
