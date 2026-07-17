'use client';

import { useEffect } from 'react';

export function DbInitializer() {
  useEffect(() => {
    // Initialize database on app load
    const initDatabase = async () => {
      try {
        const response = await fetch('/api/init', {
          method: 'GET',
          cache: 'no-store',
        });
        
        if (response.ok) {
          const data = await response.json();
          console.log('[v0] Database status:', data.status);
        } else {
          try {
            const errorData = await response.json();
            console.error('[v0] Database init failed:', errorData.error || response.statusText);
          } catch {
            console.error('[v0] Database init failed:', response.statusText);
          }
        }
      } catch (error) {
        console.error('[v0] Database initialization error:', error);
      }
    };

    initDatabase();
  }, []);

  return null;
}
