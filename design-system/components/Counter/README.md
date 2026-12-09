# Counter

A large number that ticks with scroll to make a step of the process tangible: litres milked, turns of the churn, hours of setting, milk per jar of ghee.

- **The consumer provides:** the current value (driven by scroll progress), a short unit in `.mm-counter-unit` and a lowercase label in `.mm-counter-label`.
- **Type:** the number in the `counter` style in `khet`, with tabular figures so it does not jitter; the label in `caption` and `ink-muted`.
- **Honesty:** every final number must be the farm's real figure (the preview values are placeholders). Count up smoothly; never loop or overshoot.
- **Don't** show more than two counters at once or use them for prices.
