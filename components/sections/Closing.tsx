'use client';

/** Closing band and footer. The band fades the page into the night field, like the end of the day. */
export function Closing() {
  return (
    <>
      <section className="section closing field-night" aria-labelledby="closing-title">
        <p className="ghost-word" aria-hidden="true">Kal</p>
        <div className="closing-band">
          <div>
            <h2 className="section-title" id="closing-title">
              Kal subah<span className="accent">taaza, aapke darwaze par.</span>
            </h2>
            <p className="section-lede">Get a note when a new batch is churned, and first pick of the small jars.</p>
          </div>
          <form className="subscribe" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="email" className="choice-label">
              Email
            </label>
            <div className="subscribe-row">
              <input id="email" type="email" required placeholder="you@example.com" autoComplete="email" />
              <button type="submit" className="btn btn-lime">
                Notify me
              </button>
            </div>
          </form>
        </div>
      </section>
      <footer className="site-footer field-night">
        <div className="footer-grid">
          <div>
            <p className="wordmark">
              Matka <span>&amp;</span> Mathani
            </p>
            <p className="footer-note">Slow dairy, set in clay and churned by hand. A concept brand.</p>
          </div>
          <nav aria-label="Footer">
            <a href="#story">Our story</a>
            <a href="#ghee">Ghee</a>
            <a href="#lab">Lab report</a>
            <a href="#faq">FAQ</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
