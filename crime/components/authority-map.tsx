'use client';

import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Circle, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Shield, MapPin, Loader2, Info, Navigation } from 'lucide-react';
import L from 'leaflet';

// Custom shield icon for police
const shieldIcon = typeof window !== 'undefined' ? L.divIcon({
  className: 'police-shield-icon',
  html: `<div style="background-color: #3b82f6; width: 24px; height: 24px; border-radius: 6px; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 0 10px rgba(59,130,246,0.6);">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        </div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12]
}) : null;

// Anomaly icon for IsolationForest results
const anomalyIcon = typeof window !== 'undefined' ? L.divIcon({
  className: 'anomaly-icon',
  html: `<div class="animate-pulse" style="background-color: #ef4444; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 0 15px rgba(239,68,68,0.8);">
          <span style="color: white; font-weight: bold; font-size: 16px;">⚠️</span>
        </div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14]
}) : null;

interface RiskZone {
  lat: number;
  lng: number;
  incidentCount: number;
  categories: string[];
  riskScore: number;
  name?: string;
}

interface Incident {
  id: string;
  latitude: number | string;
  longitude: number | string;
  category: string;
}

interface PoliceMarker {
  id: string;
  lat: number;
  lng: number;
  timestamp: number;
}

function MapEventsHandler({ 
  markingMode, 
  onMapClick 
}: { 
  markingMode: boolean; 
  onMapClick: (lat: number, lng: number) => void 
}) {
  useMapEvents({
    click(e) {
      if (markingMode) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

function AuthorityMapController({ incidents, zones }: { incidents: Incident[], zones: RiskZone[] }) {
  const map = useMap();
  useEffect(() => {
    if (zones.length > 0 || incidents.length > 0) {
      const allPoints: [number, number][] = [
        ...zones.map(z => [z.lat, z.lng] as [number, number]),
        ...incidents.map(i => [Number(i.latitude), Number(i.longitude)] as [number, number])
      ];
      const bounds = L.latLngBounds(allPoints);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [incidents, zones, map]);
  return null;
}

export default function AuthorityMap({
  zones,
  incidents = [],
  anomalyIds = [],
  className = '',
}: {
  zones: RiskZone[];
  incidents?: Incident[];
  anomalyIds?: string[];
  className?: string;
}) {
  const [mounted, setMounted] = useState(false);
  const [markingMode, setMarkingMode] = useState(false);
  const [policeMarkers, setPoliceMarkers] = useState<PoliceMarker[]>([]);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem('safemap_police_markers');
    if (saved) {
      setPoliceMarkers(JSON.parse(saved));
    }
  }, []);

  const saveMarkers = (markers: PoliceMarker[]) => {
    setPoliceMarkers(markers);
    localStorage.setItem('safemap_police_markers', JSON.stringify(markers));
  };

  const addPoliceMarker = (lat: number, lng: number) => {
    const newMarker: PoliceMarker = {
      id: Math.random().toString(36).substr(2, 9),
      lat,
      lng,
      timestamp: Date.now(),
    };
    saveMarkers([...policeMarkers, newMarker]);
    setMarkingMode(false);
  };

  const removePoliceMarker = (id: string) => {
    saveMarkers(policeMarkers.filter(m => m.id !== id));
  };

  if (!mounted) {
    return (
      <Card className={`border border-border bg-slate-900 ${className}`}>
        <div style={{ height: '500px' }} className="flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-8 h-8 text-accent animate-spin" />
        </div>
      </Card>
    );
  }

  const getZoneColor = (score: number) => {
    if (score > 65) return '#ef4444'; // Red
    if (score > 30) return '#f59e0b'; // Orange
    return '#10b981'; // Green
  };

  return (
    <div className={`relative ${className}`}>
      <Card className="border border-border overflow-hidden shadow-2xl relative">
        <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
          <button
            onClick={() => setMarkingMode(!markingMode)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm shadow-lg transition-all
              ${markingMode 
                ? 'bg-destructive text-white scale-105' 
                : 'bg-accent text-white hover:bg-accent/90'}`}
          >
            <Shield className={`w-4 h-4 ${markingMode ? 'animate-pulse' : ''}`} />
            {markingMode ? 'Click map to place shield' : 'Mark Police Presence'}
          </button>
        </div>

        <div className="absolute bottom-6 left-6 z-[1000] bg-background/90 backdrop-blur-md p-4 rounded-xl border border-border shadow-xl w-48">
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Map Legend</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#ef4444] opacity-50" />
              <span className="text-xs font-semibold">High Risk Zone</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#f59e0b] opacity-50" />
              <span className="text-xs font-semibold">Medium Risk</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#10b981] opacity-50" />
              <span className="text-xs font-semibold">Low Risk</span>
            </div>
            <div className="flex items-center gap-2 pt-1 border-t border-border mt-1">
              <div className="w-4 h-4 rounded bg-blue-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
                <Shield className="w-2.5 h-2.5 text-white" />
              </div>
              <span className="text-xs font-bold text-blue-500">Active Patrol</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center animate-pulse border-2 border-white shadow-lg">
                <span className="text-[10px] text-white">⚠️</span>
              </div>
              <span className="text-xs font-bold text-red-500">Anomaly Flag</span>
            </div>
          </div>
        </div>

        <div style={{ height: '550px', width: '100%' }}>
          <MapContainer
            center={[40.7128, -74.0060]}
            zoom={12}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            <MapEventsHandler markingMode={markingMode} onMapClick={addPoliceMarker} />
            
            <AuthorityMapController incidents={incidents} zones={zones} />

            {incidents.map((incident) => {
              const lat = Number(incident.latitude);
              const lng = Number(incident.longitude);
              if (isNaN(lat) || isNaN(lng)) return null;
              return (
                <Circle
                  key={incident.id}
                  center={[lat, lng]}
                  radius={5}
                  pathOptions={{
                    color: '#64748b',
                    fillColor: '#64748b',
                    fillOpacity: 0.5,
                    weight: 1
                  }}
                />
              );
            })}

            {incidents.filter(inc => anomalyIds.includes(inc.id)).map((anomaly) => {
              const lat = Number(anomaly.latitude);
              const lng = Number(anomaly.longitude);
              if (isNaN(lat) || isNaN(lng)) return null;
              return (
                <Marker
                  key={`anomaly-${anomaly.id}`}
                  position={[lat, lng]}
                  icon={anomalyIcon!}
                >
                  <Popup>
                    <div className="p-1">
                      <p className="text-destructive font-bold text-xs uppercase tracking-widest mb-1">Anomaly Detected</p>
                      <p className="text-sm font-bold text-foreground capitalize">{anomaly.category.replace(/_/g, ' ')}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">Flagged by IsolationForest as unusual report vector.</p>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {zones.map((zone, i) => (
              <Circle
                key={i}
                center={[zone.lat, zone.lng]}
                radius={Math.max(300, Math.min(1500, zone.incidentCount * 100))} // Adaptive radius
                pathOptions={{
                  color: getZoneColor(zone.riskScore),
                  fillColor: getZoneColor(zone.riskScore),
                  fillOpacity: 0.35,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="p-1">
                    <h4 className="text-sm font-bold mb-1">{zone.name || `Area (${zone.lat.toFixed(2)}°N, ${zone.lng.toFixed(2)}°E)`}</h4>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div className="bg-muted p-2 rounded-lg">
                        <p className="text-[10px] uppercase font-bold text-muted-foreground">Risk Score</p>
                        <p className={`text-sm font-bold ${zone.riskScore > 65 ? 'text-destructive' : 'text-accent'}`}>{zone.riskScore.toFixed(1)}</p>
                      </div>
                      <div className="bg-muted p-2 rounded-lg">
                        <p className="text-[10px] uppercase font-bold text-muted-foreground">Reports</p>
                        <p className="text-sm font-bold">{zone.incidentCount}</p>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Circle>
            ))}

            {policeMarkers.map((marker) => (
              <Marker
                key={marker.id}
                position={[marker.lat, marker.lng]}
                icon={shieldIcon!}
              >
                <Popup>
                  <div className="p-2 text-center">
                    <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-full w-fit mx-auto mb-2">
                      <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <p className="text-sm font-bold text-blue-600">Active Police Patrol</p>
                    <p className="text-[10px] text-muted-foreground mt-1">Dispatched: {new Date(marker.timestamp).toLocaleTimeString()}</p>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      onClick={() => removePoliceMarker(marker.id)}
                      className="mt-3 w-full h-8 px-2"
                    >
                      End Patrol
                    </Button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </Card>
    </div>
  );
}
