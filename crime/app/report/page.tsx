'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MapPin, AlertCircle, CheckCircle2, Navigation, Search, Map as MapIcon, Loader2, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LocationSearch } from '@/components/location-search';

const INCIDENT_CATEGORIES = [
  { value: 'theft', label: 'Theft' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'suspicious_activity', label: 'Suspicious Activity' },
  { value: 'unsafe_zone', label: 'Unsafe Zone' },
  { value: 'other', label: 'Other' },
];

export default function ReportPage() {
  const [formData, setFormData] = useState({
    latitude: '',
    longitude: '',
    category: '',
    description: '',
  });

  const [selectedLandmark, setSelectedLandmark] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);

  // Identity Verification State
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [hashedPhone, setHashedPhone] = useState('');
  const [anonymousToken, setAnonymousToken] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const handleRequestOtp = async () => {
    if (!phone || phone.length < 10) {
      setError('Please enter a valid phone number');
      return;
    }
    setError('');
    setVerifying(true);
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setHashedPhone(data.hashedPhone);
      setOtpSent(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) {
      setError('Please enter the OTP');
      return;
    }
    setError('');
    setVerifying(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hashedPhone, otp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAnonymousToken(data.token);
      localStorage.setItem('safemap_anon_token', data.token);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setUseCurrentLocation(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData((prev) => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        setSelectedLandmark('Current device location');
        setUseCurrentLocation(false);
      },
      () => {
        setError('Unable to get your location. Please search for a landmark or enter coordinates manually.');
        setUseCurrentLocation(false);
      }
    );
  };

  const handleLocationSelect = (loc: { lat: number; lng: number; name: string }) => {
    setFormData((prev) => ({
      ...prev,
      latitude: loc.lat.toString(),
      longitude: loc.lng.toString()
    }));
    setSelectedLandmark(loc.name);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!formData.latitude || !formData.longitude) {
        throw new Error('Please provide a location via search, GPS, or manual entry');
      }

      const lat = parseFloat(formData.latitude);
      const lng = parseFloat(formData.longitude);

      if (isNaN(lat) || isNaN(lng)) {
        throw new Error('Invalid coordinate format. Please enter valid numbers.');
      }

      if (lat < -90 || lat > 90) {
        throw new Error('Latitude must be between -90 and 90');
      }

      if (lng < -180 || lng > 180) {
        throw new Error('Longitude must be between -180 and 180');
      }

      if (!formData.category) {
        throw new Error('Please select an incident category');
      }

      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: lat,
          longitude: lng,
          category: formData.category,
          description: formData.description || null,
          anonymous_token: anonymousToken || localStorage.getItem('safemap_anon_token'),
        }),
      });

      const responseData = await res.json();

      if (!res.ok) {
        throw new Error(responseData.error || `Failed to submit report (${res.status})`);
      }

      setSubmitted(true);
      setFormData({ latitude: '', longitude: '', category: '', description: '' });
      setSelectedLandmark('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => setSubmitted(false), 5000);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-card pb-20">
      {/* Header */}
      <div className="border-b border-border bg-background/50 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
          <Link href="/" className="mb-4 inline-flex items-center gap-2 text-sm text-accent hover:text-accent/80 transition-colors">
            <Navigation className="h-4 w-4" />
            Back to Home
          </Link>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">Report an Incident</h1>
          <p className="mt-1 text-sm text-muted-foreground uppercase tracking-widest font-bold opacity-70">
            Anonymous Community Safety Report
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {/* Progress Card */}
        <Card className="mb-8 border-l-4 border-l-accent bg-accent/5 p-6 shadow-sm overflow-hidden relative">
          <div className="relative z-10 flex gap-4">
            <div className="bg-accent/20 p-3 rounded-full h-fit">
              <AlertCircle className="h-6 w-6 text-accent" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-lg">SafeReport Identity Shield</h3>
              <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                Your privacy is our priority. We use zero-knowledge principles. Your identity, device info, and phone number are never linked to this report.
              </p>
            </div>
          </div>
          <div className="absolute -right-4 -bottom-4 opacity-5 rotate-12">
            <MapPin className="w-32 h-32" />
          </div>
        </Card>

        {submitted && (
          <div className="mb-8 flex items-center gap-4 rounded-xl border border-green-200 bg-green-50 dark:bg-green-900/10 dark:border-green-800/50 p-6 text-green-900 dark:text-green-300 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="bg-green-100 dark:bg-green-800/30 p-2 rounded-full">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="font-bold text-lg">Report Secured & Published</p>
              <p className="text-sm opacity-90 text-green-800 dark:text-green-400/80 mt-0.5">Thank you for helping keep your community safe.</p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-8 flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-5 text-destructive shadow-sm animate-in shake-in duration-300">
            <AlertCircle className="h-6 w-6" />
            <p className="font-medium text-sm">{error}</p>
          </div>
        )}

        <Card className="border border-border bg-card p-1 sm:p-8 shadow-xl overflow-hidden">
          <form onSubmit={handleSubmit} className="space-y-10 p-4 sm:p-0">
            {/* Identity Verification Step */}
            {!anonymousToken && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Shield className="w-4 h-4 text-blue-500" />
                  </div>
                  <h2 className="text-xl font-bold text-foreground">Zero-Knowledge Verification</h2>
                </div>

                {!otpSent ? (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Verify your identity anonymously. Your phone number is hashed and never stored or shared with the report.
                    </p>
                    <Field>
                      <FieldLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Mobile Number</FieldLabel>
                      <div className="flex gap-2">
                        <Input 
                          placeholder="+91 XXXXX XXXXX" 
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="flex-1"
                        />
                        <Button 
                          type="button" 
                          onClick={handleRequestOtp} 
                          disabled={verifying}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Get OTP'}
                        </Button>
                      </div>
                    </Field>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Enter the 6-digit code sent to your device. (Demo: 123456)
                    </p>
                    <Field>
                      <FieldLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Verification Code</FieldLabel>
                      <div className="flex gap-2">
                        <Input 
                          placeholder="000000" 
                          value={otp}
                          maxLength={6}
                          onChange={(e) => setOtp(e.target.value)}
                          className="flex-1 tracking-[0.5em] text-center font-bold"
                        />
                        <Button 
                          type="button" 
                          onClick={handleVerifyOtp} 
                          disabled={verifying}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify'}
                        </Button>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => setOtpSent(false)}
                        className="text-[10px] text-muted-foreground hover:text-foreground uppercase font-bold tracking-widest mt-2"
                      >
                        Change Phone Number
                      </button>
                    </Field>
                  </div>
                )}
                
                <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/10">
                  <p className="text-[10px] text-blue-500 font-bold uppercase tracking-widest leading-relaxed">
                    Identity hashing ensures that the server only sees an anonymous token (e.g., anon_8472). No links to your physical identity exist.
                  </p>
                </div>
              </div>
            )}

            {anonymousToken && (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-green-500/10 border border-green-500/20 animate-in zoom-in-95 duration-500">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                <div>
                  <p className="text-sm font-bold text-green-600">Secure Token Generated</p>
                  <p className="text-[10px] text-green-500/80 font-mono tracking-tighter">ID: {anonymousToken.slice(0, 16)}...</p>
                </div>
              </div>
            )}

            {/* Rest of the form - only visible if verified */}
            <div className={`space-y-10 transition-all duration-500 ${!anonymousToken ? 'opacity-20 pointer-events-none grayscale' : 'opacity-100'}`}>
            {/* Location Section */}
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                  <MapIcon className="w-4 h-4 text-accent" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Incident Location</h2>
              </div>
              
              <div className="grid gap-6">
                <div className="space-y-2">
                  <FieldLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Search Landmark or Area</FieldLabel>
                  <LocationSearch onLocationSelect={handleLocationSelect} />
                </div>

                <div className="relative flex items-center">
                  <div className="flex-grow border-t border-border"></div>
                  <span className="flex-shrink mx-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground bg-card px-2">OR</span>
                  <div className="flex-grow border-t border-border"></div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGetLocation}
                  disabled={useCurrentLocation || loading}
                  className="w-full h-12 border-dashed hover:border-accent hover:bg-accent/5 transition-all gap-2"
                >
                  <Navigation className={`w-4 h-4 ${useCurrentLocation ? 'animate-pulse' : ''}`} />
                  {useCurrentLocation ? 'Pinpointing coordinates...' : 'Use My Current Location'}
                </Button>

                {selectedLandmark && (
                  <div className="flex items-start gap-3 p-4 rounded-xl bg-muted/50 border border-border mt-2 animate-in fade-in slide-in-from-left-2 duration-300">
                    <MapPin className="w-4 h-4 text-accent mt-0.5" />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest leading-none mb-1">Pinned Location</span>
                      <span className="text-sm font-semibold text-foreground leading-tight">{selectedLandmark}</span>
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2 opacity-60 hover:opacity-100 transition-opacity focus-within:opacity-100">
                  <Field>
                    <FieldLabel className="text-xs font-bold uppercase tracking-wider">Latitude</FieldLabel>
                    <Input
                      type="number"
                      step="0.000001"
                      placeholder="e.g., 40.7128"
                      value={formData.latitude}
                      onChange={(e) => setFormData((prev) => ({ ...prev, latitude: e.target.value }))}
                      className="bg-muted/30"
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel className="text-xs font-bold uppercase tracking-wider">Longitude</FieldLabel>
                    <Input
                      type="number"
                      step="0.000001"
                      placeholder="e.g., -74.0060"
                      value={formData.longitude}
                      onChange={(e) => setFormData((prev) => ({ ...prev, longitude: e.target.value }))}
                      className="bg-muted/30"
                      required
                    />
                  </Field>
                </div>
              </div>
            </div>

            {/* Incident Details */}
            <div className="space-y-6 pt-4 border-t border-border/50">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                  <AlertCircle className="w-4 h-4 text-accent" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Incident Details</h2>
              </div>

              <div className="space-y-6">
                <Field>
                  <FieldLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Incident Type *</FieldLabel>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {INCIDENT_CATEGORIES.map((cat) => (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, category: cat.value }))}
                        className={`px-3 py-3 rounded-xl border text-sm font-semibold transition-all text-center
                          ${formData.category === cat.value 
                            ? 'bg-accent border-accent text-white shadow-lg shadow-accent/20 scale-95' 
                            : 'bg-card border-border text-muted-foreground hover:border-accent/40 hover:bg-accent/5'}`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </Field>

                <Field>
                  <FieldLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">What happened? (optional)</FieldLabel>
                  <div className="relative">
                    <Textarea
                      placeholder="Help others stay safe. Describe specific details (without personal info)"
                      maxLength={500}
                      value={formData.description}
                      onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                      className="min-h-[140px] resize-none bg-muted/20 border-border focus:ring-accent"
                      rows={5}
                    />
                    <div className="absolute right-3 bottom-3 text-[10px] font-bold text-muted-foreground bg-background/80 px-2 py-0.5 rounded-full border border-border">
                      {formData.description.length}/500
                    </div>
                  </div>
                </Field>
              </div>
            </div>

            {/* Submit */}
            <Button 
              type="submit" 
              disabled={loading} 
              className="w-full h-14 text-lg font-bold shadow-xl shadow-accent/20 active:scale-[0.98] transition-all"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Submitting Secure Report...</span>
                </div>
              ) : (
                'Publish Anonymous Report'
              )}
            </Button>
            <p className="text-[10px] text-center text-muted-foreground uppercase tracking-widest font-bold">
              By submitting, you confirm this event occurred to the best of your knowledge.
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}
