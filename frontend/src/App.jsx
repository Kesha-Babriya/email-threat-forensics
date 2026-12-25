import React, { useState, useEffect } from 'react';
import { Header } from './components/Header.jsx';
import { ExecutiveThreatMeters } from './components/ExecutiveThreatMeters.jsx';
import { RelayRouteVisualizer } from './components/RelayRouteVisualizer.jsx';
import { GeoMap } from './components/GeoMap.jsx';
import { ThreatGraphView } from './components/ThreatGraphView.jsx';
import { ForensicsTabs } from './components/ForensicsTabs.jsx';
import { SamplePickerModal } from './components/SamplePickerModal.jsx';
import { ForensicReportModal } from './components/ForensicReportModal.jsx';
import { CaseHistoryModal } from './components/CaseHistoryModal.jsx';
import { AlertTriangle, RefreshCw, X, ShieldCheck, PlusCircle } from 'lucide-react';

function resolveApiBase() {
  const configured = (import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!configured) return '/api';
  return configured.endsWith('/api') ? configured : `${configured}/api`;
}

const API_BASE = resolveApiBase();

function DashboardSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading analysis workspace" role="status">
      <div className="panel p-4 flex items-center justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-5 w-2/3 max-w-md" />
          <div className="skeleton h-3.5 w-full max-w-xl" />
        </div>
        <div className="skeleton h-9 w-32 hidden sm:block" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="panel p-4 space-y-3">
            <div className="skeleton h-3.5 w-28" />
            <div className="flex items-center gap-3">
              <div className="skeleton h-20 w-20 rounded-full flex-shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="skeleton h-3.5 w-20" />
                <div className="skeleton h-3 w-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="panel p-4"><div className="skeleton h-64 w-full" /></div>
        <div className="panel p-4"><div className="skeleton h-64 w-full" /></div>
      </div>
    </div>
  );
}

export function App() {
  const [report, setReport] = useState(null);
  const [samples, setSamples] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [casesLoading, setCasesLoading] = useState(false);
  const [error, setError] = useState(null);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [modalError, setModalError] = useState(null);

  const [isSampleModalOpen, setIsSampleModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const [dbStatus, setDbStatus] = useState({
    connected: false,
    engine: 'MongoDB'
  });

  useEffect(() => {
    fetchHealth();
    fetchSamples();
    fetchCases();
    handleSelectSample('sample_bec_ceo_fraud', 'SOC-Lead-Analyst');
  }, []);

  const fetchHealth = async () => {
    try {
      const res = await fetch(`${API_BASE}/health`);
      if (res.ok) {
        const data = await res.json();
        setDbStatus({
          connected: data.database?.connected || false,
          engine: data.database?.engine || 'MongoDB'
        });
      }
    } catch {
      // Backend may still be starting up
    }
  };

  const fetchSamples = async () => {
    try {
      const res = await fetch(`${API_BASE}/samples`);
      if (res.ok) {
        const data = await res.json();
        setSamples(data.samples || []);
      }
    } catch (err) {
      console.warn('Could not fetch samples:', err);
    }
  };

  const fetchCases = async () => {
    setCasesLoading(true);
    try {
      const res = await fetch(`${API_BASE}/cases`);
      if (res.ok) {
        const data = await res.json();
        setCases(data.cases || []);
      }
    } catch (err) {
      console.warn('Could not fetch cases:', err);
    } finally {
      setCasesLoading(false);
    }
  };

  const handleSelectSample = async (sampleId, analyst) => {
    setLoading(true);
    setError(null);
    setModalError(null);
    try {
      const res = await fetch(`${API_BASE}/analyze/sample/${sampleId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analyst })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to analyze sample email');
      }

      const data = await res.json();
      setReport(data);
      setIsSampleModalOpen(false);
      fetchCases();
    } catch (err) {
      const msg = err.message || 'Error occurred during sample analysis';
      setError(msg);
      setModalError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadFile = async (file, analyst) => {
    setLoading(true);
    setError(null);
    setModalError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('analyst', analyst);

      const res = await fetch(`${API_BASE}/analyze/upload`, {
        method: 'POST',
        body: formData
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to analyze uploaded file');
      }

      const data = await res.json();
      setReport(data);
      setIsSampleModalOpen(false);
      fetchCases();
    } catch (err) {
      const msg = err.message || 'Error uploading email file';
      setError(msg);
      setModalError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeRaw = async (rawContent, fileName, analyst) => {
    setLoading(true);
    setError(null);
    setModalError(null);
    try {
      const res = await fetch(`${API_BASE}/analyze/raw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawContent, fileName, analyst })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to analyze raw content');
      }

      const data = await res.json();
      setReport(data);
      setIsSampleModalOpen(false);
      fetchCases();
    } catch (err) {
      const msg = err.message || 'Error analyzing raw email content';
      setError(msg);
      setModalError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectHistoricalCase = (caseItem) => {
    setReport(caseItem);
    setIsHistoryModalOpen(false);
  };

  const handleOpenNewModal = () => {
    setModalError(null);
    setIsSampleModalOpen(true);
  };

  const handleOpenHistory = () => {
    fetchCases();
    setIsHistoryModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-soc-bg text-soc-text print-hide-app">
      <Header
        privacyMode={privacyMode}
        onTogglePrivacy={() => setPrivacyMode((p) => !p)}
        onOpenNewModal={handleOpenNewModal}
        onOpenHistory={handleOpenHistory}
        caseCount={cases.length}
        dbStatus={dbStatus}
        currentCaseId={report?.caseId}
      />

      {/* Global Error Alert */}
      {error && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 mt-3 alert-banner-global no-print">
          <div
            role="alert"
            className="px-4 py-2.5 rounded-lg bg-red-500/15 border border-red-500/35 flex items-center justify-between gap-3 text-red-200 text-xs"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-soc-critical flex-shrink-0" aria-hidden="true" />
              <span className="break-words">{error}</span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => handleSelectSample('sample_bec_ceo_fraud', 'SOC-Lead-Analyst')}
                className="btn-secondary !py-1 !px-2.5 !text-[11px]"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Dismiss error"
                className="p-1 rounded text-red-300 hover:bg-red-500/20 transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main SOC Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4">
        {/* Inline Analysis Indicator when switching cases */}
        {loading && report && (
          <div
            role="status"
            aria-live="polite"
            className="mb-3 px-3.5 py-2 rounded-lg bg-blue-500/15 border border-blue-500/35 flex items-center gap-2 text-xs text-blue-200 font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5 text-soc-blue animate-spin flex-shrink-0" aria-hidden="true" />
            <span>Updating analysis workspace…</span>
          </div>
        )}

        {/* Initial Skeleton Loader */}
        {!report && loading && <DashboardSkeleton />}

        {/* Empty State */}
        {!report && !loading && (
          <div className="panel p-10 text-center max-w-lg mx-auto mt-8">
            <div className="w-11 h-11 rounded-xl bg-soc-blue/15 border border-soc-blue/35 text-soc-blue flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-soc-text">No Active Investigation</h2>
            <p className="text-xs text-soc-muted mt-1.5 leading-relaxed">
              Select a benchmark scenario, upload a <code className="font-mono text-slate-200">.eml</code> file, or paste raw RFC 5322 headers to begin analysis.
            </p>
            <button type="button" onClick={handleOpenNewModal} className="btn-primary mt-5">
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Investigate Email</span>
            </button>
          </div>
        )}

        {/* Active Forensic Analysis */}
        {report && (
          <>
            <ExecutiveThreatMeters
              report={report}
              onOpenReportModal={() => setIsReportModalOpen(true)}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4 items-stretch">
              <RelayRouteVisualizer
                hops={report.headers?.relayPath}
                earliestReliableIp={report.headers?.earliestReliableIp}
                anomalies={report.headers?.routingAnomalies}
              />

              <GeoMap
                hops={report.headers?.relayPath}
                earliestReliableGeo={report.earliestReliableGeo}
              />
            </div>

            <ThreatGraphView graph={report.graph} report={report} />

            <ForensicsTabs report={report} privacyMode={privacyMode} />
          </>
        )}
      </main>

      {/* Compact Footer */}
      <footer className="mt-auto bg-soc-card border-t border-soc-border py-3.5 px-4 sm:px-6 no-print">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-[11px] text-soc-muted">
          <p>
            <strong className="text-slate-200 font-semibold">AegisMail Forensics</strong> — Problem Statement 7 (P7). Heuristic risk scores and IP geolocation estimate relay infrastructure, not verified human identity or location.
          </p>
          <p className="flex-shrink-0">
            Map data ©{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="text-blue-400 hover:underline"
            >
              OpenStreetMap
            </a>{' '}
            contributors • Leaflet
          </p>
        </div>
      </footer>

      {/* Modals */}
      <SamplePickerModal
        isOpen={isSampleModalOpen}
        onClose={() => { if (!loading) setIsSampleModalOpen(false); }}
        samples={samples}
        onSelectSample={handleSelectSample}
        onUploadFile={handleUploadFile}
        onAnalyzeRaw={handleAnalyzeRaw}
        isLoading={loading}
        error={modalError}
        onClearError={() => setModalError(null)}
      />

      {report && (
        <ForensicReportModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          report={report}
        />
      )}

      <CaseHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        cases={cases}
        onSelectCase={handleSelectHistoricalCase}
        isLoading={casesLoading}
      />
    </div>
  );
}

export default App;
