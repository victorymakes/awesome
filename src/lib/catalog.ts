import type { AwsomeItem } from '@/model/awsome-item';

export const CATALOG_PAGE_SIZE = 12;
export const FEATURED_RESOURCE_URL = 'https://launchsaas.org';
export type CatalogSort = 'random' | 'newest';

export function catalogSort(value: string | null | undefined): CatalogSort {
  return value === 'newest' ? 'newest' : 'random';
}

export function validCatalogSeed(value: string): boolean {
  return /^[a-zA-Z0-9_-]{1,64}$/.test(value);
}

export interface CatalogQuery {
  category?: string;
  tags?: string[];
  page?: number;
  q?: string;
  sort?: CatalogSort;
  seed?: string;
}

// Seeded Fisher–Yates keeps every page in the same browsing round in one order.
function shuffle<T>(items: T[], seed: string): T[] {
  let state = 2166136261;
  for (let index = 0; index < seed.length; index++) {
    state = Math.imul(state ^ seed.charCodeAt(index), 16777619);
  }
  for (let index = items.length - 1; index > 0; index--) {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    const other = Math.floor((((value ^ (value >>> 14)) >>> 0) / 4294967296) * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}

export function queryCatalog(items: readonly AwsomeItem[], query: CatalogQuery = {}) {
  const words = (query.q ?? '').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const selectedTags = [...new Set(query.tags?.filter(Boolean) ?? [])];
  const matches = items.filter((item) => {
    if (query.category && item.category !== query.category) return false;
    if (!selectedTags.every((tag) => item.tags.includes(tag))) return false;
    const text = [item.title, item.summary, item.description, item.category, ...item.tags]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase();
    return words.every((word) => text.includes(word));
  });
  // A stable identity breaks date ties and makes the seed independent of JSON ordering.
  matches.sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0));
  if (catalogSort(query.sort) === 'newest') {
    matches.sort((a, b) => Date.parse(b.addedAt) - Date.parse(a.addedAt));
  } else {
    shuffle(matches, query.seed ?? 'catalog');
  }
  if (!words.length && !query.category && !selectedTags.length) {
    const featuredIndex = matches.findIndex((item) => item.url === FEATURED_RESOURCE_URL);
    if (featuredIndex > 0) matches.unshift(...matches.splice(featuredIndex, 1));
  }
  const total = Math.ceil(matches.length / CATALOG_PAGE_SIZE);
  const requested = Number.isFinite(query.page) ? Math.floor(query.page!) : 1;
  const page = Math.min(Math.max(1, requested), Math.max(1, total));
  return {
    page,
    total,
    count: matches.length,
    data: matches.slice((page - 1) * CATALOG_PAGE_SIZE, page * CATALOG_PAGE_SIZE),
  };
}
