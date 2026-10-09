export const fmt = (d: Date) => d.toISOString().slice(0, 10).replaceAll('-', '.');
export const pad = (n: number) => String(n).padStart(2, '0');
