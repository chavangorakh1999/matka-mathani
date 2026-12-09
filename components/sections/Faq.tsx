/** Section 04: the six questions people actually ask, right next to the product, in plain answers. */
const faqs = [
  {
    q: 'What makes bilona ghee different?',
    a: 'It is made from curd, not cream. The curd is churned by hand into butter, and the butter is slowly heated into ghee. It takes longer and uses more milk, and it tastes deeper and grainier.',
  },
  {
    q: 'Why does it cost more than regular ghee?',
    a: 'Because of the milk. It takes roughly 25 to 30 litres of milk, and days of setting and churning, to make one kilo.',
  },
  {
    q: 'Glass jar or steel dolchi?',
    a: 'Glass lets you see the grain and suits smaller packs on the kitchen shelf. The steel dolchi is the traditional can for larger packs and gifting, and keeps light out.',
  },
  {
    q: 'How should I store it?',
    a: 'Keep the lid closed, use a dry spoon, and store it away from sunlight. It does not need a fridge. It is best within 12 months of the date on the jar.',
  },
  { q: 'Can I see the lab report?', a: 'Yes. Every jar has a batch number that opens that batch’s report.' },
  { q: 'How fast is delivery?', a: 'Most orders arrive in 2 to 4 days across India.' },
];

export function Faq() {
  return (
    <section className="section faq field-milk" id="faq" aria-labelledby="faq-title">
      <div className="section-head">
        <p className="section-num" aria-hidden="true">04</p>
        <div>
          <h2 className="section-title" id="faq-title">
            Aapke sawaal<span className="accent">your questions.</span>
          </h2>
        </div>
      </div>
      <div className="faq-list">
        {faqs.map((f) => (
          <details key={f.q} className="faq-item">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
