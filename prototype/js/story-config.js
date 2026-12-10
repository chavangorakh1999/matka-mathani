// Same data as the chapters in app/page.tsx.
export const chapters = [
  {
    field: 'dawn', ghost: 'Subah', eyebrow: 'Chapter 01 · Dawn', titleLines: ['Har subah'], accent: 'yahan se shuru hoti hai.',
    note: { label: '05:42 AM · The gaushala', text: 'Before the village wakes, Gauri is already up, waiting for the first light over the fields.' },
    stat: { value: '5:42', unit: 'AM', caption: 'first light over the fields' },
    callouts: [{ x: 0.53, y: 0.63, label: 'Pital ki ghanti', at: 0.25 }, { x: 0.86, y: 0.8, label: 'Bachhda, abhi neend mein', at: 0.5, side: 'left' }],
    particles: 'dust',
    frames: { desktop: '../public/frames/ch1-desktop/frame_{n}.webp', mobile: '../public/frames/ch1-mobile/frame_{n}.webp', count: 120 },
    length: 3.2,
  },
  {
    field: 'milk', ghost: 'Doodh', eyebrow: 'Chapter 02 · The milking', titleLines: ['Pehle bachhde'], accent: 'ka hissa.',
    note: { label: '06:10 AM · Inside the shed', text: 'The calf has had her fill. Only then does the brass bucket come out, one slow pull at a time.' },
    stat: { countTo: 8, unit: 'L', caption: 'fresh milk this morning' },
    callouts: [{ x: 0.55, y: 0.82, label: 'Pital ki baalti', at: 0.3 }, { x: 0.78, y: 0.64, label: 'Pehle iska hissa', at: 0.55 }],
    particles: 'dust',
    frames: { desktop: '../public/frames/ch2-desktop/frame_{n}.webp', count: 120, mobileFocusX: 0.8 },
    length: 3.2,
  },
  {
    field: 'clay', ghost: 'Ubaal', eyebrow: 'Chapter 03 · The slow boil', titleLines: ['Dheemi aanch,'], accent: 'poora swaad.',
    frames: { desktop: '../public/frames/ch3-desktop/frame_{n}.webp', count: 120, mobileFocusX: 0.52 },
    callouts: [{ x: 0.6, y: 0.47, label: 'Mitti ki handi', at: 0.15 }, { x: 0.55, y: 0.8, label: 'Lakdi ki dheemi aanch', at: 0.35 }],
    particles: 'embers',
    note: { label: '07:30 AM · The chulha', text: 'The milk goes into a clay handi over a low wood fire and stays there for hours. A thick layer of malai gathers on top.' },
    stat: { value: '4', unit: 'hrs', caption: 'on a low flame' },
    length: 2.6,
  },
  {
    field: 'night', ghost: 'Dahi', eyebrow: 'Chapter 04 · Setting the curd', titleLines: ['Ek raat'], accent: 'ka intezaar.',
    frames: { desktop: '../public/frames/ch4-desktop/frame_{n}.webp', count: 120, mobileFocusX: 0.62 },
    callouts: [{ x: 0.56, y: 0.47, label: 'Malmal ka kapda', at: 0.15 }, { x: 0.83, y: 0.66, label: 'Diya, subah tak', at: 0.4, side: 'left' }],
    particles: 'dust',
    note: { label: '10:00 PM · The matka', text: 'Once it is just warm to the touch, a spoon of yesterday’s curd goes in. The matka is covered and left alone till morning.' },
    stat: { countTo: 8, unit: 'hrs', caption: 'for the curd to set' },
    length: 2.6,
  },
  {
    field: 'butter', ghost: 'Bilona', eyebrow: 'Chapter 05 · The bilona', titleLines: ['Haath se,'], accent: 'dhyaan se.',
    pending: 'a wooden mathani turned with a rope in the matka, makkhan rising to the top', sketch: 'churn', particles: 'flecks',
    note: { label: '05:30 AM · The churn', text: 'The curd is churned with a wooden mathani, back and forth on a rope, until white makkhan floats up and chaas is left below.' },
    stat: { countTo: 400, unit: 'turns', caption: 'of the mathani, by hand' },
    length: 2.8,
  },
  {
    field: 'ghee', ghost: 'Ghee', eyebrow: 'Chapter 06 · Golden ghee', titleLines: ['Sabr'], accent: 'ka sona.',
    pending: 'makkhan melting in an iron kadhai, turning from white to gold', sketch: 'ghee', particles: 'embers',
    note: { label: '08:00 AM · The kadhai', text: 'The makkhan is heated slowly in an iron kadhai until the water cooks off and it turns clear and golden, smelling of home.' },
    stat: { value: '25–30', unit: 'L', caption: 'of milk for one litre of ghee' },
    length: 3,
  },
];
export const exitField = 'clay';
