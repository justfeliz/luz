export function adminPage(page: number, total: number, pageSize: number) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.max(0, Math.min(page, pages - 1));
  return { pages, current, start: current * pageSize, end: (current + 1) * pageSize };
}