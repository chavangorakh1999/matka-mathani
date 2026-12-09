// Same data as the chapters in app/page.tsx.
export const chapters = [
  {
    field: 'dawn', ghost: 'Subah', eyebrow: 'Chapter 01 · Dawn', titleLines: ['Har subah'], accent: 'yahan se shuru hoti hai.',
    note: { label: '05:42 AM · The gaushala', text: 'Before the village wakes, Gauri is already up, waiting for the first light over the fields.' },
    stat: { value: '5:42', unit: 'AM', caption: 'first light over the fields' },
    frames: { desktop: '../public/frames/ch1-desktop/frame_{n}.webp', mobile: '../public/frames/ch1-mobile/frame_{n}.webp', count: 120 },
    length: 3.2,
  },
  {
    field: 'milk', ghost: 'Doodh', eyebrow: 'Chapter 02 · The milking', titleLines: ['Pehle bachhde'], accent: 'ka hissa.',
    note: { label: '06:10 AM · Inside the shed', text: 'The calf has had her fill. Only then does the brass bucket come out, one slow pull at a time.' },
    stat: { countTo: 8, unit: 'L', caption: 'fresh milk this morning' },
    frames: { desktop: '../public/frames/ch2-desktop/frame_{n}.webp', count: 120, mobileFocusX: 0.8 },
    length: 3.2,
  },
];
export const exitField = 'clay';
