import { neon } from '@neondatabase/serverless';

export const dynamic = 'force-dynamic';



export async function POST(request: Request) {
  try {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL environment variable is not set');
    const sql = neon(process.env.DATABASE_URL);
    const { latitude, longitude, category, description } = await request.json();

    // Validate inputs
    if (latitude === undefined || latitude === null || longitude === undefined || longitude === null || !category) {
      return Response.json(
        { error: 'Missing required fields: latitude, longitude, category' },
        { status: 400 }
      );
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lng)) {
      return Response.json(
        { error: 'Latitude and longitude must be valid numbers' },
        { status: 400 }
      );
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return Response.json(
        { error: 'Invalid coordinates' },
        { status: 400 }
      );
    }

    console.log('[v0] Inserting incident:', { lat, lng, category, description });

    const incident = await sql`
      INSERT INTO incidents (latitude, longitude, category, description, reported_at)
      VALUES (${lat}, ${lng}, ${category}, ${description || null}, ${new Date()})
      RETURNING id, latitude, longitude, category, description, reported_at, created_at
    `;

    console.log('[v0] Incident inserted successfully:', incident[0]);
    return Response.json(incident[0], { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[v0] POST /api/incidents error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL environment variable is not set');
    const sql = neon(process.env.DATABASE_URL);
    const { searchParams } = new URL(request.url);
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const radius = searchParams.get('radius') || '0.1'; // Default 0.1 degrees (~11km)
    const days = searchParams.get('days') || '30'; // Default 30 days

    let incidents;

    if (lat && lng) {
      // Get incidents within radius
      incidents = await sql`
        SELECT 
          id, latitude, longitude, category, description, 
          reported_at, created_at,
          SQRT(POWER(latitude - ${parseFloat(lat)}, 2) + POWER(longitude - ${parseFloat(lng)}, 2)) as distance
        FROM incidents
        WHERE created_at >= NOW() - INTERVAL '1 day' * ${parseInt(days)}
        AND latitude BETWEEN ${parseFloat(lat) - parseFloat(radius)} AND ${parseFloat(lat) + parseFloat(radius)}
        AND longitude BETWEEN ${parseFloat(lng) - parseFloat(radius)} AND ${parseFloat(lng) + parseFloat(radius)}
        ORDER BY created_at DESC
        LIMIT 1000
      `;
    } else {
      // Get all recent incidents
      incidents = await sql`
        SELECT id, latitude, longitude, category, description, reported_at, created_at
        FROM incidents
        WHERE created_at >= NOW() - INTERVAL '1 day' * ${parseInt(days)}
        ORDER BY created_at DESC
        LIMIT 1000
      `;
    }

    return Response.json(incidents);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('GET /api/incidents error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}
