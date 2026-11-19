# Bitácora municipal

Prototype front-end for a monitoring centre's incident logbook. It uses TipTap for a fast free-text editor with inline `/tipo` and `/tiempo` tags.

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

The current slice saves every entry as a `reporte` and requires both tags. `/lugar`, `/persona`, `/reporte`, and `/nota` are intentionally left for the next iteration.
