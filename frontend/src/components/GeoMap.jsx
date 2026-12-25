import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Globe, MapPin, Info, WifiOff } from 'lucide-react';

function isValidCoord(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !(lat === 0 && lng === 0)
  );
}

export const GeoMap = ({ hops = [], earliestReliableGeo }) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [tileError, setTileError] = useState(false);

  const validPoints = [];
  hops.forEach((hop) => {
    if (isValidCoord(hop.location?.latitude, hop.location?.longitude)) {
      validPoints.push({
        lat: hop.location.latitude,
        lng: hop.location.longitude,
        hop
      });
    }
  });

  const hasFallbackOrigin =
    validPoints.length === 0 &&
    isValidCoord(earliestReliableGeo?.latitude, earliestReliableGeo?.longitude);

  const hasCoordinates = validPoints.length > 0 || hasFallbackOrigin;

  useEffect(() => {
    setTileError(false);

    if (!mapContainerRef.current || !hasCoordinates) {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      return;
    }

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const defaultCenter = hasFallbackOrigin
      ? [earliestReliableGeo.latitude, earliestReliableGeo.longitude]
      : [validPoints[0].lat, validPoints[0].lng];

    const map = L.map(mapContainerRef.current, {
      center: defaultCenter,
      zoom: 4,
      minZoom: 2,
      maxZoom: 14,
      attributionControl: true
    });

    mapInstanceRef.current = map;

    const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      className: 'soc-dark-tiles',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
    });

    tileLayer.on('tileerror', () => {
      setTileError(true);
    });

    tileLayer.addTo(map);

    const latLngs = [];

    if (validPoints.length > 0) {
      validPoints.forEach(({ lat, lng, hop }) => {
        latLngs.push([lat, lng]);
        const isOrigin = Boolean(hop.isEarliestReliable);

        const markerIcon = L.divIcon({
          className: 'custom-map-pin',
          html: `
            <div style="
              width: ${isOrigin ? '28px' : '22px'};
              height: ${isOrigin ? '28px' : '22px'};
              border-radius: 9999px;
              background: ${isOrigin ? '#EF4444' : '#3B82F6'};
              border: 2.5px solid #080F1C;
              display: flex;
              align-items: center;
              justify-content: center;
              color: #FFFFFF;
              font-weight: 700;
              font-family: JetBrains Mono, monospace;
              font-size: ${isOrigin ? '11px' : '10px'};
              box-shadow: 0 0 0 2px ${isOrigin ? 'rgba(239,68,68,0.4)' : 'rgba(59,130,246,0.35)'}, 0 4px 10px rgba(0,0,0,0.55);
            ">${hop.hopIndex}</div>
          `,
          iconSize: isOrigin ? [28, 28] : [22, 22],
          iconAnchor: isOrigin ? [14, 14] : [11, 11]
        });

        const marker = L.marker([lat, lng], { icon: markerIcon }).addTo(map);
        marker.bindPopup(`
          <div style="padding: 2px; font-family: Inter, system-ui, sans-serif; min-width: 175px;">
            <div style="font-weight: 700; color: ${isOrigin ? '#FCA5A5' : '#93C5FD'}; font-size: 11px; margin-bottom: 3px; text-transform: uppercase; letter-spacing: 0.03em;">
              Hop #${hop.hopIndex} • ${isOrigin ? 'Probable Origin' : 'Relay'}
            </div>
            <div style="font-family: JetBrains Mono, monospace; font-size: 12px; color: #F1F5F9; font-weight: 600;">
              ${hop.ip || 'N/A'}
            </div>
            <div style="font-size: 11px; color: #CBD5E1; margin-top: 3px;">
              ${hop.location.city ? `${hop.location.city}, ` : ''}${hop.location.country}
            </div>
            <div style="font-size: 10px; color: #94A3B8; margin-top: 2px;">
              ${hop.location.isp || hop.location.asn || 'Mail Transit'}
            </div>
          </div>
        `);
      });
    } else if (hasFallbackOrigin) {
      const lat = earliestReliableGeo.latitude;
      const lng = earliestReliableGeo.longitude;
      latLngs.push([lat, lng]);

      const markerIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `
          <div style="
            width: 28px;
            height: 28px;
            border-radius: 9999px;
            background: #EF4444;
            border: 2.5px solid #080F1C;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #FFFFFF;
            font-weight: 700;
            font-family: JetBrains Mono, monospace;
            font-size: 11px;
            box-shadow: 0 0 0 2px rgba(239,68,68,0.4), 0 4px 10px rgba(0,0,0,0.55);
          ">1</div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const marker = L.marker([lat, lng], { icon: markerIcon }).addTo(map);
      marker.bindPopup(`
        <div style="padding: 2px; font-family: Inter, system-ui, sans-serif; min-width: 175px;">
          <div style="font-weight: 700; color: #FCA5A5; font-size: 11px; margin-bottom: 3px; text-transform: uppercase;">
            Probable Origin Node
          </div>
          <div style="font-family: JetBrains Mono, monospace; font-size: 12px; color: #F1F5F9; font-weight: 600;">
            ${earliestReliableGeo.ip || 'N/A'}
          </div>
          <div style="font-size: 11px; color: #CBD5E1; margin-top: 3px;">
            ${earliestReliableGeo.city ? `${earliestReliableGeo.city}, ` : ''}${earliestReliableGeo.country}
          </div>
          <div style="font-size: 10px; color: #94A3B8; margin-top: 2px;">
            ${earliestReliableGeo.isp || earliestReliableGeo.asn || 'Mail Transit'}
          </div>
        </div>
      `);
    }

    if (latLngs.length > 1) {
      L.polyline(latLngs, {
        color: '#3B82F6',
        weight: 2.5,
        opacity: 0.85,
        dashArray: '6, 8'
      }).addTo(map);
      map.fitBounds(L.latLngBounds(latLngs), { padding: [36, 36], maxZoom: 6 });
    } else if (latLngs.length === 1) {
      map.setView(latLngs[0], 5);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [hops, earliestReliableGeo, hasCoordinates, hasFallbackOrigin]);

  return (
    <section className="panel p-4 flex flex-col h-full" aria-label="Origin Infrastructure Geolocation">
      <div className="flex items-start justify-between gap-3 mb-3 pb-2.5 border-b border-soc-border flex-wrap">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-soc-text flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-soc-blue flex-shrink-0" aria-hidden="true" />
            Infrastructure Geolocation
          </h3>
          <p className="text-[11px] text-soc-muted mt-0.5">
            Estimated coordinates of relay IP infrastructure in mail headers.
          </p>
        </div>

        {earliestReliableGeo && (
          <span className="badge badge-info">
            <MapPin className="w-3 h-3" aria-hidden="true" />
            {earliestReliableGeo.city ? `${earliestReliableGeo.city}, ` : ''}
            {earliestReliableGeo.country}
          </span>
        )}
      </div>

      {earliestReliableGeo && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2.5 text-[11px]">
          <div className="subpanel px-2.5 py-1.5 min-w-0">
            <span className="text-soc-muted text-[10px] uppercase tracking-wider block">IP</span>
            <strong className="font-mono text-blue-300 break-all">{earliestReliableGeo.ip || 'N/A'}</strong>
          </div>
          <div className="subpanel px-2.5 py-1.5 min-w-0">
            <span className="text-soc-muted text-[10px] uppercase tracking-wider block">ASN</span>
            <strong className="font-mono text-soc-text truncate block">{earliestReliableGeo.asn || 'Unknown'}</strong>
          </div>
          <div className="subpanel px-2.5 py-1.5 col-span-2 sm:col-span-1 min-w-0">
            <span className="text-soc-muted text-[10px] uppercase tracking-wider block">Type</span>
            <strong className="text-soc-text truncate block">
              {String(earliestReliableGeo.infraType || 'UNKNOWN').replace(/_/g, ' ')}
            </strong>
          </div>
        </div>
      )}

      {hasCoordinates ? (
        <div className="relative w-full flex-1 min-h-[250px] max-h-[360px] rounded-lg border border-soc-border overflow-hidden bg-soc-bg">
          <div ref={mapContainerRef} className="w-full h-full min-h-[250px]" />
          {tileError && (
            <div className="absolute top-2.5 left-2.5 right-2.5 z-[30] px-3 py-2 rounded-md bg-soc-card/95 border border-amber-500/45 text-amber-200 text-[11px] flex items-center gap-2 shadow-soc">
              <WifiOff className="w-3.5 h-3.5 text-soc-warning flex-shrink-0" aria-hidden="true" />
              <span>Map tiles unavailable offline. Relay coordinates and markers remain active.</span>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center p-6 rounded-lg border border-dashed border-soc-border-strong bg-soc-surface">
          <Globe className="w-8 h-8 text-soc-dim mb-2" aria-hidden="true" />
          <p className="text-xs font-semibold text-soc-text">No mappable public coordinates</p>
          <p className="text-[11px] text-soc-muted mt-1 max-w-xs">
            Only private/local relay hops or missing geolocation data were observed.
          </p>
        </div>
      )}

      {earliestReliableGeo?.threatFlags?.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {earliestReliableGeo.threatFlags.map((flag, i) => (
            <span key={i} className="badge badge-warning">{flag}</span>
          ))}
        </div>
      )}

      <div className="mt-2.5 pt-2 border-t border-soc-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-[10px] text-soc-muted">
        <div className="flex items-center gap-3.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-soc-critical inline-block" aria-hidden="true" />
            <span className="text-slate-300">Probable Origin</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-soc-blue inline-block" aria-hidden="true" />
            <span className="text-slate-300">Intermediate Relay</span>
          </span>
        </div>

        <p className="inline-flex items-center gap-1">
          <Info className="w-3 h-3 text-soc-dim flex-shrink-0" aria-hidden="true" />
          <span>Represents server infrastructure, not a person&apos;s exact location.</span>
        </p>
      </div>
    </section>
  );
};
