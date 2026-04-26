export const buildScheduleLocation = (searchParams: URLSearchParams, workoutId?: string) => {
  const search = searchParams.toString();
  return {
    pathname: workoutId ? `/schedule/${workoutId}` : '/schedule',
    search: search ? `?${search}` : '',
  };
};

export const updateScheduleSearchParams = (
  searchParams: URLSearchParams,
  updates: { q?: string; type?: string | null },
): URLSearchParams => {
  const next = new URLSearchParams(searchParams);

  if (updates.q !== undefined) {
    if (updates.q.trim()) {
      next.set('q', updates.q);
    } else {
      next.delete('q');
    }
  }

  if (updates.type !== undefined) {
    if (updates.type && updates.type !== '__all__') {
      next.set('type', updates.type);
    } else {
      next.delete('type');
    }
  }

  return next;
};
