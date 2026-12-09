export function SiteHeader() {
  return (
    <header className="site-header">
      <a className="wordmark" href="#top">
        Matka &amp; Mathani
      </a>
      <nav className="site-nav" aria-label="Main">
        <a href="#story">Our story</a>
        <a href="#shop">Products</a>
        <a className="btn btn-lime btn-sm" href="#shop">
          Shop now
        </a>
      </nav>
    </header>
  );
}
