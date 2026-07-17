'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Loader2, X } from 'lucide-react';
import { searchLocations } from '@/lib/location-utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface LocationSearchProps {
  onLocationSelect: (location: { lat: number; lng: number; name: string }) => void;
  placeholder?: string;
  className?: string;
}

export function LocationSearch({ onLocationSelect, placeholder, className }: LocationSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = async (val: string) => {
    setQuery(val);
    if (val.length < 3) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(async () => {
      setLoading(true);
      setIsOpen(true);
      const data = await searchLocations(val);
      setResults(data);
      setLoading(false);
    }, 500);
  };

  const selectLocation = (res: any) => {
    const name = res.display_name;
    setQuery(name);
    setIsOpen(false);
    onLocationSelect({
      lat: parseFloat(res.lat),
      lng: parseFloat(res.lon),
      name: name
    });
  };

  const clear = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </div>
        <Input
          className="pl-10 pr-10"
          placeholder={placeholder || "Search for a landmark or address..."}
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => query.length >= 3 && setIsOpen(true)}
        />
        {query && (
          <button 
            type="button"
            onClick={clear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isOpen && results.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-card border border-border rounded-md shadow-lg overflow-hidden max-h-60 overflow-y-auto">
          {results.map((res, i) => (
            <button
              key={i}
              type="button"
              className="w-full text-left px-4 py-3 text-sm hover:bg-muted flex items-start gap-3 border-b border-border last:border-0 transition-colors"
              onClick={() => selectLocation(res)}
            >
              <MapPin className="w-4 h-4 mt-0.5 text-accent shrink-0" />
              <div className="flex flex-col">
                <span className="font-medium text-foreground line-clamp-1">{res.display_name.split(',')[0]}</span>
                <span className="text-xs text-muted-foreground line-clamp-1">{res.display_name}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
