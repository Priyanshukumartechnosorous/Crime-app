'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MapLegend } from '@/components/incident-map';
import dynamic from 'next/dynamic';

const IncidentMap = dynamic(
  () => import('@/components/leaflet-map'),
  { ssr: false, loading: () => <div className="h-[500px] bg-slate-900 border border-border rounded-lg flex items-center justify-center text-muted-foreground animate-pulse">Loading map...</div> }
);
import { AreaInsights } from '@/components/area-insights';
import { Card } from '@/components/ui/card';

interface Incident {
  id: string;
  latitude: number;
  longitude: number;
  category: string;
  description?: string;
  created_at: string;
}

interface AreaData {
  totalIncidents: number;
  riskScore: number;
  categoryBreakdown: Array<{ category: string; count: number }>;
  trend: 'increasing' | 'stable' | 'decreasing';
}

export default function DashboardPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [areaData, setAreaData] = useState<AreaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mapCenter, setMapCenter] = useState<[number, number]>([40.7128, -74.006]);
  const [selectedArea, setSelectedArea] = useState<string>('downtown');

  // Initialize database
  useEffect(() => {
    const initDB = async () => {
      try {
        const res = await fetch('/api/init');
        if (!res.ok) throw new Error('Failed to initialize database');
      } catch (err) {
        console.error('DB init error:', err);
      }
    };
    initDB();
  }, []);

  // Fetch incidents
  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/incidents?days=30');
        if (!res.ok) throw new Error(`Failed to fetch incidents: ${res.status}`);
        const data = await res.json();
        console.log('[v0] Fetched incidents:', data);
        setIncidents(Array.isArray(data) ? data : []);
        setError('');
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to load incidents';
        console.error('[v0] Error fetching incidents:', errorMsg);
        setError(errorMsg);
        setIncidents([]);
      } finally {
        setLoading(false);
      }
    };

    fetchIncidents();
    
    // Refresh every 30 seconds to show new reports
    const interval = setInterval(fetchIncidents, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch area data for selected area
  useEffect(() => {
    const fetchAreaData = async () => {
      try {
        const coords = selectedArea === 'downtown' 
          ? { lat: 40.7128, lng: -74.006 }
          : { lat: 40.758, lng: -73.985 };

        const res = await fetch(
          `/api/analytics?type=area-stats&lat=${coords.lat}&lng=${coords.lng}&radius=0.1&days=30`
        );
        if (!res.ok) throw new Error('Failed to fetch area data');
        const data = await res.json();
        setAreaData(data);
      } catch (err) {
        console.error('Area data error:', err);
        setAreaData(null);
      }
    };

    fetchAreaData();
  }, [selectedArea]);

  const handleAreaSelect = (area: string) => {
    setSelectedArea(area);
    if (area === 'downtown') {
      setMapCenter([40.7128, -74.006]);
    } else {
      setMapCenter([40.758, -73.985]);
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/incidents?days=30');
      if (!res.ok) throw new Error('Failed to fetch incidents');
      const data = await res.json();
      setIncidents(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-card">
      {/* Header */}
      <div className="border-b border-border bg-background/50 backdrop-blur sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition">
                <MapPin className="h-6 w-6 text-accent" />
                <span className="font-semibold text-foreground">SafeMap AI</span>
              </Link>
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button asChild size="sm">
                <Link href="/report">Report Incident</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Error Message */}
        {error && (
          <Card className="mb-6 border-l-4 border-l-destructive bg-destructive/5 p-4 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
            <div>
              <p className="font-semibold text-foreground">Error loading data</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
          </Card>
        )}

        {/* Stats Overview */}
        <div className="mb-8 grid gap-4 md:grid-cols-4">
          <Card className="border border-border bg-background/50 p-4">
            <p className="text-sm text-muted-foreground">Total Incidents</p>
            <p className="text-2xl font-bold text-foreground">{incidents.length}</p>
          </Card>
          <Card className="border border-border bg-background/50 p-4">
            <p className="text-sm text-muted-foreground">Last 30 Days</p>
            <p className="text-2xl font-bold text-foreground">
              {incidents.filter((i) => {
                const days = (Date.now() - new Date(i.created_at).getTime()) / (24 * 60 * 60 * 1000);
                return days <= 30;
              }).length}
            </p>
          </Card>
          <Card className="border border-border bg-background/50 p-4">
            <p className="text-sm text-muted-foreground">Categories</p>
            <p className="text-2xl font-bold text-foreground">
              {new Set(incidents.map((i) => i.category)).size}
            </p>
          </Card>
          <Card className="border border-border bg-background/50 p-4">
            <p className="text-sm text-muted-foreground">Status</p>
            <p className="text-lg font-bold text-accent">Active</p>
          </Card>
        </div>

        {/* Area Selection */}
        <div className="mb-8 flex gap-2">
          <Button
            variant={selectedArea === 'downtown' ? 'default' : 'outline'}
            onClick={() => handleAreaSelect('downtown')}
          >
            Downtown
          </Button>
          <Button
            variant={selectedArea === 'midtown' ? 'default' : 'outline'}
            onClick={() => handleAreaSelect('midtown')}
          >
            Midtown
          </Button>
        </div>

        {/* Map Section */}
        {loading ? (
          <Card className="border border-border bg-background p-8 text-center">
            <p className="text-muted-foreground">Loading incidents...</p>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Map */}
            <div className="lg:col-span-2">
              <IncidentMap
                incidents={incidents}
                onMarkerClick={setSelectedIncident}
              />
            </div>

            {/* Right Sidebar */}
            <div className="space-y-6">
              {/* Area Insights */}
              <AreaInsights data={areaData} title={selectedArea === 'downtown' ? 'Downtown Area' : 'Midtown Area'} />

              {/* Map Legend */}
              <MapLegend />

              {/* Selected Incident */}
              {selectedIncident && (
                <Card className="border border-accent bg-accent/5 p-4 space-y-3">
                  <h4 className="font-semibold text-foreground">Selected Incident</h4>
                  <div>
                    <p className="text-xs text-muted-foreground">Category</p>
                    <p className="font-semibold text-foreground capitalize">
                      {selectedIncident.category.replace(/_/g, ' ')}
                    </p>
                  </div>
                  {selectedIncident.description && (
                    <div>
                      <p className="text-xs text-muted-foreground">Description</p>
                      <p className="text-sm text-foreground">{selectedIncident.description}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-muted-foreground">Reported</p>
                    <p className="text-sm text-foreground">
                      {new Date(selectedIncident.created_at).toLocaleDateString()} at{' '}
                      {new Date(selectedIncident.created_at).toLocaleTimeString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Coordinates</p>
                    <p className="text-xs text-foreground font-mono">
                      {(parseFloat(selectedIncident.latitude as any) || 0).toFixed(4)}, {(parseFloat(selectedIncident.longitude as any) || 0).toFixed(4)}
                    </p>
                  </div>
                </Card>
              )}
            </div>
          </div>
        )}

        {/* Privacy Notice */}
        <div className="mt-12 rounded-lg border border-border bg-background/50 p-6">
          <div className="flex gap-4">
            <AlertCircle className="h-6 w-6 flex-shrink-0 text-accent" />
            <div>
              <h3 className="font-semibold text-foreground">Privacy & Transparency</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                All incident data displayed is aggregated and anonymized. No personal information is collected or displayed. 
                SafeMap AI respects community privacy while providing actionable safety insights. 
                Location data is approximate and shown to protect reporter anonymity.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
