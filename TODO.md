# TODO - Journal route/page + DB sync

## Plan checkpoints
- [ ] 1) Add new journal fields to Mongo schema (server/src/models/JournalEntry.ts)
- [ ] 2) Extend server zod validation (server/src/controllers/journalController.ts) for create/update
- [ ] 3) Extend client types (client/src/types/index.ts) for new fields
- [ ] 4) Update client JournalForm UI to match the provided journal text/checkbox/radio layout, storing each field
- [ ] 5) Update client JournalDetailPage UI (read-only) to render the new layout/sections and values
- [ ] 6) Update Journal edit page defaults mapping to new fields
- [ ] 7) Run typecheck/build + basic lint/test (npm scripts)

