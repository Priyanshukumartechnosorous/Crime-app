'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { AlertCircle, MapPin } from 'lucide-react';

interface Incident {
  id: string;
  latitude: number;
  longitude: number;
  category: string;
  description?: string;
  created_at: string;
}

export function IncidentMap({
  incidents,
  onMarkerClick,
  className = '',
}: {
  incidents: Incident[];
  onMarkerClick?: (incident: Incident) => void;
  className?: string;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Calculate bounds for positioning
  const bounds = incidents.length > 0 
    ? {
        minLat: Math.min(...incidents.map(i => i.latitude)),
        maxLat: Math.max(...incidents.map(i => i.latitude)),
        minLng: Math.min(...incidents.map(i => i.longitude)),
        maxLng: Math.max(...incidents.map(i => i.longitude)),
      }
    : { minLat: 40.71, maxLat: 40.82, minLng: -74.01, maxLng: -73.93 };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'theft':
        return '#ef4444';
      case 'harassment':
        return '#f59e0b';
      case 'suspicious_activity':
        return '#eab308';
      case 'unsafe_zone':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const getMarkerPosition = (incident: Incident) => {
    const latRange = bounds.maxLat - bounds.minLat || 1;
    const lngRange = bounds.maxLng - bounds.minLng || 1;
    
    const left = ((incident.longitude - bounds.minLng) / lngRange) * 100;
    const top = ((bounds.maxLat - incident.latitude) / latRange) * 100;
    
    return { left: `${left}%`, top: `${top}%` };
  };

  return (
    <div className={`relative ${className}`}>
      <Card className="border border-border overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="relative w-full bg-slate-900" style={{ minHeight: '500px' }}>
          {/* Map background */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-800 to-slate-900 opacity-50" />
          
          {/* Grid pattern overlay */}
          <svg className="absolute inset-0 w-full h-full opacity-10">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>

          {/* Map text overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <div className="text-slate-600 text-lg font-light mb-2">
                {incidents.length > 0 ? 'Incident Map Area' : 'Map Area'}
              </div>
              <div className="text-slate-700 text-sm">Latitude: {bounds.minLat.toFixed(2)}° to {bounds.maxLat.toFixed(2)}°</div>
              <div className="text-slate-700 text-sm">Longitude: {bounds.minLng.toFixed(2)}° to {bounds.maxLng.toFixed(2)}°</div>
            </div>
          </div>

          {/* Incident markers */}
          {incidents.map((incident) => {
            const pos = getMarkerPosition(incident);
            const color = getCategoryColor(incident.category);
            const isHovered = hoveredId === incident.id;

            return (
              <div
                key={incident.id}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group"
                style={pos}
                onMouseEnter={() => setHoveredId(incident.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onMarkerClick?.(incident)}
              >
                {/* Outer ring */}
                <div
                  className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{
                    width: '32px',
                    height: '32px',
                    backgroundColor: color,
                    opacity: '0.1',
                    left: '-16px',
                    top: '-16px',
                  }}
                />
                
                {/* Main marker */}
                <div
                  className="w-3 h-3 rounded-full border-2 border-white shadow-lg transition-transform group-hover:scale-150"
                  style={{ backgroundColor: color }}
                />

                {/* Tooltip */}
                {isHovered && (
                  <div className="absolute left-6 top-0 bg-background border border-border rounded-lg shadow-xl p-3 w-48 z-10 whitespace-normal">
                    <div className="text-sm font-semibold text-foreground capitalize">
                      {incident.category.replace(/_/g, ' ')}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {incident.description || 'No description'}
                    </div>
                    <div className="text-xs text-muted-foreground mt-2">
                      {new Date(incident.created_at).toLocaleDateString()}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Empty state */}
          {incidents.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <MapPin className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
              <p className="text-muted-foreground">No incidents reported yet</p>
            </div>
          )}
        </div>
      </Card>

      {/* Map info */}
      <div className="mt-2 text-xs text-muted-foreground flex items-center gap-2">
        <AlertCircle className="w-3 h-3" />
        <span>{incidents.length} incident{incidents.length !== 1 ? 's' : ''} shown on map</span>
      </div>
    </div>
  );
}

// Legend component for map
export function MapLegend() {
  return (
    <Card className="border border-border bg-background p-4 space-y-3">
      <h4 className="font-semibold text-foreground">Incident Categories</h4>
      <div className="space-y-2">
        {[
          { category: 'Theft', color: '#ef4444' },
          { category: 'Harassment', color: '#f59e0b' },
          { category: 'Suspicious Activity', color: '#eab308' },
          { category: 'Unsafe Zone', color: '#ef4444' },
        ].map((item) => (
          <div key={item.category} className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="text-sm text-muted-foreground">{item.category}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
