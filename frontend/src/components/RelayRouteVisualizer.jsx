import React from 'react';
import {
  AlertTriangle,
  Clock,
  Server,
  ShieldCheck,
  Lock,
  Inbox,
  MapPin
} from 'lucide-react';

export const RelayRouteVisualizer = ({
  hops = [],
  earliestReliableIp,
  anomalies = []
}) => {
  return (
    <section className="panel p-4 flex flex-col h-full" aria-label="Sender Trace Path">
      <div className="flex items-start justify-between gap-3 mb-3 pb-2.5 border-b border-soc-border">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-soc-text flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-soc-blue flex-shrink-0" aria-hidden="true" />
            Sender Trace Path
          </h3>
          <p className="text-[11px] text-soc-muted mt-0.5">
            Bottom-up mail relay hops reconstructed from <code className="font-mono text-slate-300">Received</code> headers.
          </p>
        </div>
        <span className="badge badge-neutral flex-shrink-0">
          {hops.length} {hops.length === 1 ? 'Hop' : 'Hops'}
        </span>
      </div>

      {/* Routing Anomalies */}
      {anomalies.length > 0 && (
        <div
          className="mb-3 px-3 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/35 text-amber-100"
          role="alert"
        >
          <div className="flex items-center gap-1.5 text-amber-300 text-[11px] font-bold mb-1">
            <AlertTriangle className="w-3.5 h-3.5 text-soc-warning flex-shrink-0" aria-hidden="true" />
            <span>Header Routing Anomalies ({anomalies.length})</span>
          </div>
          <ul className="pl-4 text-[11px] text-amber-100/90 space-y-0.5 list-disc leading-relaxed">
            {anomalies.map((a, idx) => (
              <li key={idx}>{a}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Empty State */}
      {hops.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 bg-soc-surface rounded-lg border border-dashed border-soc-border-strong">
          <Server className="w-7 h-7 text-soc-dim mb-2" aria-hidden="true" />
          <p className="text-xs font-semibold text-soc-text">No relay hops found</p>
          <p className="text-[11px] text-soc-muted mt-0.5">
            No parseable <code className="font-mono text-slate-300">Received:</code> headers in this message.
          </p>
        </div>
      ) : (
        <ol className="relative flex-1 space-y-2.5" aria-label="Mail relay hops in chronological order">
          {hops.map((hop, index) => {
            const isPrivate = Boolean(hop.isPrivateIp);
            const isEarliest = Boolean(!isPrivate && (hop.isEarliestReliable || (earliestReliableIp && hop.ip === earliestReliableIp)));
            const isDestination = index === hops.length - 1;
            const isLastItem = index === hops.length - 1;

            let roleLabel = 'Intermediate Relay';
            let roleBadge = 'badge-neutral';
            let tagText = 'Transit';
            let nodeColor = 'bg-slate-600 border-soc-card text-white';
            let cardClass = 'bg-soc-surface border-soc-border';
            let RoleIcon = Server;

            if (isEarliest) {
              roleLabel = 'Probable Originating Node';
              roleBadge = 'badge-critical';
              tagText = 'Earliest Public IP';
              nodeColor = 'bg-soc-critical border-soc-card text-white';
              cardClass = 'bg-red-500/10 border-red-500/40';
              RoleIcon = ShieldCheck;
            } else if (isPrivate) {
              roleLabel = 'Private / Internal Relay';
              roleBadge = 'badge-neutral';
              tagText = 'RFC 1918';
              nodeColor = 'bg-soc-elevated border-soc-border-strong text-slate-300';
              cardClass = 'bg-soc-surface/70 border-soc-border border-dashed';
              RoleIcon = Lock;
            } else if (isDestination) {
              roleLabel = 'Destination Gateway';
              roleBadge = 'badge-info';
              tagText = 'Final Hop';
              nodeColor = 'bg-soc-blue border-soc-card text-white';
              cardClass = 'bg-blue-500/10 border-blue-500/35';
              RoleIcon = Inbox;
            }

            return (
              <li key={hop.hopIndex || index} className="relative flex gap-2.5">
                <div className="flex flex-col items-center flex-shrink-0 w-6">
                  <span
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold font-mono z-10 ${nodeColor}`}
                    aria-label={`Hop ${hop.hopIndex}`}
                  >
                    {hop.hopIndex}
                  </span>
                  {!isLastItem && (
                    <span
                      className="w-px flex-1 bg-soc-border-strong mt-1 -mb-2.5 min-h-[12px]"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className={`flex-1 min-w-0 px-3 py-2.5 rounded-lg border transition-colors ${cardClass}`}>
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <RoleIcon className="w-3.5 h-3.5 text-soc-muted flex-shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold text-soc-text">{roleLabel}</span>
                      <span className={`badge ${roleBadge}`}>{tagText}</span>
                    </div>

                    {hop.ip && (
                      <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-soc-bg border border-soc-border text-blue-300">
                        {hop.ip}
                      </span>
                    )}
                  </div>

                  <div className="text-[11px] text-slate-200 font-mono break-all">
                    by {hop.by || 'Mail Delivery Agent'}
                  </div>
                  {hop.from && (
                    <div className="text-[11px] text-soc-muted mt-0.5 break-all">
                      from <span className="text-slate-300">{hop.from}</span>
                    </div>
                  )}

                  {hop.location && !isPrivate && (
                    <div className="flex items-center gap-1 text-[11px] text-slate-200 mt-1">
                      <MapPin className="w-3 h-3 text-soc-blue flex-shrink-0" aria-hidden="true" />
                      <span className="break-words">
                        {hop.location.city ? `${hop.location.city}, ` : ''}
                        {hop.location.country}
                        {(hop.location.isp || hop.location.asn) && (
                          <span className="text-soc-muted"> • {hop.location.isp || hop.location.asn}</span>
                        )}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1.5 pt-1.5 border-t border-soc-border/80 text-[10px] text-soc-muted">
                    {hop.timestamp && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-soc-dim flex-shrink-0" aria-hidden="true" />
                        <span>{hop.timestamp}</span>
                      </span>
                    )}
                    {hop.withProtocol && (
                      <span className="font-mono text-slate-300">via {hop.withProtocol}</span>
                    )}
                    {hop.delaySeconds !== undefined && hop.delaySeconds > 0 && (
                      <span className={`font-semibold font-mono ${hop.delaySeconds > 3600 ? 'text-red-400' : 'text-amber-300'}`}>
                        +{hop.delaySeconds >= 60 ? `${Math.round(hop.delaySeconds / 60)}m` : `${hop.delaySeconds}s`}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};
