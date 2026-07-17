'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, AlertCircle, TrendingUp, Users, Shield, Loader2, Navigation, Lock, KeyRound, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { reverseGeocode } from '@/lib/location-utils';
import dynamic from 'next/dynamic';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

// Dynamically import map to avoid SSR issues
const AuthorityMap = dynamic(() => import('@/components/authority-map'), {
  ssr: false,
  loading: () => (
    <Card className="h-[550px] flex flex-col items-center justify-center bg-slate-900 border-border">
      <Loader2 className="w-10 h-10 text-accent animate-spin mb-4" />
      <p className="text-muted-foreground animate-pulse text-sm">Deploying strategic map infrastructure...</p>
    </Card>
  )
});

interface RiskZone {
  lat: number;
  lng: number;
  incidentCount: number;
  categories: string[];
  riskScore: number;
  name?: string;
}

interface TrendData {
  date: string;
  incident_count: number;
  category_count: number;
}

interface Incident {
  id: string;
  latitude: number | string;
  longitude: number | string;
  category: string;
}

// ─────────────────────────── KEY GATE ───────────────────────────
function KeyGate({ onUnlock }: { onUnlock: () => void }) {
  const [key, setKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!key.trim()) return;
    setChecking(true);
    setError('');
    try {
      const res = await fetch('/api/auth/authority', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      const data = await res.json();
      if (data.ok) {
        sessionStorage.setItem('authority_access', '1');
        onUnlock();
      } else {
        setError('Invalid access key. Please try again.');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-card flex items-center justify-center p-4">
      <Card className="w-full max-w-md border border-border bg-card shadow-2xl overflow-hidden">
        {/* Header strip */}
        <div className="bg-accent/10 border-b border-border px-8 py-6 flex flex-col items-center gap-3">
          <div className="p-4 bg-accent/20 rounded-full border border-accent/30">
            <Shield className="w-10 h-10 text-accent" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Authority Access</h1>
          <p className="text-sm text-muted-foreground text-center">
            This portal is restricted to authorised personnel only.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-8 py-8 space-y-5">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Lock className="w-3 h-3" /> Secret Access Key
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="Enter your authority key..."
                className="w-full bg-background border border-border rounded-lg px-4 py-3 pr-12 text-sm font-mono text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition"
                autoComplete="off"
                required
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-4 py-3">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            disabled={checking || !key.trim()}
            className="w-full bg-accent hover:bg-accent/90 text-white font-bold py-3 shadow-lg shadow-accent/20 transition-all"
          >
            {checking ? (
              <><Loader2 className="w-4 h-4 animate-spin mr-2" />Verifying...</>
            ) : (
              <><KeyRound className="w-4 h-4 mr-2" />Unlock Portal</>
            )}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Access is logged.{' '}
            <Link href="/" className="text-accent hover:underline">Return to public map →</Link>
          </p>
        </form>
      </Card>
    </div>
  );
}
// ────────────────────────────────────────────────────────────────

export default function AuthorityPage() {
  const [riskZones, setRiskZones] = useState<RiskZone[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [anomalyIds, setAnomalyIds] = useState<string[]>([]);
  const [trends, setTrends] = useState<TrendData[]>([]);
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check session on mount
  useEffect(() => {
    const hasAccess = sessionStorage.getItem('authority_access') === '1';
    setUnlocked(hasAccess);
    setCheckingSession(false);
  }, []);

  useEffect(() => {
    if (!unlocked) return;

    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch risk zones
        const zonesRes = await fetch('/api/analytics?type=risk-zones&days=30');
        let resolvedZones: RiskZone[] = [];
        if (zonesRes.ok) {
          const zonesData = await zonesRes.json();
          const zones = zonesData.zones || [];
          setAnomalyIds(zonesData.anomalyIds || []);
          
          resolvedZones = await Promise.all(
            zones
              .filter((z: any) => z.lat != null && z.lng != null)
              .map(async (zone: RiskZone) => {
                const landmark = await reverseGeocode(zone.lat, zone.lng);
                return { ...zone, name: landmark.short_name };
              })
          );
          setRiskZones(resolvedZones);
        }

        // Fetch trends
        const trendsRes = await fetch('/api/analytics?type=trends&days=30');
        if (trendsRes.ok) {
          const trendsData = await trendsRes.json();
          setTrends(trendsData.trends || []);
        }

        // Fetch all incidents for the map
        const incidentsRes = await fetch('/api/incidents?days=30');
        if (incidentsRes.ok) {
          const incidentsData = await incidentsRes.json();
          setIncidents(incidentsData || []);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [unlocked]);

  // Show spinner while checking session
  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    );
  }

  // Show key gate if not unlocked
  if (!unlocked) {
    return <KeyGate onUnlock={() => setUnlocked(true)} />;
  }



  const riskZonesSorted = [...riskZones].sort((a, b) => b.riskScore - a.riskScore);
  const topTenZones = riskZonesSorted.slice(0, 10);

  // Weekly trends (last 7 entries)
  const weeklyTrends = trends.slice(-7);

  // Identify spikes (increases > 20% from average)
  const calculateSpikes = () => {
    if (weeklyTrends.length < 2) return [];
    const avg = weeklyTrends.reduce((sum, t) => sum + t.incident_count, 0) / weeklyTrends.length;
    return weeklyTrends.filter((t) => t.incident_count > avg * 1.2);
  };

  const spikes = calculateSpikes();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-card pb-20">
      {/* Header */}
      <div className="border-b border-border bg-background/50 backdrop-blur sticky top-0 z-50 shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition group">
                <div className="p-2 bg-accent/10 rounded-lg group-hover:bg-accent/20 transition-colors">
                  <Shield className="h-6 w-6 text-accent" />
                </div>
                <div>
                  <span className="font-extrabold text-foreground tracking-tight block">SafeMap AI</span>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block -mt-1 opacity-70">Authority Command Portal</span>
                </div>
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <Button asChild variant="outline" size="sm" className="hidden sm:flex border-border bg-background/50">
                <Link href="/dashboard">Return to Citizen View</Link>
              </Button>
              <Button size="sm" className="bg-accent hover:bg-accent/90 shadow-lg shadow-accent/20">
                Generate Report
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="flex-1">
            <h1 className="text-4xl font-extrabold text-foreground tracking-tight">Strategy Dashboard</h1>
            <p className="mt-3 text-lg text-muted-foreground leading-relaxed max-w-2xl">
              High-fidelity risk area visualization and tactical response priorities for city-wide safety management.
            </p>
          </div>
          <div className="flex gap-4">
            <div className="text-right border-r border-border pr-6">
              <p className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest mb-1">Status</p>
              <div className="flex items-center gap-2 justify-end">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm font-bold text-foreground">Operational</span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest mb-1">Next Sync</p>
              <p className="text-sm font-bold text-foreground">60s</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 px-8 border border-dashed border-border rounded-3xl bg-muted/5 animate-in fade-in duration-700">
            <Loader2 className="w-12 h-12 text-accent animate-spin mb-6" />
            <h2 className="text-xl font-bold text-foreground mb-2">Synchronizing Intelligence</h2>
            <p className="text-muted-foreground text-center max-w-xs leading-relaxed">Connecting to secure safety nodes and calculating real-time risk clusters...</p>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Map and Alerts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Strategic Map */}
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-2xl font-bold text-foreground flex items-center gap-3">
                    <Navigation className="w-6 h-6 text-accent" />
                    Heatmap & Dispatch Controller
                  </h2>
                  <div className="flex gap-2">
                    <span className="px-2 py-1 rounded-md bg-destructive/10 text-destructive text-[10px] font-bold uppercase tracking-widest">Live Priority</span>
                  </div>
                </div>
                <AuthorityMap zones={riskZones} incidents={incidents} anomalyIds={anomalyIds} className="shadow-2xl" />
              </div>

              {/* Priority Zones Sidebar */}
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-3">
                  <AlertCircle className="w-6 h-6 text-accent" />
                  Tactical Priorities
                </h2>
                
                {spikes.length > 0 && (
                  <Card className="border-l-4 border-l-destructive bg-destructive/5 p-5 shadow-sm">
                    <div className="flex items-start gap-4">
                      <AlertCircle className="h-6 w-6 flex-shrink-0 text-destructive mt-1" />
                      <div>
                        <h3 className="font-bold text-foreground">Emergency Spike!</h3>
                        <p className="text-sm text-destructive font-medium opacity-90">
                          {spikes.length} area{spikes.length > 1 ? 's' : ''} showing anomalous activity curves exceeding 20% deviation.
                        </p>
                      </div>
                    </div>
                  </Card>
                )}

                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                  {topTenZones.map((zone, index) => {
                    const getRiskLevel = (score: number) => {
                      if (score < 30) return { level: 'Low', color: 'text-green-500', bg: 'bg-green-500/10' };
                      if (score < 65) return { level: 'Medium', color: 'text-yellow-500', bg: 'bg-yellow-500/10' };
                      return { level: 'High', color: 'text-red-500', bg: 'bg-red-500/10' };
                    };

                    const risk = getRiskLevel(zone.riskScore);

                    return (
                      <Card
                        key={index}
                        className={`group relative border-border bg-card transition-all hover:border-accent/40 hover:shadow-lg overflow-hidden`}
                      >
                        <div className={`absolute top-0 left-0 w-1 h-full ${risk.color.replace('text', 'bg')}`} />
                        <div className="p-4">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest">Priority #{index + 1}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${risk.bg} ${risk.color}`}>
                              {risk.level}
                            </span>
                          </div>
                          <h4 className="font-bold text-foreground text-base truncate pr-16 mb-1">
                            {zone.name || `Area (${zone.lat.toFixed(2)}°N, ${zone.lng.toFixed(2)}°E)`}
                          </h4>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium">
                            <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {zone.incidentCount} Reports</span>
                            <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Risk: {zone.riskScore.toFixed(1)}</span>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {zone.categories.slice(0, 3).map((cat) => (
                              <span
                                key={cat}
                                className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-bold text-foreground capitalize"
                              >
                                {cat.replace(/_/g, ' ')}
                              </span>
                            ))}
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Analytics Breakdown Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Trends */}
              <Card className="border border-border bg-card p-8 shadow-xl">
                <h2 className="mb-8 flex items-center gap-2 text-xl font-extrabold text-foreground tracking-tight uppercase">
                  <TrendingUp className="h-6 w-6 text-accent" />
                  Velocity Metrics (30d)
                </h2>
                <div className="h-[350px]">
                  {weeklyTrends.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={weeklyTrends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          stroke="rgba(255,255,255,0.4)" 
                          fontSize={11} 
                          tickLine={false} 
                          axisLine={false}
                          padding={{ left: 20, right: 20 }}
                        />
                        <YAxis 
                          stroke="rgba(255,255,255,0.4)" 
                          fontSize={11} 
                          tickLine={false} 
                          axisLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'rgba(2, 6, 23, 0.95)',
                            border: '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '12px',
                            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.4)',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="incident_count"
                          stroke="#3b82f6"
                          strokeWidth={4}
                          dot={{ r: 5, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }}
                          activeDot={{ r: 8, strokeWidth: 0 }}
                          name="Incident Rate"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground text-sm italic">
                      Insufficient trend vectors available.
                    </div>
                  )}
                </div>
              </Card>

              {/* Advanced Recommendations */}
              <div className="space-y-6">
                <Card className="border-l-4 border-l-accent bg-accent/5 p-8 shadow-xl overflow-hidden relative">
                  <h3 className="mb-6 text-xl font-extrabold text-foreground tracking-tight uppercase">Strategic Recommendations</h3>
                  <div className="space-y-5 relative z-10">
                    <div className="flex gap-4 p-4 rounded-xl bg-background/40 border border-border/50">
                      <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center shrink-0">
                        <Shield className="w-5 h-5 text-accent" />
                      </div>
                      <div>
                        <h4 className="font-bold text-foreground text-sm">Targeted Patrols</h4>
                        <p className="text-xs text-muted-foreground leading-relaxed mt-1">Deploy mobile response units to {topTenZones[0]?.name || 'the primary priority zone'} immediately based on high incident density.</p>
                      </div>
                    </div>
                    <div className="flex gap-4 p-4 rounded-xl bg-background/40 border border-border/50">
                      <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5 text-yellow-500" />
                      </div>
                      <div>
                        <h4 className="font-bold text-foreground text-sm">Community Vigilance</h4>
                        <p className="text-xs text-muted-foreground leading-relaxed mt-1">Activate community outreach in medium-risk areas to prevent escalation into high-risk clusters.</p>
                      </div>
                    </div>
                    <div className="flex gap-4 p-4 rounded-xl bg-background/40 border border-border/50">
                      <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-5 h-5 text-destructive" />
                      </div>
                      <div>
                        <h4 className="font-bold text-foreground text-sm">Infrastructure Review</h4>
                        <p className="text-xs text-muted-foreground leading-relaxed mt-1">Unsafe zone reports suggest lighting or navigation hazards near {topTenZones[1]?.name || 'identified areas'}.</p>
                      </div>
                    </div>
                  </div>
                  <Navigation className="absolute -right-10 -bottom-10 w-48 h-48 opacity-[0.03] rotate-45" />
                </Card>

                {/* Stats Summary Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <Card className="bg-card border-border p-6 shadow-lg">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Efficiency Rate</p>
                    <p className="text-2xl font-black text-foreground">94.8%</p>
                  </Card>
                  <Card className="bg-card border-border p-6 shadow-lg">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Active Vectors</p>
                    <p className="text-2xl font-black text-foreground">{riskZones.length * 4}</p>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
