import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { jobService } from '../services/jobService';

function parseListParam(params: URLSearchParams, pluralKey: string, singularKey?: string): string[] {
  const plural = params.get(pluralKey);
  if (plural) {
    return plural
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (singularKey) {
    const single = params.get(singularKey);
    if (single?.trim()) return [single.trim()];
  }
  return [];
}

export function useJobSearch() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Derive structured state directly from URL search params
  const urlQ = searchParams.get('q') ?? '';
  const urlLocation = searchParams.get('location') ?? '';
  const urlSkills = searchParams.get('skills') ?? '';
  const urlCompany = searchParams.get('company') ?? '';
  const urlJobTypes = useMemo(
    () => parseListParam(searchParams, 'jobTypes', 'jobType'),
    [searchParams]
  );
  const urlWorkModes = useMemo(
    () => parseListParam(searchParams, 'workModes', 'workMode'),
    [searchParams]
  );
  const urlExperienceLevels = useMemo(
    () => parseListParam(searchParams, 'experienceLevels', 'experienceLevel'),
    [searchParams]
  );
  const urlPostedWithinDays = searchParams.get('postedWithinDays')
    ? Number(searchParams.get('postedWithinDays'))
    : undefined;
  const urlSalaryPeriod = searchParams.get('salaryPeriod') ?? '';
  const urlMinSalary = searchParams.get('minSalary') ?? '';
  const urlSortBy = searchParams.get('sortBy') ?? 'latest';
  const urlPage = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  // Local controlled text states for responsive typing (synced with URL)
  const [qInput, setQInput] = useState(urlQ);
  const [locationInput, setLocationInput] = useState(urlLocation);
  const [skillsInput, setSkillsInput] = useState(urlSkills);
  const [companyInput, setCompanyInput] = useState(urlCompany);
  const [minSalaryInput, setMinSalaryInput] = useState(urlMinSalary);

  // Sync local inputs when browser back/forward or external URL changes happen
  useEffect(() => setQInput(urlQ), [urlQ]);
  useEffect(() => setLocationInput(urlLocation), [urlLocation]);
  useEffect(() => setSkillsInput(urlSkills), [urlSkills]);
  useEffect(() => setCompanyInput(urlCompany), [urlCompany]);
  useEffect(() => setMinSalaryInput(urlMinSalary), [urlMinSalary]);

  const updateParams = useCallback(
    (mutator: (next: URLSearchParams) => void, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          mutator(next);
          if (resetPage) next.delete('page');
          return next;
        },
        { replace: false }
      );
    },
    [setSearchParams]
  );

  // Debounce text-field updates into URL search params
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (qInput !== urlQ) {
        updateParams((next) => {
          if (qInput.trim()) next.set('q', qInput.trim());
          else next.delete('q');
        });
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [qInput, urlQ, updateParams]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (locationInput !== urlLocation) {
        updateParams((next) => {
          if (locationInput.trim()) next.set('location', locationInput.trim());
          else next.delete('location');
        });
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [locationInput, urlLocation, updateParams]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (skillsInput !== urlSkills) {
        updateParams((next) => {
          if (skillsInput.trim()) next.set('skills', skillsInput.trim());
          else next.delete('skills');
        });
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [skillsInput, urlSkills, updateParams]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (companyInput !== urlCompany) {
        updateParams((next) => {
          if (companyInput.trim()) next.set('company', companyInput.trim());
          else next.delete('company');
        });
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [companyInput, urlCompany, updateParams]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (minSalaryInput !== urlMinSalary) {
        updateParams((next) => {
          if (minSalaryInput.trim() && Number(minSalaryInput) > 0) {
            next.set('minSalary', minSalaryInput.trim());
          } else {
            next.delete('minSalary');
          }
        });
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [minSalaryInput, urlMinSalary, updateParams]);

  const toggleMultiValue = (pluralKey: string, singularKey: string, value: string, current: string[]) => {
    const exists = current.includes(value);
    const updated = exists ? current.filter((v) => v !== value) : [...current, value];
    updateParams((next) => {
      next.delete(singularKey);
      if (updated.length > 0) next.set(pluralKey, updated.join(','));
      else next.delete(pluralKey);
    });
  };

  const setPostedWithinDays = (days?: number) => {
    updateParams((next) => {
      if (days) next.set('postedWithinDays', String(days));
      else next.delete('postedWithinDays');
    });
  };

  const setSalaryPeriod = (period: string) => {
    updateParams((next) => {
      if (period) next.set('salaryPeriod', period);
      else next.delete('salaryPeriod');
    });
  };

  const setSortBy = (sort: string) => {
    updateParams((next) => {
      if (sort && sort !== 'latest') next.set('sortBy', sort);
      else next.delete('sortBy');
    });
  };

  const setPage = (nextPage: number) => {
    updateParams((next) => {
      if (nextPage > 1) next.set('page', String(nextPage));
      else next.delete('page');
    }, false);
  };

  const commitSearchNow = (overrideKeyword?: string, overrideLocation?: string) => {
    const kw = overrideKeyword !== undefined ? overrideKeyword : qInput;
    const loc = overrideLocation !== undefined ? overrideLocation : locationInput;
    updateParams((next) => {
      if (kw.trim()) next.set('q', kw.trim());
      else next.delete('q');
      if (loc.trim()) next.set('location', loc.trim());
      else next.delete('location');
    });
  };

  const clearAllFilters = () => {
    setQInput('');
    setLocationInput('');
    setSkillsInput('');
    setCompanyInput('');
    setMinSalaryInput('');
    setSearchParams(new URLSearchParams());
  };

  const query = useQuery({
    queryKey: [
      'public-jobs',
      urlQ,
      urlLocation,
      urlSkills,
      urlCompany,
      urlJobTypes.join(','),
      urlWorkModes.join(','),
      urlExperienceLevels.join(','),
      urlPostedWithinDays ?? '',
      urlMinSalary,
      urlSalaryPeriod,
      urlSortBy,
      urlPage,
    ],
    queryFn: () =>
      jobService.searchPublicJobs({
        q: urlQ || undefined,
        location: urlLocation || undefined,
        skills: urlSkills || undefined,
        company: urlCompany || undefined,
        jobTypes: urlJobTypes.length > 0 ? urlJobTypes.join(',') : undefined,
        workModes: urlWorkModes.length > 0 ? urlWorkModes.join(',') : undefined,
        experienceLevels: urlExperienceLevels.length > 0 ? urlExperienceLevels.join(',') : undefined,
        postedWithinDays: urlPostedWithinDays,
        minSalary: urlMinSalary && Number(urlMinSalary) > 0 ? Number(urlMinSalary) : undefined,
        salaryPeriod: urlSalaryPeriod || undefined,
        sortBy: urlSortBy,
        page: urlPage,
        pageSize: 10,
      }),
  });

  return {
    // Query state
    ...query,
    // Controlled inputs
    qInput,
    setQInput,
    locationInput,
    setLocationInput,
    skillsInput,
    setSkillsInput,
    companyInput,
    setCompanyInput,
    minSalaryInput,
    setMinSalaryInput,
    // URL values
    urlQ,
    urlLocation,
    urlSkills,
    urlCompany,
    urlJobTypes,
    urlWorkModes,
    urlExperienceLevels,
    urlPostedWithinDays,
    urlSalaryPeriod,
    urlMinSalary,
    urlSortBy,
    urlPage,
    searchString: searchParams.toString(),
    // Actions
    toggleJobType: (val: string) => toggleMultiValue('jobTypes', 'jobType', val, urlJobTypes),
    toggleWorkMode: (val: string) => toggleMultiValue('workModes', 'workMode', val, urlWorkModes),
    toggleExperienceLevel: (val: string) =>
      toggleMultiValue('experienceLevels', 'experienceLevel', val, urlExperienceLevels),
    setPostedWithinDays,
    setSalaryPeriod,
    setSortBy,
    setPage,
    commitSearchNow,
    clearAllFilters,
    updateParams,
  };
}
