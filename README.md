# Bitácora municipal

Prototype front-end for a monitoring centre's incident logbook. It uses TipTap for a fast free-text editor with inline `/tipo`, `/tiempo`, and compound `/ubicacion` tags.

## Run locally

This environment does not have Node installed globally. With Nix:

```bash
nix shell nixpkgs#nodejs
npm install
npm run dev
```

For a production check, run `npm run build`.

## Main pieces

- `src/App.tsx`: page state, saving/validation, keyboard shortcut, and the operator selector.
- `src/editor/TagNode.tsx`: the custom atomic TipTap node. It renders tags as chips and opens the small value editor when clicked.
- `src/editor/SlashCommand.ts`: TipTap Suggestion setup for the slash menu.
- `src/editor/SlashMenu.tsx`: Spanish menu UI for `/tipo` and `/tiempo`.
- `src/components/EntryList.tsx`: newest-first list, filters, and status cycling.
- `src/storage/entries.ts`: localStorage boundary and first-load seed data.
- `src/types` and `src/config`: data types, incident choices, and entry rules.

The current slice saves every entry as a `reporte` and requires `/tipo` and `/tiempo`. `/persona`, `/reporte`, and `/nota` are intentionally left for the next iteration. `/ubicacion` stores a required district and optional area in one atomic tag.

## Offline auto-tagging

The composer includes an `Auto-aplicar al guardar` switch. `src/editor/autoTagging.ts` looks for Spanish incident keywords and common time phrases such as `a las 3:45 pm` or `hace 20 minutos`. Suggestions are always shown; when auto-apply is enabled, missing tags are inserted immediately before the entry is created. With it disabled, the operator can apply one suggestion or use `Aplicar todas`. The rules are local, deterministic, and can be expanded as real operator wording is collected.
