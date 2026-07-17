import { neon } from '@neondatabase/serverless';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) {
      console.warn('[v0] DATABASE_URL is not set. Please add it to your .env file.');
      return Response.json(
        { status: 'error', error: 'DATABASE_URL environment variable is not set.' },
        { status: 500 }
      );
    }
    const sql = neon(process.env.DATABASE_URL);
    console.log('[v0] Init route called');
    
    // Check if tables exist
    const result = await sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'incidents'
      );
    `;

    if (result[0].exists) {
      console.log('[v0] Database already initialized');
      return Response.json({ status: 'already_initialized' });
    }

    console.log('[v0] Initializing database...');

    // Create incidents table
    await sql`
      CREATE TABLE IF NOT EXISTS incidents (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        category TEXT NOT NULL,
        description TEXT,
        reported_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Create analytics_cache table
    await sql`
      CREATE TABLE IF NOT EXISTS analytics_cache (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        date DATE NOT NULL,
        high_risk_zones JSONB,
        incident_counts_by_category JSONB,
        trend_data JSONB,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Create indexes
    await sql`CREATE INDEX IF NOT EXISTS idx_incidents_location ON incidents(latitude, longitude);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_incidents_category ON incidents(category);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents(created_at);`;

    // Insert mock data - 150+ incidents
    const mockIncidents = [
      { lat: 40.7128, lng: -74.0060, cat: 'theft', desc: 'Bag stolen at park' },
      { lat: 40.7150, lng: -74.0075, cat: 'harassment', desc: 'Verbal harassment on street' },
      { lat: 40.7120, lng: -74.0050, cat: 'suspicious_activity', desc: 'Suspicious group loitering' },
      { lat: 40.7135, lng: -74.0065, cat: 'unsafe_zone', desc: 'Unsafe intersection' },
      { lat: 40.7145, lng: -74.0055, cat: 'theft', desc: 'Phone stolen' },
      { lat: 40.7580, lng: -73.9855, cat: 'harassment', desc: 'Street harassment' },
      { lat: 40.7590, lng: -73.9845, cat: 'suspicious_activity', desc: 'Suspicious vehicle' },
      { lat: 40.7570, lng: -73.9865, cat: 'theft', desc: 'Wallet stolen' },
      { lat: 40.7600, lng: -73.9850, cat: 'unsafe_zone', desc: 'Poor lighting' },
      { lat: 40.7282, lng: -73.7949, cat: 'suspicious_activity', desc: 'Unknown person' },
      { lat: 40.8448, lng: -73.8648, cat: 'theft', desc: 'Bike stolen' },
    ];

    // Insert 150+ incidents by repeating and varying
    console.log('[v0] Inserting mock incidents...');
    let insertCount = 0;
    
    for (let i = 0; i < 14; i++) {
      for (const incident of mockIncidents) {
        const variedLat = incident.lat + (Math.random() - 0.5) * 0.002;
        const variedLng = incident.lng + (Math.random() - 0.5) * 0.002;
        const daysAgo = i + Math.floor(Math.random() * 7);
        const time = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

        await sql`
          INSERT INTO incidents (latitude, longitude, category, description, reported_at)
          VALUES (${variedLat}, ${variedLng}, ${incident.cat}, ${incident.desc}, ${time})
        `;
        insertCount++;
      }
    }

    console.log(`[v0] Database initialized with ${insertCount} mock incidents`);
    return Response.json({ status: 'initialized', message: `Database setup complete with ${insertCount} incidents` });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Database init error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}
