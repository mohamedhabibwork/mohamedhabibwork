# WorkIndex

Projects as an index, not a card grid: year, title with a one-line summary, the first three technologies, and the category, separated by hairlines.

- This is the site's default way to list work. Use ProjectCard only where a picture has to lead (a case-study footer, a slide).
- The title turns `accent-text` on hover and focus. With a `cover`, the picture fades in beside the row on pointer devices 900px and wider (`duration-base`); it is decoration, so its alt is empty.
- Under 900px the row stacks: category, title, summary.
- Consumer provides: the items and each row's `href`.
