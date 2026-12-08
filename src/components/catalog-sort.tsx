'use client';

import { useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { CatalogSort as Sort } from '@/lib/catalog';

export function CatalogSort({ sort, seed }: { sort: Sort; seed: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function update(nextSort: Sort, nextSeed = seed) {
    if (pending) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('sort', nextSort);
    if (nextSeed) params.set('seed', nextSeed);
    params.delete('page');
    startTransition(() => router.push(`/?${params.toString()}`, { scroll: false }));
  }

  return (
    <div className="flex flex-wrap items-center gap-3" aria-busy={pending}>
      <ToggleGroup
        type="single"
        value={sort}
        onValueChange={(value) => {
          if (value === 'random' || value === 'newest') {
            if (value !== sort) update(value, seed || crypto.randomUUID());
          }
        }}
        aria-disabled={pending}
        className="aria-disabled:opacity-50"
        aria-label="Resource sort order"
      >
        <ToggleGroupItem value="random">Random</ToggleGroupItem>
        <ToggleGroupItem value="newest">Newest</ToggleGroupItem>
      </ToggleGroup>
      {sort === 'random' && (
        <Button
          type="button"
          variant="ghost"
          aria-disabled={pending}
          className="aria-disabled:opacity-50"
          onClick={() => update('random', crypto.randomUUID())}
        >
          <Shuffle aria-hidden="true" />
          Shuffle
        </Button>
      )}
      <span role="status" className="sr-only">
        {pending ? 'Updating resource order…' : ''}
      </span>
    </div>
  );
}
