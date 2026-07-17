'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, TrendingUp, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface TrendData {
  date: string;
  incident_count: number;
  category_count: number;
}

interface CategoryData {
  category: string;
  count: number;
  percentage: number;
}

interface RiskZone {
  lat: number;
  lng: number;
  incidentCount: number;
  categories: string[];
  riskScore: number;
  name?: string;
}

import { reverseGeocode } from '@/lib/location-utils';

export default function AnalyticsPage() {
  const [trends, setTrends] = useState<TrendData[]>([]);
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [riskZones, setRiskZones] = useState<RiskZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);

        const [trendsRes, categoriesRes, zonesRes] = await Promise.all([
          fetch(`/api/analytics?type=trends&days=${timeRange}`),
          fetch(`/api/analytics?type=categories&days=${timeRange}`),
          fetch(`/api/analytics?type=risk-zones&days=${timeRange}`)
        ]);

        if (trendsRes.ok) {
          const data = await trendsRes.json();
          setTrends(data.trends || []);
        }

        if (categoriesRes.ok) {
          const data = await categoriesRes.json();
          setCategories(data.categories || []);
        }

        if (zonesRes.ok) {
          const data = await zonesRes.json();
          const zones = data.zones || [];
          
          // Resolve landmark names in parallel
          const resolvedZones = await Promise.all(
            zones.map(async (zone: any) => {
              const landmark = await reverseGeocode(
                typeof zone.lat === 'number' ? zone.lat : parseFloat(zone.lat),
                typeof zone.lng === 'number' ? zone.lng : parseFloat(zone.lng)
              );
              return { ...zone, name: landmark.short_name };
            })
          );
          setRiskZones(resolvedZones);
        }
      } catch (error) {
        console.error('Analytics fetch error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 30000);
    return () => clearInterval(interval);
  }, [timeRange]);

  const COLORS = ['#65b741', '#f97316', '#eab308', '#ef4444', '#8b5cf6', '#3b82f6'];

  const riskZonesSorted = [...riskZones].sort((a, b) => b.riskScore - a.riskScore);
  const topRiskZones = riskZonesSorted.slice(0, 5);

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
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="7">Last 7 Days</option>
                <option value="30">Last 30 Days</option>
                <option value="90">Last 90 Days</option>
              </select>
              <Button asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground">Analytics & Insights</h1>
          <p className="mt-2 text-muted-foreground">
            Real-time safety trends, risk zones, and incident analysis
          </p>
        </div>

        {loading ? (
          <Card className="border border-border bg-background p-8 text-center">
            <p className="text-muted-foreground">Loading analytics...</p>
          </Card>
        ) : (
          <div className="space-y-8">
            {/* Trends Chart */}
            <Card className="border border-border bg-background p-6">
              <h2 className="mb-6 flex items-center gap-2 text-xl font-semibold text-foreground">
                <TrendingUp className="h-5 w-5 text-accent" />
                Incident Trends
              </h2>
              {trends.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="date" stroke="var(--color-muted-foreground)" />
                    <YAxis stroke="var(--color-muted-foreground)" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--color-background)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius)',
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="incident_count"
                      stroke="var(--color-accent)"
                      strokeWidth={2}
                      name="Incident Count"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground">No trend data available</p>
              )}
            </Card>

            {/* Category Distribution */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Pie Chart */}
              <Card className="border border-border bg-background p-6">
                <h2 className="mb-6 flex items-center gap-2 text-xl font-semibold text-foreground">
                  <BarChart3 className="h-5 w-5 text-accent" />
                  Incident Categories
                </h2>
                {categories.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={categories}
                        dataKey="count"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ category, percentage }) => {
                          const pct = percentage || 0;
                          return `${category} (${pct.toFixed(0)}%)`;
                        }}
                      >
                        {categories.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-muted-foreground">No category data available</p>
                )}
              </Card>

              {/* Bar Chart */}
              <Card className="border border-border bg-background p-6">
                <h2 className="mb-6 text-xl font-semibold text-foreground">Category Breakdown</h2>
                {categories.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={categories}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                      <XAxis
                        dataKey="category"
                        stroke="var(--color-muted-foreground)"
                        tick={{ fontSize: 12 }}
                      />
                      <YAxis stroke="var(--color-muted-foreground)" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--color-background)',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius)',
                        }}
                      />
                      <Bar dataKey="count" fill="var(--color-accent)" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-muted-foreground">No category data available</p>
                )}
              </Card>
            </div>

            {/* High Risk Zones */}
            <Card className="border border-border bg-background p-6">
              <h2 className="mb-6 text-xl font-semibold text-foreground">High Risk Zones (Top 5)</h2>
              {topRiskZones.length > 0 ? (
                <div className="space-y-4">
                  {topRiskZones.map((zone, index) => {
                    const getRiskColor = (score: number) => {
                      if (score < 30) return 'bg-green-50 dark:bg-green-900/20 border-l-4 border-l-green-500';
                      if (score < 65)
                        return 'bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-l-yellow-500';
                      return 'bg-red-50 dark:bg-red-900/20 border-l-4 border-l-red-500';
                    };

                    // Safely convert values to numbers
                    const safeLat = typeof zone.lat === 'number' ? zone.lat : (parseFloat(zone.lat as any) || 0);
                    const safeLng = typeof zone.lng === 'number' ? zone.lng : (parseFloat(zone.lng as any) || 0);
                    const safeScore = typeof zone.riskScore === 'number' ? zone.riskScore : (parseFloat(zone.riskScore as any) || 0);

                    return (
                      <div key={index} className={`rounded-lg p-4 ${getRiskColor(safeScore)}`}>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-foreground">
                            {zone.name || `Zone ${index + 1}`}
                          </h3>
                          <span className="text-lg font-bold text-foreground">
                            Score: {safeScore.toFixed(1)}/100
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <p className="text-muted-foreground">{zone.incidentCount || 0} incidents</p>
                          <p className="text-muted-foreground">
                            Categories: {zone.categories?.length || 0}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-center text-muted-foreground">No risk zone data available</p>
              )}
            </Card>

            {/* Summary Stats */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card className="border border-border bg-background/50 p-6">
                <p className="text-sm text-muted-foreground">Total Categories</p>
                <p className="text-3xl font-bold text-foreground">{categories.length}</p>
              </Card>
              <Card className="border border-border bg-background/50 p-6">
                <p className="text-sm text-muted-foreground">Risk Zones Identified</p>
                <p className="text-3xl font-bold text-foreground">{riskZones.length}</p>
              </Card>
              <Card className="border border-border bg-background/50 p-6">
                <p className="text-sm text-muted-foreground">Total Incidents</p>
                <p className="text-3xl font-bold text-foreground">
                  {trends.reduce((sum, t) => sum + t.incident_count, 0)}
                </p>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
