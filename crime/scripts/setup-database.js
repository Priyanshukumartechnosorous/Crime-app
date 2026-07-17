import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

async function setupDatabase() {
  try {
    console.log('Creating incidents table...');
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
    console.log('✓ Incidents table created');

    console.log('Creating analytics_cache table...');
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
    console.log('✓ Analytics cache table created');

    console.log('Creating indexes...');
    await sql`CREATE INDEX IF NOT EXISTS idx_incidents_location ON incidents(latitude, longitude);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_incidents_category ON incidents(category);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents(created_at);`;
    console.log('✓ Indexes created');

    console.log('Inserting mock data...');
    
    // Mock incidents data - distributed across a city (approximately 2km x 2km area)
    const mockIncidents = [
      // Downtown area (high crime)
      { lat: 40.7128, lng: -74.0060, cat: 'theft', desc: 'Bag stolen at park', time: new Date(Date.now() - 2*24*60*60*1000) },
      { lat: 40.7150, lng: -74.0075, cat: 'harassment', desc: 'Verbal harassment on street', time: new Date(Date.now() - 1*24*60*60*1000) },
      { lat: 40.7120, lng: -74.0050, cat: 'suspicious_activity', desc: 'Suspicious group loitering', time: new Date(Date.now() - 3*24*60*60*1000) },
      { lat: 40.7135, lng: -74.0065, cat: 'unsafe_zone', desc: 'Unsafe intersection', time: new Date(Date.now() - 4*24*60*60*1000) },
      { lat: 40.7145, lng: -74.0055, cat: 'theft', desc: 'Phone stolen', time: new Date(Date.now() - 5*24*60*60*1000) },
      
      // Midtown area (medium crime)
      { lat: 40.7580, lng: -73.9855, cat: 'harassment', desc: 'Street harassment', time: new Date(Date.now() - 6*24*60*60*1000) },
      { lat: 40.7590, lng: -73.9845, cat: 'suspicious_activity', desc: 'Suspicious vehicle', time: new Date(Date.now() - 7*24*60*60*1000) },
      { lat: 40.7570, lng: -73.9865, cat: 'theft', desc: 'Wallet stolen', time: new Date(Date.now() - 8*24*60*60*1000) },
      { lat: 40.7600, lng: -73.9850, cat: 'unsafe_zone', desc: 'Poor lighting', time: new Date(Date.now() - 9*24*60*60*1000) },
      
      // Upper areas (lower crime)
      { lat: 40.7282, lng: -73.7949, cat: 'suspicious_activity', desc: 'Unknown person', time: new Date(Date.now() - 10*24*60*60*1000) },
      { lat: 40.8448, lng: -73.8648, cat: 'theft', desc: 'Bike stolen', time: new Date(Date.now() - 11*24*60*60*1000) },
    ];

    // Insert 150+ incidents by repeating and varying the mock data
    for (let i = 0; i < 14; i++) {
      for (const incident of mockIncidents) {
        const variedLat = incident.lat + (Math.random() - 0.5) * 0.002;
        const variedLng = incident.lng + (Math.random() - 0.5) * 0.002;
        const variedTime = new Date(incident.time.getTime() + i * 24 * 60 * 60 * 1000);
        
        await sql`
          INSERT INTO incidents (latitude, longitude, category, description, reported_at)
          VALUES (${variedLat}, ${variedLng}, ${incident.cat}, ${incident.desc}, ${variedTime})
        `;
      }
    }
    console.log('✓ Mock data inserted');

    console.log('\n✅ Database setup complete!');
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    process.exit(1);
  }
}

setupDatabase();
