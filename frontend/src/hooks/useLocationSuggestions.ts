import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { INDIAN_CITIES } from '../data/indianCities';
import { jobService } from '../services/jobService';

export interface LocationSuggestionItem {
  id: string;
  label: string;
  value: string;
  subtitle?: string;
  isRemoteOption?: boolean;
}

export function useLocationSuggestions(query: string) {
  const { data: serverSuggestions } = useQuery({
    queryKey: ['public-job-location-seeds'],
    queryFn: ({ signal }) => jobService.getPublicJobSuggestions('', 10, signal),
    staleTime: 120_000,
    retry: false,
  });

  const suggestions = useMemo<LocationSuggestionItem[]>(() => {
    const q = query.trim().toLowerCase();
    const results: LocationSuggestionItem[] = [];
    const seen = new Set<string>();

    // Remote work-mode option when empty or matching "remote"
    if (!q || 'remote'.startsWith(q) || 'remote'.includes(q)) {
      results.push({
        id: 'remote-mode',
        label: 'Remote',
        value: 'Remote',
        subtitle: 'Work Mode · Anywhere in India',
        isRemoteOption: true,
      });
      seen.add('remote');
    }

    // Real locations from PostgreSQL published jobs (prefix then partial)
    const dbLocs = serverSuggestions?.locations ?? [];
    const dbMatches: LocationSuggestionItem[] = [];
    for (const loc of dbLocs) {
      const lower = loc.trim().toLowerCase();
      if (!lower || seen.has(lower)) continue;
      if (!q || lower.startsWith(q) || lower.includes(q)) {
        seen.add(lower);
        dbMatches.push({
          id: `db-${lower}`,
          label: loc,
          value: loc,
          subtitle: 'Active job location',
        });
      }
    }

    // Curated Indian cities (prefix first, then alias/partial)
    const prefixCities: LocationSuggestionItem[] = [];
    const partialCities: LocationSuggestionItem[] = [];

    for (const entry of INDIAN_CITIES) {
      const cityLower = entry.city.toLowerCase();
      if (seen.has(cityLower)) continue;

      const aliasMatch = entry.aliases?.find((a) => a.toLowerCase().includes(q));
      const fullLabel = `${entry.city}, ${entry.state}`;

      if (!q) {
        prefixCities.push({
          id: `city-${cityLower}`,
          label: fullLabel,
          value: entry.city,
          subtitle: entry.aliases?.length ? `Also known as ${entry.aliases[0]}` : undefined,
        });
        seen.add(cityLower);
      } else if (
        cityLower.startsWith(q) ||
        entry.aliases?.some((a) => a.toLowerCase().startsWith(q))
      ) {
        prefixCities.push({
          id: `city-${cityLower}`,
          label: fullLabel,
          value: entry.city,
          subtitle: aliasMatch ? `Matches "${aliasMatch}"` : undefined,
        });
        seen.add(cityLower);
      } else if (
        cityLower.includes(q) ||
        entry.state.toLowerCase().includes(q) ||
        Boolean(aliasMatch)
      ) {
        partialCities.push({
          id: `city-${cityLower}`,
          label: fullLabel,
          value: entry.city,
          subtitle: aliasMatch ? `Matches "${aliasMatch}"` : undefined,
        });
        seen.add(cityLower);
      }
    }

    return [...results, ...dbMatches, ...prefixCities, ...partialCities].slice(0, 8);
  }, [query, serverSuggestions]);

  return { suggestions };
}
