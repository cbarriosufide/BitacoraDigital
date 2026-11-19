Build a small front-end-only prototype with Vite + React + TypeScript. No backend. This is a demo to test a workflow for a monitoring centre's incident logbook, replacing a shared Excel sheet and paper journal. Operators (up to 5-6 at once, sometimes only 2 handling many phone calls) need to log entries FAST.

## Core idea
Instead of a regular form, the operator types free text in a single editor and inserts inline "tags" using slash commands, like the /reporte command they already use in WhatsApp. Each tag is an inline chip inside the text that holds a structured value.

## Scope (only these two screens)
1. Create entry screen
2. Entries list screen (shown next to or below the editor on the same page is fine)

## Editor requirements
- Use TipTap (@tiptap/react) with a custom inline atomic node for tags and the TipTap suggestion utility for the slash menu.
- Typing "/" opens an autocomplete menu filtered as the user types (e.g. "/tiem" suggests "/tiempo"). Arrow keys + Enter/Tab select, Esc closes.
- Slash commands:
  - /tiempo: inserts a Time tag, pre-filled with the current date and time. Clicking the chip lets the user edit it (datetime input in a small popover).
  - /tipo: inserts an Incident Type tag. Pick from a hardcoded list (e.g. Vehiculo mal estacionado, Ruido excesivo, Persona sospechosa, Robo, Accidente de transito, Otro). The tag stores the type ID and shows its label.
  - /lugar: inserts a Location tag. Value is an object with a district (required) and optional street. Hardcode a few districts (San Pedro, Sabanilla, San Rafael, Mercedes). Editing happens in a popover. Design the value type so coordinates could be added later.
  - /persona: inserts a Reporting Person tag with free-text name and optional phone.
  - /reporte: inserts a full template: "Se reporta [tipo] en [lugar], reportado por [persona] a las [tiempo]" with empty placeholder tags. Tab jumps to the next placeholder.
  - /nota: plain note entry with no required tags.
- Empty required placeholders must look clearly highlighted.
- Tags are atomic: backspace deletes the whole chip.
- Keyboard-first: Ctrl+Enter saves the entry, and the editor is focused automatically after saving so the operator can start the next entry immediately.

## Entry types and validation
- Define entry types in one config file: "reporte" (requires tipo, lugar, tiempo) and "nota" (requires nothing). Entry type is determined by which command started it, or defaulted to "nota".
- On save, if a required tag is missing or empty, block saving and highlight what's missing with a short message.
- Keep "occurredAt" (from the Time tag) separate from "loggedAt" (automatic timestamp) and "operator" (hardcoded name for now, with a simple dropdown to switch operator for demo purposes).

## Data model (TypeScript types)
Entry: id, type, text (plain-text rendering of the content), content (TipTap JSON), tags (array of { kind, value, position }), occurredAt, loggedAt, operator, status ("abierto" | "en_proceso" | "cerrado").
Tag value types should be a discriminated union keyed by tag kind.

## Entries list
- Newest first, showing: logged time, operator, entry type, a readable one-line rendering of the text, and a status badge.
- Clicking a status badge cycles abierto -> en_proceso -> cerrado.
- Filters: free-text search, by incident type, by district, by status.
- Persist everything in localStorage (behind a small storage module so it can later be swapped for a real API). Seed with ~8 realistic sample entries on first load.

## Technical and code-quality requirements
- Vite + React + TypeScript (strict mode), function components and hooks only.
- Minimal dependencies: @tiptap/react, @tiptap/starter-kit, @tiptap/suggestion, tippy.js (or similar) for popups. Plain CSS or CSS modules, no UI framework needed. Clean and simple styling is enough.
- Folder structure: src/editor (tag node, slash-command menu, extensions), src/components, src/config (entry types, incident types, districts), src/storage, src/types.
- IMPORTANT: I'm learning React from this code. Write clear, readable code with short comments explaining WHY, especially for the TipTap custom node, the suggestion/slash-menu setup, and any non-obvious hooks. Prefer simple solutions over clever ones, and avoid unnecessary abstraction.
- UI text in Spanish; code, identifiers and comments in English.
- At the end, give me a short README with how to run it and a brief explanation of the main files and how the editor pieces fit together.

## Out of scope
Backend, authentication, real-time sync, WhatsApp integration, attachments, exports, tests.
