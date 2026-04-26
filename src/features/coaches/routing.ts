export const buildCoachesLocation = (searchParams: URLSearchParams, coachId?: string) => {
  const search = searchParams.toString();
  return {
    pathname: coachId ? `/coaches/${coachId}` : '/coaches',
    search: search ? `?${search}` : '',
  };
};
