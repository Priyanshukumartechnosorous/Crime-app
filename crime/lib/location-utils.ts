/**
 * Utility for Nominatim OSM API (Search and Reverse Geocoding)
 * Includes simple localStorage caching to respect usage policies.
 */

const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';
const CACHE_KEY = 'safemap_location_cache';

interface LocationCache {
  [key: string]: {
    data: any;
    timestamp: number;
  };
}

function getCache(): LocationCache {
  if (typeof window === 'undefined') return {};
  const stored = localStorage.getItem(CACHE_KEY);
  return stored ? JSON.parse(stored) : {};
}

function setCache(key: string, data: any) {
  if (typeof window === 'undefined') return;
  const cache = getCache();
  cache[key] = { data, timestamp: Date.now() };
  
  // Keep cache small (max 50 items)
  const keys = Object.keys(cache);
  if (keys.length > 50) {
    delete cache[keys[0]];
  }
  
  localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
}

/**
 * Search for landmarks/addresses by query
 */
export async function searchLocations(query: string) {
  if (!query || query.length < 3) return [];
  
  const cacheKey = `search_${query.toLowerCase()}`;
  const cached = getCache()[cacheKey];
  
  // Cache for 24 hours
  if (cached && Date.now() - cached.timestamp < 24 * 60 * 60 * 1000) {
    return cached.data;
  }

  try {
    const url = `${NOMINATIM_BASE_URL}/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=5`;
    const response = await fetch(url, {
      headers: {
        'Accept-Language': 'en-US,en;q=0.5',
        'User-Agent': 'SafeMap-AI-Educational-App',
      },
    });

    if (!response.ok) throw new Error('Search failed');
    const data = await response.json();
    
    setCache(cacheKey, data);
    return data;
  } catch (error) {
    console.error('Nominatim search error:', error);
    return [];
  }
}

/**
 * Reverse geocode a lat/lng to a landmark name
 */
export async function reverseGeocode(lat: number, lng: number) {
  if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) {
    return { display_name: 'Unknown Location', short_name: 'Unknown' };
  }
  
  const cacheKey = `reverse_${lat.toFixed(4)}_${lng.toFixed(4)}`;
  const cached = getCache()[cacheKey];
  
  if (cached && Date.now() - cached.timestamp < 24 * 60 * 60 * 1000) {
    return cached.data;
  }

  try {
    const url = `${NOMINATIM_BASE_URL}/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`;
    const response = await fetch(url, {
      headers: {
        'Accept-Language': 'en-US,en;q=0.5',
        'User-Agent': 'SafeMapAI/1.0',
      },
    });

    if (!response.ok) throw new Error('Reverse geocoding failed');
    const data = await response.json();
    
    // Extract a readable name based on user priority
    const address = data.address || {};
    const name = address.neighbourhood || 
                 address.suburb || 
                 address.road || 
                 address.town || 
                 address.city_district || 
                 address.city || 
                 `Area (${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E)`;
    
    const result = {
      display_name: data.display_name,
      short_name: name,
    };
    
    setCache(cacheKey, result);
    return result;
  } catch (error) {
    console.error('Nominatim reverse error:', error);
    return { 
      display_name: `Area at ${lat.toFixed(4)}, ${lng.toFixed(4)}`, 
      short_name: `Area (${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E)` 
    };
  }
}
