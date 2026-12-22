# Crescent Arc

Showcase site for Crescent Arc, a concept interior design studio: a marble slab opens on a render, and the render becomes the room that was built.

```
npm install
npm run media    # needs ffmpeg; builds the site's pictures from media/raw
npm run dev      # http://localhost:8050
npm test
npm run build    # static site in frontend/web/out, fails over the script budget
```

## Folders

```
crescent-arc/
  CLAUDE.md            rules for Claude Code: project rules first, then the engineering framework
  README.md            this file
  .gitignore           keeps node_modules, .env files and the original media out of git
  docs/
    PROJECT_BRIEF.md   Phase 0: what the project is, with open questions
    MEDIA_INVENTORY.md every media file: what it shows, and whether it can be used
    blueprints/        the engineering framework, 01 to 07
  media/
    README.md          where to put each kind of file
    raw/               originals as received, sorted by stage: renders, completed, site progress
    approved/          the files chosen for the site (empty for now)
```

Code: `frontend/web` (Next.js). `packages/` is kept for shared packages when the backend arrives.

## Next step

Put your pictures and videos in `media/raw/`, following `media/README.md`.
