# Contributing to AwesomeLists

Thanks for wanting to add a resource! AwesomeLists is a free, hand-curated directory
maintained in spare time, and contributions happen through GitHub pull requests.

## 1. Add your resource

1. Fork the repository.
2. Add an entry to `src/data/awesome-items.json`:

   ```json
   {
     "title": "Your Project Name",
     "summary": "A brief, accurate description of your project",
     "url": "https://example.com",
     "addedAt": "2026-12-08T00:00:00Z",
     "category": "SaaS Boilerplate",
     "tags": ["Next.js", "TypeScript"],
     "description": "Optional detailed description",
     "image": "Optional image URL"
   }
   ```

3. Use an existing category and tags from `src/data/awsome-item-categories.json` and
   `src/data/awsome-item-tags.json`. If you need a new one, mention it in your pull request.
4. Set `addedAt` to the UTC time the resource is first added (ISO 8601). Keep it unchanged
   when you edit an existing resource.

## 2. Check before you submit

- The URL works and points to the correct resource.
- You have used or reviewed the resource and would recommend it.
- It isn't a duplicate. Search the directory first, and if something similar exists, explain
  in the pull request what makes yours different.

```bash
npm install
npm run lint
npx tsc --noEmit
npm test
```

## 3. Open the pull request

Describe what you added and tick the checklist in the pull request template.

## Other ways to help

Broken links, outdated entries, documentation fixes, and bug reports are all welcome. Open an
issue or a pull request. If AwesomeLists has been useful to you, starring the repository or
sharing it with other builders helps more people find it.
