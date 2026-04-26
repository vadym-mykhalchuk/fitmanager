export const updateSearchParam = (searchParams: URLSearchParams, key: string, value: string): URLSearchParams => {
  const next = new URLSearchParams(searchParams);

  if (value.trim()) {
    next.set(key, value);
  } else {
    next.delete(key);
  }

  return next;
};

export const buildAthletesLocation = (searchParams: URLSearchParams, athleteId?: string) => {
  const search = searchParams.toString();

  return {
    pathname: athleteId ? `/athletes/${athleteId}` : '/athletes',
    search: search ? `?${search}` : '',
  };
};
