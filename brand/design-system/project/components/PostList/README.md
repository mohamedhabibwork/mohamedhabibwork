# PostList

Blog posts as rows: reading time and tag, then the title, then an optional excerpt.

- The blog is written in Arabic with English technical terms inline. Give each Arabic item `lang="ar"` and `dir="rtl"` so it sets in Readex Pro, right-aligned, without tracking, even on an English page.
- Leave the English terms as they are inside the Arabic sentence; the browser orders them.
- Titles stay under 32 characters wide per line (`max-width: 32ch`) so they wrap into a block rather than one long line.
