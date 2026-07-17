import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Ionicons } from '@expo/vector-icons';
import { API_BASE_URL } from '../constants';

// ── Config ────────────────────────────────────────────────────────────────────
const GEOFENCE_RADIUS_M = 400;
const POLL_INTERVAL_MS  = 10_000;

interface Incident {
  id: string;
  latitude: string | number;
  longitude: string | number;
  category: string;
  created_at: string;
}

interface RiskZone {
  lat: number;
  lng: number;
  riskScore: number;
  incidentCount: number;
  name?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isHighRisk(category: string): boolean {
  return ['theft', 'unsafe_zone', 'harassment'].includes(category.toLowerCase());
}

function incidentColor(category: string): string {
  if (['theft', 'unsafe_zone', 'harassment'].includes(category.toLowerCase())) return '#ef4444';
  if (category.toLowerCase() === 'suspicious_activity') return '#f97316';
  return '#eab308';
}

// ── Leaflet HTML template ─────────────────────────────────────────────────────
function buildLeafletHTML(
  lat: number,
  lng: number,
  incidents: Incident[],
  zones: RiskZone[]
): string {
  const incidentCircles = incidents
    .map((inc) => {
      const iLat = Number(inc.latitude);
      const iLng = Number(inc.longitude);
      if (isNaN(iLat) || isNaN(iLng)) return '';
      const color = incidentColor(inc.category);
      const radius = isHighRisk(inc.category) ? 500 : 350;
      return `L.circle([${iLat}, ${iLng}], { radius: ${radius}, color: '${color}', fillColor: '${color}', fillOpacity: 0.25, weight: 1.5 }).addTo(map);`;
    })
    .join('\n');

  const zoneCircles = zones
    .map((z, i) => {
      const color = z.riskScore >= 65 ? '#ef4444' : z.riskScore >= 30 ? '#f97316' : '#eab308';
      const radius = z.riskScore >= 65 ? 650 : z.riskScore >= 30 ? 550 : 450;
      const name = z.name ? z.name.replace(/'/g, "\\'") : 'Risk Zone';
      return `L.circle([${z.lat}, ${z.lng}], { radius: ${radius}, color: '${color}', fillColor: '${color}', fillOpacity: 0.15, weight: 2, dashArray: '6 3' })
        .bindPopup('<b>${name}</b><br>Risk Score: ${z.riskScore.toFixed(0)}<br>Incidents: ${z.incidentCount}')
        .addTo(map);`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #map { width: 100%; height: 100%; background: #0f172a; }
    .leaflet-control-attribution { font-size: 8px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', { zoomControl: true, attributionControl: true }).setView([${lat}, ${lng}], 15);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // User location marker
    var userIcon = L.divIcon({
      className: '',
      html: '<div style="width:16px;height:16px;background:#3b82f6;border:3px solid white;border-radius:50%;box-shadow:0 0 8px rgba(59,130,246,0.6);"></div>',
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
    var userMarker = L.marker([${lat}, ${lng}], { icon: userIcon, zIndexOffset: 1000 })
      .bindPopup('📍 Your Location')
      .addTo(map);

    // Incident circles
    ${incidentCircles}

    // ML zone overlays
    ${zoneCircles}

    // Listen for location updates from React Native
    document.addEventListener('message', function(e) {
      try {
        var data = JSON.parse(e.data);
        if (data.type === 'updateLocation') {
          userMarker.setLatLng([data.lat, data.lng]);
        }
        if (data.type === 'centerOnUser') {
          map.setView([data.lat, data.lng], 15);
        }
      } catch(err) {}
    });
    window.addEventListener('message', function(e) {
      try {
        var data = JSON.parse(e.data);
        if (data.type === 'updateLocation') userMarker.setLatLng([data.lat, data.lng]);
        if (data.type === 'centerOnUser') map.setView([data.lat, data.lng], 15);
      } catch(err) {}
    });
  </script>
</body>
</html>`;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function MapScreen() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [zones, setZones]         = useState<RiskZone[]>([]);
  const [location, setLocation]   = useState<Location.LocationObject | null>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [inRedZone, setInRedZone] = useState(false);
  const [mapKey, setMapKey]       = useState(0); // force WebView re-render after data loads

  const alerted  = useRef<Set<string>>(new Set());
  const pollRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const webRef   = useRef<WebView>(null);

  // ── Fetch data ─────────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    try {
      const [incRes, zoneRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/incidents`),
        fetch(`${API_BASE_URL}/api/analytics?type=risk-zones&days=30`),
      ]);
      const incData  = await incRes.json();
      const zoneData = await zoneRes.json();
      setIncidents(Array.isArray(incData) ? incData : []);
      setZones(
        (zoneData.zones || []).filter(
          (z: any) => z.lat != null && z.lng != null && !isNaN(Number(z.lat)) && !isNaN(Number(z.lng))
        )
      );
    } catch {
      // non-fatal
    }
  }, []);

  // ── Push notification ──────────────────────────────────────────────────────
  const sendAlert = useCallback(async (label: string) => {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '⚠️ High-Risk Zone Nearby',
        body: `You are entering a high-risk zone: ${label}. Stay alert!`,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: null,
    });
  }, []);

  // ── Geofence ───────────────────────────────────────────────────────────────
  const checkGeofence = useCallback(
    (loc: Location.LocationObject, curIncidents: Incident[], curZones: RiskZone[]) => {
      const { latitude: uLat, longitude: uLng } = loc.coords;
      let inside = false;

      for (const inc of curIncidents) {
        if (!isHighRisk(inc.category)) continue;
        const iLat = Number(inc.latitude);
        const iLng = Number(inc.longitude);
        if (isNaN(iLat) || isNaN(iLng)) continue;
        const dist = haversineMeters(uLat, uLng, iLat, iLng);
        const key  = `inc_${inc.id}`;
        if (dist <= GEOFENCE_RADIUS_M) {
          inside = true;
          if (!alerted.current.has(key)) {
            alerted.current.add(key);
            sendAlert(inc.category.replace(/_/g, ' '));
          }
        } else if (dist > GEOFENCE_RADIUS_M * 2) {
          alerted.current.delete(key);
        }
      }

      for (const zone of curZones) {
        if (zone.riskScore < 65) continue;
        const dist = haversineMeters(uLat, uLng, zone.lat, zone.lng);
        const key  = `zone_${zone.lat.toFixed(4)}_${zone.lng.toFixed(4)}`;
        if (dist <= GEOFENCE_RADIUS_M) {
          inside = true;
          if (!alerted.current.has(key)) {
            alerted.current.add(key);
            sendAlert(zone.name || 'this area');
          }
        } else if (dist > GEOFENCE_RADIUS_M * 2) {
          alerted.current.delete(key);
        }
      }
      setInRedZone(inside);
    },
    [sendAlert]
  );

  // ── Mount ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      await Notifications.requestPermissionsAsync();

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission is required. Enable it in Settings.');
        setLoading(false);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLocation(loc);

      await fetchData();
      setLoading(false);
      setMapKey((k) => k + 1); // trigger WebView rebuild with real data

      pollRef.current = setInterval(async () => {
        try {
          const fresh = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          setLocation(fresh);
          // Push location update to WebView (no full reload)
          webRef.current?.postMessage(
            JSON.stringify({ type: 'updateLocation', lat: fresh.coords.latitude, lng: fresh.coords.longitude })
          );
          setIncidents((prev) => { checkGeofence(fresh, prev, zones); return prev; });
        } catch {}
      }, POLL_INTERVAL_MS);
    })();

    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  useEffect(() => {
    if (location && (incidents.length > 0 || zones.length > 0)) {
      checkGeofence(location, incidents, zones);
    }
  }, [incidents, zones]);

  const centerOnUser = () => {
    if (location) {
      webRef.current?.postMessage(
        JSON.stringify({ type: 'centerOnUser', lat: location.coords.latitude, lng: location.coords.longitude })
      );
    }
  };

  // ── Loading / Error states ─────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Acquiring location & loading map...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Ionicons name="location-outline" size={40} color="#ef4444" />
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const userLat = location?.coords.latitude  ?? 28.6139;
  const userLng = location?.coords.longitude ?? 77.2090;
  const html    = buildLeafletHTML(userLat, userLng, incidents, zones);

  return (
    <View style={styles.container}>
      {/* Red zone alert banner */}
      {inRedZone && (
        <View style={styles.alertBanner}>
          <Ionicons name="warning" size={14} color="#fff" />
          <Text style={styles.alertBannerText}>⚠️ You are inside a high-risk zone — stay alert!</Text>
        </View>
      )}

      <WebView
        key={mapKey}
        ref={webRef}
        style={styles.map}
        originWhitelist={['*']}
        source={{ html }}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        renderLoading={() => (
          <View style={[styles.center, StyleSheet.absoluteFillObject, { backgroundColor: '#0f172a' }]}>
            <ActivityIndicator size="large" color="#3b82f6" />
          </View>
        )}
      />

      {/* Center-on-me FAB */}
      <TouchableOpacity style={styles.fab} onPress={centerOnUser} activeOpacity={0.85}>
        <Ionicons name="navigate" size={20} color="#fff" />
      </TouchableOpacity>

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>RISK ZONES</Text>
        {[['#ef4444', 'High'], ['#f97316', 'Medium'], ['#eab308', 'Low']].map(([c, l]) => (
          <View key={l} style={styles.legendRow}>
            <View style={[styles.dot, { backgroundColor: c }]} />
            <Text style={styles.legendLabel}>{l}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#0f172a' },
  map:            { flex: 1 },
  center:         { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f172a', padding: 24, gap: 12 },
  loadingText:    { color: '#94a3b8', fontSize: 14 },
  errorText:      { color: '#ef4444', textAlign: 'center', fontSize: 14, lineHeight: 22 },
  alertBanner: {
    backgroundColor: '#ef4444', flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 16,
  },
  alertBannerText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  fab: {
    position: 'absolute', bottom: 110, right: 16,
    backgroundColor: '#3b82f6', width: 46, height: 46, borderRadius: 23,
    alignItems: 'center', justifyContent: 'center', elevation: 6,
  },
  legend: {
    position: 'absolute', bottom: 20, left: 16,
    backgroundColor: 'rgba(15,23,42,0.93)', borderRadius: 12,
    padding: 12, borderWidth: 1, borderColor: '#1e293b',
  },
  legendTitle: { color: '#64748b', fontSize: 9, fontWeight: '700', letterSpacing: 1.5, marginBottom: 6 },
  legendRow:   { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  dot:         { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  legendLabel: { color: '#f8fafc', fontSize: 12, fontWeight: '600' },
});
