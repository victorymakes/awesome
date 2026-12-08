import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  CATALOG_PAGE_SIZE,
  FEATURED_RESOURCE_URL,
  catalogSort,
  queryCatalog,
  validCatalogSeed,
} from './catalog.ts';

const items = Array.from({ length: 25 }, (_, index) => ({
  title: `Starter ${index + 1}`,
  summary: index === 0 ? 'Team billing with email' : 'A starter for builders',
  category: index === 24 ? 'Developer Tool' : 'SaaS Boilerplate',
  url: `https://example.com/${index}`,
  addedAt: new Date(Date.UTC(2024, 0, 25 - index)).toISOString(),
  tags: index < 3 ? ['Next.js', 'Stripe'] : ['Nuxt.js'],
}));

test('combines keyword, exact category, and all selected technology tags', () => {
  const result = queryCatalog(items, {
    q: 'TEAM billing',
    category: 'SaaS Boilerplate',
    tags: ['Next.js', 'Stripe'],
  });
  assert.equal(result.count, 1);
  assert.equal(result.data[0].title, 'Starter 1');
  assert.equal(queryCatalog(items, { category: 'Developer Tool' }).count, 1);
  assert.equal(queryCatalog(items, { tags: ['Next.js', 'Nuxt.js'] }).count, 0);
});

test('clamps invalid and out-of-range pages without losing the result count', () => {
  for (const page of [-1, 0, NaN, Infinity]) assert.equal(queryCatalog(items, { page }).page, 1);
  const last = queryCatalog(items, { page: 999 });
  assert.equal(last.page, 3);
  assert.equal(last.count, 25);
  assert.equal(last.data.length, 1);
  assert.equal(queryCatalog(items, { page: 2.9, sort: 'newest' }).data[0].title, 'Starter 13');
});

test('empty filters and no matches have a stable first page', () => {
  assert.equal(queryCatalog(items, { q: '  ', tags: [''] }).count, 25);
  const empty = queryCatalog(items, { q: 'unavailable query', page: 999 });
  assert.deepEqual(empty, { page: 1, total: 0, count: 0, data: [] });
});

test('random is reproducible across pages, changes with the seed, and never mutates its source', () => {
  const source = structuredClone(items);
  const allPages = (seed) =>
    [1, 2, 3].flatMap((page) =>
      queryCatalog(items, { sort: 'random', seed, page }).data.map((item) => item.url),
    );
  const first = allPages('first-round');
  assert.deepEqual(allPages('first-round'), first);
  assert.notDeepEqual(allPages('next-round'), first);
  assert.equal(new Set(first).size, items.length);
  assert.deepEqual([...first].sort(), items.map((item) => item.url).sort());
  assert.deepEqual(items, source);
  assert.deepEqual(
    queryCatalog([...items].reverse(), { seed: 'first-round' }).data,
    queryCatalog(items, { seed: 'first-round' }).data,
  );
});

test('newest uses first-added timestamps with stable URL ties, then paginates', () => {
  const dated = [
    { ...items[0], url: 'https://example.com/z', addedAt: '2026-12-08T08:00:00Z' },
    { ...items[1], url: 'https://example.com/b', addedAt: '2026-12-08T09:00:00Z' },
    { ...items[2], url: 'https://example.com/a', addedAt: '2026-12-08T09:00:00Z' },
  ];
  assert.deepEqual(
    queryCatalog(dated, { sort: 'newest' }).data.map((item) => item.url),
    ['https://example.com/a', 'https://example.com/b', 'https://example.com/z'],
  );
  const result = queryCatalog(items, { sort: 'newest', page: 2 });
  assert.deepEqual(result.data, items.slice(CATALOG_PAGE_SIZE, CATALOG_PAGE_SIZE * 2));
});

test('Featured occupies one first-page slot and never repeats on later pages in either order', () => {
  const featured = {
    ...items[0],
    title: 'LaunchSaaS',
    url: FEATURED_RESOURCE_URL,
    addedAt: '2020-01-01T00:00:00Z',
  };
  const source = [...items, featured];
  for (const sort of ['random', 'newest']) {
    const first = queryCatalog(source, { sort, seed: 'featured-round' });
    assert.equal(first.data[0].url, FEATURED_RESOURCE_URL);
    assert.equal(first.data.length, CATALOG_PAGE_SIZE);
    assert.equal(first.count, source.length);
    const pages = [1, 2, 3].flatMap(
      (page) => queryCatalog(source, { sort, seed: 'featured-round', page }).data,
    );
    assert.equal(new Set(pages.map((item) => item.url)).size, source.length);
    assert.equal(pages.filter((item) => item.url === FEATURED_RESOURCE_URL).length, 1);
    for (const filter of [
      { q: 'starter' },
      { category: 'Developer Tool' },
      { tags: ['Nuxt.js'] },
    ]) {
      const filtered = queryCatalog(source, { ...filter, sort, seed: 'featured-round' });
      assert.ok(filtered.data.every((item) => item.url !== FEATURED_RESOURCE_URL));
    }
    const matching = queryCatalog(source, { q: 'LaunchSaaS', sort, seed: 'featured-round' });
    assert.deepEqual(matching.data, [featured]);
    const ordinary = queryCatalog(source, { category: 'SaaS Boilerplate', sort: 'newest' });
    assert.equal(ordinary.data[0].url, items[0].url);
  }
  assert.ok(
    Array.from(
      { length: 10 },
      (_, index) =>
        queryCatalog(source, { category: 'SaaS Boilerplate', seed: `round-${index}` }).data[0].url,
    ).some((url) => url !== FEATURED_RESOURCE_URL),
  );
});

test('filters apply before either ordering and page boundaries', () => {
  for (const sort of ['random', 'newest']) {
    const filtered = queryCatalog(items, {
      sort,
      seed: 'filtered-round',
      tags: ['Next.js'],
      page: 999,
    });
    assert.equal(filtered.count, 3);
    assert.equal(filtered.page, 1);
    assert.equal(filtered.total, 1);
    assert.deepEqual(
      filtered.data.map((item) => item.url).sort(),
      items
        .slice(0, 3)
        .map((item) => item.url)
        .sort(),
    );
  }
});

test('sort and seed URL inputs have bounded, predictable defaults', () => {
  for (const value of [undefined, null, '', 'invalid', 'NEWEST'])
    assert.equal(catalogSort(value), 'random');
  assert.equal(catalogSort('newest'), 'newest');
  assert.equal(validCatalogSeed('browsing-round_123'), true);
  for (const value of ['', 'x'.repeat(65), 'seed with spaces', '<script>'])
    assert.equal(validCatalogSeed(value), false);
});

test('every catalog resource has a valid first-added UTC timestamp and a unique URL', () => {
  const catalog = JSON.parse(
    readFileSync(new URL('../data/awesome-items.json', import.meta.url), 'utf8'),
  );
  assert.equal(new Set(catalog.map((item) => item.url)).size, catalog.length);
  for (const item of catalog) {
    assert.match(item.addedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/, item.title);
    assert.ok(Number.isFinite(Date.parse(item.addedAt)), item.title);
    assert.equal(
      new Date(item.addedAt).toISOString().replace('.000Z', 'Z'),
      item.addedAt,
      item.title,
    );
  }
});
