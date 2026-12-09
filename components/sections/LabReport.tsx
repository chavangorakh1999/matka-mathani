/**
 * Section 03: what every batch is tested for, as a readable card instead of a buried PDF link.
 * Test names come from the brief; results and the report link are placeholders until real batches exist.
 */
const tests = [
  { name: 'Milk fat', note: 'Confirms it is pure milk fat, nothing added.' },
  { name: 'Adulteration', note: 'Screens for vegetable oils and animal fats.' },
  { name: 'Pesticide residue', note: 'Checked against food-safety limits.' },
  { name: 'Heavy metals', note: 'Lead, cadmium, arsenic, mercury.' },
  { name: 'Trans fats', note: 'Measured, so you know the number.' },
];

export function LabReport() {
  return (
    <section className="section lab field-milk" id="lab" aria-labelledby="lab-title">
      <div className="section-head">
        <p className="section-num" aria-hidden="true">03</p>
        <div>
          <h2 className="section-title" id="lab-title">
            Har batch, test kiya<span className="accent">every batch, tested.</span>
          </h2>
          <p className="section-lede">
            Each batch goes to an independent food lab before it is jarred. The batch number on your jar opens its report.
          </p>
        </div>
      </div>
      <div className="lab-card">
        <div className="lab-card-head">
          <p className="chapter-micro">Sample batch · MM-0412</p>
          <p className="lab-badge">Report available</p>
        </div>
        <ul className="lab-list">
          {tests.map((t) => (
            <li key={t.name}>
              <span className="lab-tick" aria-hidden="true" />
              <span className="lab-name">{t.name}</span>
              <span className="lab-note">{t.note}</span>
            </li>
          ))}
        </ul>
        <a className="btn btn-outline" href="#lab">
          View sample report
        </a>
        <p className="lab-fineprint">Sample shown for the concept; real reports are linked per batch.</p>
      </div>
    </section>
  );
}
