export const img = (p: string | null | undefined, size = 'w342') => (p ? `https://image.tmdb.org/t/p/${size}${p}` : null);
