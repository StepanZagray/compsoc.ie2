# Docs

Documentation for the CompSoc.ie project. This folder is for humans and agents; **it is not part of the production build** (Vite only bundles `src/` and uses `public/`).

## Index

| Doc | Description |
|-----|-------------|
| [project-structure.md](project-structure.md) | Directory layout, conventions, key files. |
| [design-tokens.md](design-tokens.md) | The desktop grammar (windows, focus, type, motion), the desktop engine (workspaces, the strip, spawning, input, timing) and its API for pages. |
| [deployment.md](deployment.md) | Cloudflare Pages SSG: build command, output `dist/client`. |
| [updating-committee.md](updating-committee.md) | How to add/update committee members and years. |

## For agents

- Use **`#/`** for imports from `src/` (e.g. `#/components/ui/button`).
- **The desktop:** every page is a workspace of windows in a horizontal strip, run by the engine in `src/components/desktop/` (`Workspace`, `Column`, `Window`, `useDesktop`). Read "The desktop" in [design-tokens.md](design-tokens.md) before building or changing a page, and keep the page's entry in `src/lib/windows.ts` true to its windows.
- **Colours:** the theme's tokens live in `src/styles.css` only (`--border`, `--border-accent`, ...); use them and their alpha variants, never new colours.
- **UI components:** Base UI + CVA in `src/components/ui/`. For new shadcn-style components, use the command in `.cursorrules` (e.g. `pnpm dlx shadcn@latest add <component>`).
