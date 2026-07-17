import { neon } from '@neondatabase/serverless';

// Simple in-memory cache for ML results
let mlCache: { data: any, timestamp: number } | null = null;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Risk scoring algorithm: Frequency (50%) + Recency (30%) + Spike Detection (20%)
function calculateRiskScore(
  frequency: number,
  maxFrequency: number,
  daysOld: number,
  avgDaysOld: number,
  isSpike: boolean
): number {
  const frequencyScore = Math.min(100, (frequency / maxFrequency) * 100);
  const recencyScore = Math.max(0, 100 - (daysOld / avgDaysOld) * 100);
  const spikeBonus = isSpike ? 20 : 0;

  const score = frequencyScore * 0.5 + recencyScore * 0.3 + spikeBonus;
  return Math.min(100, Math.max(0, score));
}

export async function GET(request: Request) {
  try {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL environment variable is not set');
    const sql = neon(process.env.DATABASE_URL);
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'risk-zones';
    const days = searchParams.get('days') || '30';

    if (type === 'risk-zones') {
      // Calculate high-risk zones using ML clustering
      const incidents = await sql`
        SELECT id, latitude, longitude, category, created_at
        FROM incidents
        WHERE created_at >= NOW() - INTERVAL '1 day' * ${parseInt(days)}
      `;

      // Check cache
      if (mlCache && Date.now() - mlCache.timestamp < CACHE_TTL) {
        return Response.json(mlCache.data);
      }

      try {
        const mlResponse = await fetch('http://127.0.0.1:8000/cluster', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(incidents.map(i => ({
            lat: Number(i.latitude),
            lng: Number(i.longitude),
            category: i.category,
            timestamp: i.created_at,
            weight: 1.0
          })))
        });

        if (mlResponse.ok) {
          const mlData = await mlResponse.json();
          // Map anomaly indices to actual IDs
          const anomalyIds = mlData.anomalyIds.map((idx: number) => incidents[idx]?.id);
          
          const result = {
            zones: mlData.clusters.map((c: any) => ({
              lat: c.lat,
              lng: c.lng,
              incidentCount: c.incidentCount,
              dominantCategory: c.dominantCategory,
              recencyScore: c.recencyScore,
              riskScore: c.riskScore,
              categories: [c.dominantCategory] // For UI compatibility
            })),
            anomalyIds
          };
          
          mlCache = { data: result, timestamp: Date.now() };
          return Response.json(result);
        }
      } catch (err) {
        console.warn('ML Service unreachable, using fallback clustering:', err);
      }

      // K-Means style clustering (Fallback)
      const clustered = clusterIncidents(incidents as any[], 8);

      const fallbackResult = {
        zones: clustered.map((zone) => ({
          lat: zone.centerLat,
          lng: zone.centerLng,
          incidentCount: zone.incidents.length,
          categories: [...new Set(zone.incidents.map((i: any) => i.category))],
          riskScore: calculateRiskScore(
            zone.incidents.length,
            clustered.reduce((max, z) => Math.max(max, z.incidents.length), 1),
            Math.floor((Date.now() - new Date(zone.incidents[0]?.created_at || Date.now()).getTime()) / (24 * 60 * 60 * 1000)),
            15,
            false
          ),
        })),
        anomalyIds: []
      };

      return Response.json(fallbackResult);
    } else if (type === 'trends') {
      // Incident trends over time
      const trends = await sql`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as incident_count,
          COUNT(DISTINCT category) as category_count
        FROM incidents
        WHERE created_at >= NOW() - INTERVAL '1 day' * ${parseInt(days)}
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
      `;

      return Response.json({ trends: trends.reverse() });
    } else if (type === 'categories') {
      // Incidents by category
      const totalCount = await sql`
        SELECT COUNT(*) as total FROM incidents 
        WHERE created_at >= NOW() - INTERVAL '1 day' * ${parseInt(days)}
      `;

      const total = (totalCount[0]?.total as number) || 0;

      if (total === 0) {
        return Response.json({ categories: [] });
      }

      const categories = await sql`
        SELECT 
          category,
          COUNT(*) as count,
          ROUND((COUNT(*) * 100.0 / ${total})::numeric, 2) as percentage
        FROM incidents
        WHERE created_at >= NOW() - INTERVAL '1 day' * ${parseInt(days)}
        GROUP BY category
        ORDER BY count DESC
      `;

      return Response.json({ categories });
    } else if (type === 'area-stats') {
      // Statistics for a specific area
      const lat = searchParams.get('lat');
      const lng = searchParams.get('lng');
      const radius = searchParams.get('radius') || '0.05';

      if (!lat || !lng) {
        return Response.json({ error: 'Missing lat/lng' }, { status: 400 });
      }

      const incidents = await sql`
        SELECT id, category, created_at
        FROM incidents
        WHERE created_at >= NOW() - INTERVAL '1 day' * ${parseInt(days)}
        AND latitude BETWEEN ${parseFloat(lat) - parseFloat(radius)} AND ${parseFloat(lat) + parseFloat(radius)}
        AND longitude BETWEEN ${parseFloat(lng) - parseFloat(radius)} AND ${parseFloat(lng) + parseFloat(radius)}
      `;

      const categoryBreakdown = await sql`
        SELECT 
          category,
          COUNT(*) as count
        FROM incidents
        WHERE created_at >= NOW() - INTERVAL '1 day' * ${parseInt(days)}
        AND latitude BETWEEN ${parseFloat(lat) - parseFloat(radius)} AND ${parseFloat(lat) + parseFloat(radius)}
        AND longitude BETWEEN ${parseFloat(lng) - parseFloat(radius)} AND ${parseFloat(lng) + parseFloat(radius)}
        GROUP BY category
      `;

      const daysOld = incidents.length > 0 
        ? Math.floor((Date.now() - new Date((incidents as any[])[0].created_at).getTime()) / (24 * 60 * 60 * 1000))
        : 0;

      return Response.json({
        totalIncidents: incidents.length,
        riskScore: calculateRiskScore(incidents.length, 50, daysOld, 15, false),
        categoryBreakdown: categoryBreakdown,
        trend: incidents.length > 5 ? 'increasing' : 'stable',
      });
    }

    return Response.json({ error: 'Invalid type parameter' }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('GET /api/analytics error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}

function clusterIncidents(
  incidents: any[],
  k: number
): Array<{ centerLat: number; centerLng: number; incidents: any[] }> {
  if (incidents.length === 0) return [];

  // Simple k-means clustering
  let centroids = generateRandomCentroids(incidents, k);
  let clusters: any[] = [];

  for (let iteration = 0; iteration < 5; iteration++) {
    clusters = Array.from({ length: k }, () => []);

    // Assign incidents to nearest centroid
    for (const incident of incidents) {
      let minDist = Infinity;
      let nearestCluster = 0;

      for (let i = 0; i < centroids.length; i++) {
        const dist = Math.sqrt(
          Math.pow(Number(incident.latitude) - centroids[i].lat, 2) +
          Math.pow(Number(incident.longitude) - centroids[i].lng, 2)
        );
        if (dist < minDist) {
          minDist = dist;
          nearestCluster = i;
        }
      }
      clusters[nearestCluster].push(incident);
    }

    // Update centroids
    for (let i = 0; i < k; i++) {
      if (clusters[i].length > 0) {
        const avgLat = clusters[i].reduce((sum: number, inc: any) => sum + Number(inc.latitude), 0) / clusters[i].length;
        const avgLng = clusters[i].reduce((sum: number, inc: any) => sum + Number(inc.longitude), 0) / clusters[i].length;
        centroids[i] = { lat: avgLat, lng: avgLng };
      }
    }
  }

  return clusters.map((cluster, i) => ({
    centerLat: centroids[i].lat,
    centerLng: centroids[i].lng,
    incidents: cluster,
  }));
}

function generateRandomCentroids(
  incidents: any[],
  k: number
): Array<{ lat: number; lng: number }> {
  const centroids = [];
  for (let i = 0; i < k; i++) {
    const randomIncident = incidents[Math.floor(Math.random() * incidents.length)];
    centroids.push({
      lat: Number(randomIncident.latitude) + (Math.random() - 0.5) * 0.05,
      lng: Number(randomIncident.longitude) + (Math.random() - 0.5) * 0.05,
    });
  }
  return centroids;
}
