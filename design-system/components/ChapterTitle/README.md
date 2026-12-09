# ChapterTitle

The text block over each scroll chapter: a lime pill with the chapter number, a Mukta display title in Hinglish, and one or two serif italic lines of narration.

- **The consumer provides:** the eyebrow ("Chapter 05 · The churn"), the title ending in a full stop ("Haath se, dhyaan se.") and narration of at most two sentences.
- **Type:** eyebrow in a `lime` pill with `on-lime` text; title in `display-lg` (switch to `display-xl` on desktop); narration in the italic `narration` style and `ink-muted`, the only place the serif appears.
- **Placement:** in the open side of the illustration, inside `space-10` of clear space.
- **Night chapters:** wrap the chapter in `data-theme="night"`; the same classes read light on deep green.
- **Don't** stack two titles in one chapter or animate letters one by one; fade the block in as a whole.
