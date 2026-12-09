# ProductCard

A full-bleed image card for one product: the render fills the card and the name and pack sit in white over a soft green fade at the bottom.

- **The consumer provides:** a product render or illustration inside `.mm-card-art` (on `surface-alt`), and the name in `.mm-card-name` with the pack ("400 g · clay pot") in `.mm-card-pack`.
- **Selected or hovered:** add `mm-card-selected` for a 4px `khet` border, and a `.mm-card-tag` notch at the top holding the price and a lime `.mm-card-add` button with an `aria-label` naming the product.
- **Layout:** cards sit in a row of four with `space-4` gaps under a two-line heading, with round arrow buttons for the carousel.
- **Don't** put a struck-through "original price" on it, stack two tags, or give resting cards a shadow.
