import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_BASE_URL } from '../constants';

interface Incident {
  id: string;
  category: string;
  description?: string;
  created_at: string;
  latitude: string;
  longitude: string;
}

// ── Reverse geocoding via Nominatim ──────────────────────────────────────────
const geocodeCache: Record<string, string> = {};

async function getPlaceName(lat: string, lng: string): Promise<string> {
  const key = `${parseFloat(lat).toFixed(3)}_${parseFloat(lng).toFixed(3)}`;
  if (geocodeCache[key]) return geocodeCache[key];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
      { headers: { 'User-Agent': 'SafeMapAI/1.0' } }
    );
    const data = await res.json();
    const a = data.address || {};
    const name =
      a.neighbourhood || a.suburb || a.town || a.city_district ||
      a.road || a.village || a.city || data.display_name?.split(',')[0] || 'Unknown area';
    geocodeCache[key] = name;
    return name;
  } catch {
    return `${parseFloat(lat).toFixed(2)}°N, ${parseFloat(lng).toFixed(2)}°E`;
  }
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const CATEGORY_COLOR: Record<string, string> = {
  theft:               '#ef4444',
  harassment:          '#f97316',
  suspicious_activity: '#eab308',
  unsafe_zone:         '#ef4444',
};
const CATEGORY_ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  theft:               'bag-remove',
  harassment:          'person-remove',
  suspicious_activity: 'eye',
  unsafe_zone:         'warning',
};

function severityLabel(category: string): { label: string; color: string } {
  if (['theft','unsafe_zone','harassment'].includes(category)) return { label: 'HIGH', color: '#ef4444' };
  if (category === 'suspicious_activity') return { label: 'MED', color: '#f97316' };
  return { label: 'LOW', color: '#eab308' };
}

// ── Summary card ─────────────────────────────────────────────────────────────
function StatCard({ icon, value, label, color }: { icon: keyof typeof Ionicons.glyphMap; value: number | string; label: string; color: string }) {
  return (
    <View style={[statStyles.card, { borderTopColor: color }]}>
      <View style={[statStyles.iconBg, { backgroundColor: color + '22' }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    borderTopWidth: 3,
  },
  iconBg: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  value: { color: '#f8fafc', fontWeight: '800', fontSize: 22 },
  label: { color: '#64748b', fontSize: 10, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' },
});

// ── Main Component ────────────────────────────────────────────────────────────
export default function IncidentsScreen() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [placeNames, setPlaceNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchIncidents = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/incidents`);
      const data = await res.json();
      const list: Incident[] = Array.isArray(data) ? data : [];
      setIncidents(list);

      // Reverse geocode all in parallel (throttled to avoid Nominatim rate limit)
      const names: Record<string, string> = {};
      const chunks = [];
      for (let i = 0; i < list.length; i += 3) chunks.push(list.slice(i, i + 3));
      for (const chunk of chunks) {
        const results = await Promise.all(
          chunk.map(async (inc) => ({
            id: inc.id,
            name: await getPlaceName(inc.latitude, inc.longitude),
          }))
        );
        results.forEach(({ id, name }) => { names[id] = name; });
        await new Promise((r) => setTimeout(r, 400)); // 400ms gap between batches
      }
      setPlaceNames(names);
    } catch {
      setIncidents([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);

  const onRefresh = () => { setRefreshing(true); fetchIncidents(); };

  // Compute stats
  const today = new Date().toDateString();
  const todayCount = incidents.filter(i => new Date(i.created_at).toDateString() === today).length;
  const highRisk = incidents.filter(i => ['theft','unsafe_zone','harassment'].includes(i.category)).length;
  const hotspots = new Set(incidents.map(i =>
    `${parseFloat(i.latitude).toFixed(2)}_${parseFloat(i.longitude).toFixed(2)}`
  )).size;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading incident data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={incidents}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}
        ListHeaderComponent={
          <View>
            {/* Summary cards */}
            <View style={styles.statsGrid}>
              <StatCard icon="list" value={incidents.length} label="Total Reports" color="#3b82f6" />
              <StatCard icon="flame" value={highRisk} label="High Risk" color="#ef4444" />
            </View>
            <View style={styles.statsGrid}>
              <StatCard icon="map" value={hotspots} label="Active Hotspots" color="#f97316" />
              <StatCard icon="today" value={todayCount} label="Reports Today" color="#22c55e" />
            </View>
            <Text style={styles.sectionTitle}>RECENT INCIDENTS</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.center}>
            <Ionicons name="shield-checkmark" size={48} color="#1e293b" />
            <Text style={styles.emptyText}>No incidents reported recently</Text>
          </View>
        }
        renderItem={({ item }) => {
          const color = CATEGORY_COLOR[item.category] || '#6b7280';
          const icon = CATEGORY_ICON[item.category] || 'alert-circle';
          const sev = severityLabel(item.category);
          const place = placeNames[item.id] || '...';

          return (
            <View style={[styles.card, { borderLeftColor: color }]}>
              <View style={styles.cardHeader}>
                <View style={[styles.iconBadge, { backgroundColor: color + '22' }]}>
                  <Ionicons name={icon} size={16} color={color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.category, { color }]}>
                    {item.category.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </Text>
                  <View style={styles.metaRow}>
                    <Ionicons name="location" size={10} color="#64748b" />
                    <Text style={styles.place} numberOfLines={1}>{place}</Text>
                  </View>
                </View>
                <View>
                  <View style={[styles.sevBadge, { backgroundColor: sev.color + '22' }]}>
                    <Text style={[styles.sevText, { color: sev.color }]}>{sev.label}</Text>
                  </View>
                  <Text style={styles.timeAgo}>{timeAgo(item.created_at)}</Text>
                </View>
              </View>
              {item.description ? (
                <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
              ) : null}
            </View>
          );
        }}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  loadingText: { color: '#94a3b8', fontSize: 13 },
  emptyText: { color: '#475569', marginTop: 8, fontSize: 15, textAlign: 'center' },
  statsGrid: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  sectionTitle: {
    color: '#64748b', fontSize: 10, fontWeight: '700',
    letterSpacing: 1.5, textTransform: 'uppercase',
    marginTop: 10, marginBottom: 12,
  },
  card: {
    backgroundColor: '#1e293b', borderRadius: 12,
    padding: 14, marginBottom: 10, borderLeftWidth: 3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconBadge: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  category: { fontWeight: '700', fontSize: 13 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  place: { color: '#64748b', fontSize: 11, flex: 1 },
  sevBadge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, alignSelf: 'flex-end', marginBottom: 3 },
  sevText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  timeAgo: { color: '#475569', fontSize: 10, textAlign: 'right' },
  description: { color: '#94a3b8', fontSize: 12, lineHeight: 18, marginTop: 8 },
});
