## Unreleased: the custom tag catalog

### Added

- Added: with Exponential 6.0.15 and `ezoe.ini [EditorSettings] CustomTagCatalog=enabled`, Insert custom tag and editing
  a custom tag open ezoe's shared custom tag catalog (search, families, favorites, recently used, live preview, a typed
  widget for each attribute of a library tag, nesting by the tag's rules), and `/` at the start of an empty paragraph
  opens it (`CustomTagSlashInsert`). The template passes `customTagCatalog`; the code is in
  `src/js/ui/customtag-catalog.js`, the tag is written by the same code as the classic dialog's.

### Updated

- Updated: the classic custom tag dialog stays for atomic inline custom tags (formulas), with an older ezoe, and whenever
  the catalog cannot be loaded.
