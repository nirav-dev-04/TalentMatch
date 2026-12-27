import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { jobService } from '../services/jobService';

export type JobSuggestionCategory = 'Job titles' | 'Skills' | 'Companies' | 'Recent searches';

export interface JobSuggestionItem {
  id: string;
  label: string;
  value: string;
  category: JobSuggestionCategory;
}

const RECENT_SEARCHES_KEY = 'tm_recent_job_searches';

export function getRecentJobSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function saveRecentJobSearch(term: string) {
  const trimmed = term.trim();
  if (!trimmed) return;
  try {
    const existing = getRecentJobSearches().filter(
      (item) => item.toLowerCase() !== trimmed.toLowerCase()
    );
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify([trimmed, ...existing].slice(0, 5)));
  } catch {
    // ignore storage errors
  }
}

function rankAndFilter(items: string[], query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  const prefix: string[] = [];
  const partial: string[] = [];
  for (const item of items) {
    const lower = item.toLowerCase();
    if (lower.startsWith(q)) prefix.push(item);
    else if (lower.includes(q)) partial.push(item);
  }
  return [...prefix, ...partial];
}

export function useJobSuggestions(query: string, enabled = true) {
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedQuery(query), 150);
    return () => window.clearTimeout(handle);
  }, [query]);

  const { data, isFetching } = useQuery({
    queryKey: ['public-job-suggestions', debouncedQuery.trim().toLowerCase()],
    queryFn: ({ signal }) => jobService.getPublicJobSuggestions(debouncedQuery.trim(), 8, signal),
    enabled,
    staleTime: 60_000,
    retry: false,
  });

  const suggestions = useMemo<JobSuggestionItem[]>(() => {
    const trimmed = query.trim();
    const seen = new Set<string>();
    const result: JobSuggestionItem[] = [];

    const pushUnique = (label: string, category: JobSuggestionCategory) => {
      const key = `${category}:${label.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      result.push({ id: key, label, value: label, category });
    };

    const titles = rankAndFilter(data?.jobTitles ?? [], trimmed);
    const skills = rankAndFilter(data?.skills ?? [], trimmed);
    const companies = rankAndFilter(data?.companies ?? [], trimmed);
    const recent = rankAndFilter(getRecentJobSearches(), trimmed);

    for (const t of titles) pushUnique(t, 'Job titles');
    for (const s of skills) pushUnique(s, 'Skills');
    for (const c of companies) pushUnique(c, 'Companies');
    for (const r of recent) pushUnique(r, 'Recent searches');

    return result.slice(0, 8);
  }, [data, query]);

  return {
    suggestions,
    isLoading: isFetching,
  };
}
