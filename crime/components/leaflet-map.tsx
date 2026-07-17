'use client';

import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Card } from '@/components/ui/card';
import { AlertCircle, MapPin, Loader2 } from 'lucide-react';
import L from 'leaflet';

// Fix for default marker icons in Leaflet
if (typeof window !== 'undefined') {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });
}

interface Incident {
  id: string;
  latitude: number | string;
  longitude: number | string;
  category: string;
  description?: string;
  created_at: string;
}

interface RiskZone {
  lat: number;
  lng: number;
  riskScore: number;
  incidentCount: number;
  categories?: string[];
  name?: string;
}

// Custom icons based on category
const createIcon = (color: string) => {
  if (typeof window === 'undefined') return null;
  return L.divIcon({
    className: 'custom-div-icon',
    html: `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.5);"></div>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6]
  });
};

const categoryIcons: Record<string, any> = {
  theft: createIcon('#ef4444'),
  harassment: createIcon('#f59e0b'),
  suspicious_activity: createIcon('#eab308'),
  unsafe_zone: createIcon('#ef4444'),
  default: createIcon('#6b7280'),
};

function getZoneStyle(score: number): { color: string; radius: number } {
  if (score >= 65) return { color: '#ef4444', radius: 650 }; // High — red, 650m
  if (score >= 30) return { color: '#f97316', radius: 550 }; // Medium — orange, 550m
  return { color: '#eab308', radius: 450 };                   // Low — yellow, 450m
}

// Component to handle map resizing and centering
function MapController({ incidents }: { incidents: Incident[] }) {
  const map = useMap();
  const initialized = useRef(false);

  useEffect(() => {
    setTimeout(() => {
      map.invalidateSize();
    }, 100);
  }, [map]);

  useEffect(() => {
    if (incidents.length > 0) {
      const bounds = L.latLngBounds(
        incidents.map((i) => [parseFloat(i.latitude as string), parseFloat(i.longitude as string)])
      );
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [incidents, map]);

  return null;
}

export default function LeafletMap({
  incidents,
  onMarkerClick,
  className = '',
}: {
  incidents: Incident[];
  onMarkerClick?: (incident: Incident) => void;
  className?: string;
}) {
  const [mounted, setMounted] = useState(false);
  const [riskZones, setRiskZones] = useState<RiskZone[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch risk zones for heatmap overlay
  useEffect(() => {
    if (!mounted) return;
    fetch('/api/analytics?type=risk-zones&days=30')
      .then((r) => r.json())
      .then((d) => {
        const zones = (d.zones || []).filter(
          (z: any) => z.lat != null && z.lng != null && !isNaN(Number(z.lat)) && !isNaN(Number(z.lng))
        );
        setRiskZones(zones);
      })
      .catch(() => {});
  }, [mounted]);

  if (!mounted) {
    return (
      <Card className={`border border-border overflow-hidden bg-slate-900 ${className}`}>
        <div style={{ height: '500px' }} className="flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-8 h-8 text-accent animate-spin" />
          <p className="text-muted-foreground animate-pulse text-sm">Initializing map engine...</p>
        </div>
      </Card>
    );
  }

  // Default center if no incidents
  const center: [number, number] = incidents.length > 0
    ? [parseFloat(incidents[0].latitude as string), parseFloat(incidents[0].longitude as string)]
    : [40.7128, -74.0060];

  return (
    <div className={`relative ${className}`}>
      <Card className="border border-border overflow-hidden z-0 relative shadow-xl">
        <div style={{ height: '500px', width: '100%', position: 'relative' }}>
          <MapContainer
            center={center}
            zoom={13}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              className="map-tiles"
            />

            <MapController incidents={incidents} />

            {/* Heatmap Zone Circles */}
            {riskZones.map((zone, i) => {
              const lat = Number(zone.lat);
              const lng = Number(zone.lng);
              if (isNaN(lat) || isNaN(lng)) return null;
              const { color, radius } = getZoneStyle(Number(zone.riskScore) || 0);
              return (
                <Circle
                  key={`zone-${i}`}
                  center={[lat, lng]}
                  radius={radius}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 0.25,
                    weight: 2,
                    opacity: 0.8,
                  }}
                >
                  <Popup>
                    <div className="p-1">
                      <p className="font-bold text-sm mb-1">{zone.name || 'Risk Zone'}</p>
                      <p className="text-xs text-muted-foreground">Risk Score: <strong>{Number(zone.riskScore).toFixed(1)}</strong></p>
                      <p className="text-xs text-muted-foreground">{zone.incidentCount} incidents</p>
                    </div>
                  </Popup>
                </Circle>
              );
            })}

            {/* Individual Incident Markers */}
            {incidents.map((incident) => {
              const lat = parseFloat(incident.latitude as string);
              const lng = parseFloat(incident.longitude as string);
              if (isNaN(lat) || isNaN(lng)) return null;

              const icon = categoryIcons[incident.category] || categoryIcons.default;

              return (
                <Marker
                  key={incident.id}
                  position={[lat, lng]}
                  icon={icon}
                  eventHandlers={{
                    click: () => onMarkerClick?.(incident),
                  }}
                >
                  <Popup className="custom-popup">
                    <div className="p-1">
                      <div className="text-sm font-bold capitalize mb-1 flex items-center gap-2">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: incident.category === 'theft' || incident.category === 'unsafe_zone' ? '#ef4444' : '#f59e0b' }}
                        />
                        {incident.category.replace(/_/g, ' ')}
                      </div>
                      {incident.description && (
                        <div className="text-xs text-muted-foreground mb-2 leading-relaxed">
                          {incident.description}
                        </div>
                      )}
                      <div className="text-[10px] text-muted-foreground font-mono flex items-center justify-between border-t border-border mt-2 pt-2">
                        <span>{new Date(incident.created_at).toLocaleDateString()}</span>
                        <span>ID: {incident.id.slice(0, 5)}</span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>

        {incidents.length === 0 && (
          <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-background/40 backdrop-blur-[2px] pointer-events-none">
            <div className="flex flex-col items-center justify-center text-center p-8 bg-card/95 border border-border rounded-xl shadow-2xl max-w-xs">
              <div className="bg-muted p-4 rounded-full mb-4">
                <MapPin className="w-8 h-8 text-muted-foreground opacity-50" />
              </div>
              <p className="font-bold text-lg text-foreground mb-1">No incidents reported</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                There are no reports recorded for this specific area or time period.
              </p>
            </div>
          </div>
        )}
      </Card>

      <div className="mt-3 px-1 flex items-center justify-between">
        <div className="text-xs text-muted-foreground flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 text-accent" />
          <span className="font-medium">{incidents.length} incident{incidents.length !== 1 ? 's' : ''} monitored</span>
        </div>
        {/* Heatmap Legend */}
        <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#eab308] inline-block" />Low</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#f97316] inline-block" />Med</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#ef4444] inline-block" />High</span>
        </div>
      </div>
    </div>
  );
}

export function MapLegend() {
  return (
    <div className="flex items-center gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#eab308]" />Low Risk</span>
      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#f97316]" />Medium</span>
      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#ef4444]" />High Risk</span>
    </div>
  );
}
