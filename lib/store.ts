export type LinkEntry = {
  slug: string;
  originalUrl: string;
  createdAt: number;
  clicks: number;
  clickLog: number[];
};

const store = new Map<string, LinkEntry>();

export function saveUrl(slug: string, url: string): LinkEntry {
  const entry: LinkEntry = {
    slug,
    originalUrl: url,
    createdAt: Date.now(),
    clicks: 0,
    clickLog: [],
  };
  store.set(slug, entry);
  return entry;
}

export function getEntry(slug: string): LinkEntry | undefined {
  return store.get(slug);
}

export function incrementClick(slug: string) {
  const entry = store.get(slug);
  if (entry) {
    entry.clicks++;
    entry.clickLog.push(Date.now());
  }
}

export function slugExists(slug: string): boolean {
  return store.has(slug);
}

export function getAllEntries(): LinkEntry[] {
  return Array.from(store.values()).sort((a, b) => b.createdAt - a.createdAt);
}

export function deleteEntry(slug: string): boolean {
  return store.delete(slug);
}

export function getTotalClicks(): number {
  let total = 0;
  store.forEach((e) => (total += e.clicks));
  return total;
}