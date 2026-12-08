'use client';

import { useId, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const VISIBLE_TAGS = 5;

export function ResourceTags({ tags, title }: { tags: string[]; title: string }) {
  const [expanded, setExpanded] = useState(false);
  const extraTagsId = useId();
  const remaining = tags.length - VISIBLE_TAGS;
  function badge(tag: string) {
    return (
      <Badge
        key={tag}
        variant="outline"
        className="text-muted-foreground max-w-full rounded-sm px-2.5 py-1 font-normal [overflow-wrap:anywhere]"
      >
        {tag}
      </Badge>
    );
  }
  return (
    <div
      role="group"
      aria-label={`Technologies for ${title}`}
      className="flex flex-wrap items-center gap-2"
    >
      {tags.slice(0, VISIBLE_TAGS).map(badge)}
      {remaining > 0 && (
        <>
          <div id={extraTagsId} className={expanded ? 'contents' : 'hidden'}>
            {tags.slice(VISIBLE_TAGS).map(badge)}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-primary h-9 px-2 text-xs"
            aria-expanded={expanded}
            aria-controls={extraTagsId}
            aria-label={
              expanded
                ? `Show fewer technologies for ${title}`
                : `Show ${remaining} more technologies for ${title}`
            }
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Show less' : `+${remaining}`}
          </Button>
        </>
      )}
    </div>
  );
}
