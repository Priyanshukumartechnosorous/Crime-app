'use client';

import Link from 'next/link';
import { MapPin, TrendingUp, Shield, Users, ArrowRight, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-card">
      {/* Navigation Header */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
                <MapPin className="h-5 w-5 text-accent-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">SafeMap AI</span>
            </Link>
            <div className="hidden items-center gap-8 md:flex">
              <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition">
                Dashboard
              </Link>
              <Link href="/report" className="text-sm text-muted-foreground hover:text-foreground transition">
                Report
              </Link>
              <Link href="/analytics" className="text-sm text-muted-foreground hover:text-foreground transition">
                Analytics
              </Link>
              <Button asChild>
                <Link href="/authority">Authority Portal</Link>
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-secondary/50 px-4 py-2">
            <AlertCircle className="h-4 w-4 text-accent" />
            <span className="text-sm text-foreground">AI-powered safety insights for communities</span>
          </div>
          
          <div className="space-y-4">
            <h1 className="text-balance text-5xl font-bold tracking-tight text-foreground sm:text-6xl">
              Safety at Every Step
            </h1>
            <p className="text-balance text-lg text-muted-foreground">
              Real-time incident reporting and risk analytics powered by community data. 
              Make informed decisions with SafeMap AI.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <Button asChild size="lg">
              <Link href="/dashboard">
                Explore Map
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/report">
                Report an Incident
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="border-t border-border bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mb-12 space-y-4">
            <h2 className="text-3xl font-bold text-foreground">Empower Your Community</h2>
            <p className="text-muted-foreground">
              SafeMap AI transforms anonymous incident reports into actionable safety insights.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Feature 1 */}
            <Card className="border border-border bg-background/50 p-6 hover:bg-background/80 transition">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                <Shield className="h-6 w-6 text-accent" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-foreground">Privacy First</h3>
              <p className="text-sm text-muted-foreground">
                100% anonymous reporting. No personal data collection. Your location, your control.
              </p>
            </Card>

            {/* Feature 2 */}
            <Card className="border border-border bg-background/50 p-6 hover:bg-background/80 transition">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                <MapPin className="h-6 w-6 text-accent" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-foreground">Real-Time Mapping</h3>
              <p className="text-sm text-muted-foreground">
                Interactive maps showing incident hotspots, risk zones, and safety trends in your area.
              </p>
            </Card>

            {/* Feature 3 */}
            <Card className="border border-border bg-background/50 p-6 hover:bg-background/80 transition">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                <TrendingUp className="h-6 w-6 text-accent" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-foreground">Analytics Dashboard</h3>
              <p className="text-sm text-muted-foreground">
                Comprehensive trends, risk scoring, and incident category breakdowns for informed decisions.
              </p>
            </Card>

            {/* Feature 4 */}
            <Card className="border border-border bg-background/50 p-6 hover:bg-background/80 transition">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                <AlertCircle className="h-6 w-6 text-accent" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-foreground">Incident Reporting</h3>
              <p className="text-sm text-muted-foreground">
                Quick, easy reporting with categories like theft, harassment, and suspicious activity.
              </p>
            </Card>

            {/* Feature 5 */}
            <Card className="border border-border bg-background/50 p-6 hover:bg-background/80 transition">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                <Users className="h-6 w-6 text-accent" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-foreground">Authority Insights</h3>
              <p className="text-sm text-muted-foreground">
                Dedicated portal for authorities to track trends, identify patterns, and respond effectively.
              </p>
            </Card>

            {/* Feature 6 */}
            <Card className="border border-border bg-background/50 p-6 hover:bg-background/80 transition">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                <TrendingUp className="h-6 w-6 text-accent" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-foreground">AI Risk Scoring</h3>
              <p className="text-sm text-muted-foreground">
                Advanced algorithms analyzing frequency, recency, and spike detection for accurate risk assessment.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border bg-background">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-border bg-card/50 p-12 text-center">
            <h2 className="mb-4 text-3xl font-bold text-foreground">Ready to Make Your Community Safer?</h2>
            <p className="mb-8 text-lg text-muted-foreground">
              Join thousands of citizens using SafeMap AI to create safer, more informed communities.
            </p>
            <Button asChild size="lg">
              <Link href="/dashboard">
                Start Exploring Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card/30 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 grid gap-8 md:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-accent" />
                <span className="font-semibold text-foreground">SafeMap AI</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Community-driven urban safety platform.
              </p>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-foreground">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/dashboard" className="hover:text-foreground transition">Dashboard</Link></li>
                <li><Link href="/analytics" className="hover:text-foreground transition">Analytics</Link></li>
                <li><Link href="/report" className="hover:text-foreground transition">Report</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-foreground">Resources</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition">Documentation</a></li>
                <li><a href="#" className="hover:text-foreground transition">Blog</a></li>
                <li><a href="#" className="hover:text-foreground transition">Community</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-foreground">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition">Privacy</a></li>
                <li><a href="#" className="hover:text-foreground transition">Terms</a></li>
                <li><a href="#" className="hover:text-foreground transition">Contact</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-8">
            <p className="text-center text-sm text-muted-foreground">
              © 2026 SafeMap AI. All rights reserved. Built with privacy and community safety in mind.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
