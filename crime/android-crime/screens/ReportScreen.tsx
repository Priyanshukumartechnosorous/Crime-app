import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { API_BASE_URL } from '../constants';

type LocationMode = 'live' | 'manual';

const CATEGORIES = [
  { id: 'theft',               label: 'Theft',               icon: 'bag-remove'    as const },
  { id: 'harassment',          label: 'Harassment',          icon: 'person-remove' as const },
  { id: 'suspicious_activity', label: 'Suspicious Activity', icon: 'eye'           as const },
  { id: 'unsafe_zone',         label: 'Unsafe Zone',         icon: 'warning'       as const },
];

// ── Nominatim forward geocoding ───────────────────────────────────────────────
async function searchPlace(query: string): Promise<{ lat: number; lng: number; display: string } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
    const res = await fetch(url, { headers: { 'User-Agent': 'SafeMapAI/1.0' } });
    const data = await res.json();
    if (data.length === 0) return null;
    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      display: data[0].display_name.split(',').slice(0, 2).join(', '),
    };
  } catch {
    return null;
  }
}

export default function ReportScreen() {
  const [category, setCategory]         = useState('');
  const [description, setDescription]   = useState('');
  const [mode, setMode]                  = useState<LocationMode>('live');
  const [manualQuery, setManualQuery]    = useState('');
  const [searching, setSearching]        = useState(false);
  const [confirmedPlace, setConfirmedPlace] = useState<{ lat: number; lng: number; display: string } | null>(null);
  const [liveCoords, setLiveCoords]      = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating]          = useState(false);
  const [submitting, setSubmitting]      = useState(false);
  const [success, setSuccess]            = useState(false);

  // ── Live GPS ─────────────────────────────────────────────────────────────
  const detectLiveLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Enable location to auto-fill coordinates.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLiveCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      setConfirmedPlace(null);
    } catch {
      Alert.alert('Error', 'Could not get location.');
    } finally {
      setLocating(false);
    }
  };

  // ── Nominatim search ─────────────────────────────────────────────────────
  const handleSearch = async () => {
    if (!manualQuery.trim()) return;
    setSearching(true);
    setConfirmedPlace(null);
    const result = await searchPlace(manualQuery.trim());
    if (result) {
      setConfirmedPlace(result);
    } else {
      Alert.alert('Not found', 'Could not find that location. Try a more specific name.');
    }
    setSearching(false);
  };

  // ── Resolve coords from active mode ──────────────────────────────────────
  const resolvedCoords = mode === 'live' ? liveCoords : confirmedPlace;

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!category) { Alert.alert('Missing', 'Please select an incident type.'); return; }
    if (!resolvedCoords) {
      Alert.alert('Missing', mode === 'live' ? 'Tap "Detect Location" first.' : 'Search and confirm a place first.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/incidents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: resolvedCoords.lat,
          longitude: resolvedCoords.lng,
          category,
          description: description.trim() || null,
        }),
      });
      if (res.ok) {
        setSuccess(true);
        setCategory('');
        setDescription('');
        setManualQuery('');
        setLiveCoords(null);
        setConfirmedPlace(null);
        setTimeout(() => setSuccess(false), 4000);
      } else {
        Alert.alert('Error', 'Failed to submit. Please try again.');
      }
    } catch {
      Alert.alert('Network error', 'Could not connect to server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0f172a' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Privacy banner */}
        <View style={styles.privacyBanner}>
          <Ionicons name="shield-checkmark" size={14} color="#3b82f6" />
          <Text style={styles.privacyText}>Anonymous reporting — no personal data stored.</Text>
        </View>

        {success && (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={14} color="#22c55e" />
            <Text style={styles.successText}>Report submitted successfully!</Text>
          </View>
        )}

        {/* Category */}
        <Text style={styles.label}>Incident Type</Text>
        <View style={styles.categoryGrid}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={[styles.categoryBtn, category === c.id && styles.categoryBtnActive]}
              onPress={() => setCategory(c.id)}
              activeOpacity={0.75}
            >
              <Ionicons name={c.icon} size={20} color={category === c.id ? '#3b82f6' : '#64748b'} />
              <Text style={[styles.categoryLabel, category === c.id && styles.categoryLabelActive]}>
                {c.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Location mode toggle */}
        <Text style={styles.label}>Location</Text>
        <View style={styles.toggleRow}>
          {(['live', 'manual'] as LocationMode[]).map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.toggleBtn, mode === m && styles.toggleBtnActive]}
              onPress={() => { setMode(m); setConfirmedPlace(null); setLiveCoords(null); }}
            >
              <Ionicons
                name={m === 'live' ? 'navigate' : 'search'}
                size={14}
                color={mode === m ? '#3b82f6' : '#64748b'}
              />
              <Text style={[styles.toggleLabel, mode === m && styles.toggleLabelActive]}>
                {m === 'live' ? 'Use Live GPS' : 'Enter Manually'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Live GPS */}
        {mode === 'live' && (
          <View style={styles.section}>
            <TouchableOpacity style={styles.detectBtn} onPress={detectLiveLocation} disabled={locating}>
              {locating
                ? <ActivityIndicator size="small" color="#fff" />
                : <Ionicons name="navigate" size={16} color="#fff" />}
              <Text style={styles.detectBtnText}>
                {locating ? 'Detecting...' : 'Detect My Location'}
              </Text>
            </TouchableOpacity>
            {liveCoords && (
              <View style={styles.confirmedBox}>
                <Ionicons name="location" size={14} color="#22c55e" />
                <Text style={styles.confirmedText}>
                  📍 {liveCoords.lat.toFixed(5)}°N, {liveCoords.lng.toFixed(5)}°E — GPS confirmed
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Manual entry */}
        {mode === 'manual' && (
          <View style={styles.section}>
            <View style={styles.searchRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginRight: 8 }]}
                value={manualQuery}
                onChangeText={setManualQuery}
                placeholder="e.g. ABES College, Sector 62, Ghaziabad"
                placeholderTextColor="#475569"
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              <TouchableOpacity
                style={styles.searchBtn}
                onPress={handleSearch}
                disabled={searching || !manualQuery.trim()}
              >
                {searching
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Ionicons name="search" size={18} color="#fff" />}
              </TouchableOpacity>
            </View>
            {confirmedPlace && (
              <View style={styles.confirmedBox}>
                <Ionicons name="location" size={14} color="#22c55e" />
                <Text style={styles.confirmedText}>📍 Located: {confirmedPlace.display}</Text>
              </View>
            )}
          </View>
        )}

        {/* Description */}
        <Text style={styles.label}>Description (optional)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Briefly describe what happened..."
          placeholderTextColor="#475569"
          multiline
          numberOfLines={4}
        />

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitBtn, (submitting || !category || !resolvedCoords) && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={submitting || !category || !resolvedCoords}
          activeOpacity={0.85}
        >
          {submitting
            ? <ActivityIndicator size="small" color="#fff" />
            : <><Ionicons name="send" size={15} color="#fff" /><Text style={styles.submitText}>Submit Anonymous Report</Text></>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40 },
  privacyBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#1e3a5f', borderRadius: 10, padding: 12, marginBottom: 16,
  },
  privacyText: { color: '#93c5fd', fontSize: 12, flex: 1 },
  successBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#14532d', borderRadius: 10, padding: 12, marginBottom: 16,
  },
  successText: { color: '#86efac', fontSize: 12, flex: 1, fontWeight: '600' },
  label: {
    color: '#94a3b8', fontSize: 10, fontWeight: '700',
    letterSpacing: 1.2, textTransform: 'uppercase',
    marginBottom: 10, marginTop: 18,
  },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  categoryBtn: {
    flex: 1, minWidth: '45%', backgroundColor: '#1e293b', borderRadius: 10,
    padding: 14, alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: '#334155',
  },
  categoryBtnActive: { borderColor: '#3b82f6', backgroundColor: '#1e3a5f' },
  categoryLabel: { color: '#64748b', fontSize: 11, fontWeight: '600', textAlign: 'center' },
  categoryLabelActive: { color: '#93c5fd' },
  toggleRow: { flexDirection: 'row', gap: 10 },
  toggleBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#1e293b', borderRadius: 10, padding: 12,
    borderWidth: 1.5, borderColor: '#334155',
  },
  toggleBtnActive: { borderColor: '#3b82f6', backgroundColor: '#1e3a5f' },
  toggleLabel: { color: '#64748b', fontWeight: '600', fontSize: 12 },
  toggleLabelActive: { color: '#93c5fd' },
  section: { marginTop: 12, gap: 10 },
  detectBtn: {
    backgroundColor: '#3b82f6', borderRadius: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, padding: 14,
  },
  detectBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  searchRow: { flexDirection: 'row', alignItems: 'center' },
  input: {
    backgroundColor: '#1e293b', borderRadius: 10, borderWidth: 1,
    borderColor: '#334155', color: '#f8fafc', fontSize: 13, padding: 13,
  },
  textArea: { textAlignVertical: 'top', minHeight: 100, marginTop: 0 },
  searchBtn: {
    backgroundColor: '#3b82f6', borderRadius: 10,
    width: 48, height: 48, alignItems: 'center', justifyContent: 'center',
  },
  confirmedBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    backgroundColor: '#14532d33', borderRadius: 10, padding: 10,
    borderWidth: 1, borderColor: '#22c55e33',
  },
  confirmedText: { color: '#86efac', fontSize: 12, flex: 1, lineHeight: 18 },
  submitBtn: {
    backgroundColor: '#3b82f6', borderRadius: 12, padding: 16, marginTop: 24,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  submitBtnDisabled: { backgroundColor: '#1e3a5f', opacity: 0.6 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
