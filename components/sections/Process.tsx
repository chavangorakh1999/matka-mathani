import { MathaniIndicator } from '../MathaniIndicator';

/** Section 01, on the clay field the story fades into: three steps of the method as image cards. */
const steps = [
  {
    title: 'Set in clay',
    text: 'Milk is boiled slowly, cooled, and set overnight in earthen matkas with a spoon of yesterday’s curd.',
    image: '/frames/ch3-desktop/frame_040.webp',
  },
  {
    title: 'Churned by hand',
    text: 'At dawn the curd is churned with a wooden mathani until the butter rises and the buttermilk separates.',
    image: '/frames/ch5-desktop/frame_060.webp',
  },
  {
    title: 'Warmed till gold',
    text: 'The butter is heated over a low flame for hours, until it turns clear gold and smells nutty.',
    image: '/frames/ch6-desktop/frame_100.webp',
  },
];

export function Process() {
  return (
    <section id="process" tabIndex={-1} className="section process field-clay" aria-labelledby="process-title">
      <div className="section-head">
        <p className="section-num" aria-hidden="true">01</p>
        <div>
          <h2 className="section-title" id="process-title">
            Haath se banaya<span className="accent">jaise dadi banati thi.</span>
          </h2>
          <p className="section-lede">
            Three steps, no shortcuts. Curd, not cream. A wooden churner, not a machine. A low flame, not a timer.
          </p>
        </div>
        <MathaniIndicator />
      </div>
      <ol className="step-cards">
        {steps.map((s, i) => (
          <li key={s.title} className="step-card">
            <div className="step-img" style={{ backgroundImage: `url(${s.image})` }} aria-hidden="true" />
            <p className="step-index">0{i + 1}</p>
            <h3 className="step-title">{s.title}</h3>
            <p className="step-text">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
