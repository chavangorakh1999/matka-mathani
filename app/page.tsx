import { BasketProvider } from '@/components/Basket';
import { LoadProgressProvider } from '@/components/LoadProgress';
import { ModelPrefetch } from '@/components/ModelPrefetch';
import { Preloader } from '@/components/Preloader';
import { ScrollEffects } from '@/components/ScrollEffects';
import { SiteHeader } from '@/components/SiteHeader';
import { SmoothScroll } from '@/components/SmoothScroll';
import { Story, type StoryChapter } from '@/components/Story';
import { Closing } from '@/components/sections/Closing';
import { Faq } from '@/components/sections/Faq';
import { Shop } from '@/components/sections/Shop';
import { BasketDrawer } from '@/components/BasketDrawer';
import FpsMeter from '@/components/FpsMeter';
import { BasketFlightMount } from '@/components/BasketFlightMount';
import { LabReport } from '@/components/sections/LabReport';
import { Process } from '@/components/sections/Process';
import { VillageHero } from '@/components/sections/VillageHero';

const chapters: StoryChapter[] = [
  {
    field: 'dawn',
    frames: { desktop: '/frames/ch1-desktop/frame_{n}.webp', mobile: '/frames/ch1-mobile/frame_{n}.webp', count: 120 },
    ghostWord: 'Subah',
    eyebrow: 'Chapter 01 · Dawn',
    titleLines: ['Har subah'],
    accent: 'yahan se shuru hoti hai.',
    note: {
      label: '05:42 AM · The gaushala',
      text: 'Before the village wakes, Gauri is already up, waiting for the first light over the fields.',
    },
    stat: { value: '5:42', unit: 'AM', caption: 'first light over the fields' },
    callouts: [
      { x: 0.53, y: 0.63, label: 'Pital ki ghanti', at: 0.25 },
      { x: 0.86, y: 0.8, label: 'Bachhda, abhi neend mein', at: 0.5, side: 'left' },
    ],
    particles: 'dust',
    // The 3D gaushala (lib/live/dawn.ts), shown with ?live until Gauri's animated model arrives.
    live: 'dawn',
    length: 3.2,
  },
  {
    transition: 'fade',
    field: 'milk',
    // No vertical video yet: phones crop the desktop frames around the milker and the calf.
    frames: { desktop: '/frames/ch2-desktop/frame_{n}.webp', mobile: '/frames/ch2-mobile/frame_{n}.webp', count: 161, mobileFocusX: 0.72 },
    ghostWord: 'Doodh',
    eyebrow: 'Chapter 02 · The milking',
    titleLines: ['Pehle bachhde'],
    accent: 'ka hissa.',
    note: {
      label: '06:10 AM · Inside the shed',
      text: 'The calf has had her fill. Only then does the brass bucket come out, one slow pull at a time.',
    },
    stat: { countTo: 8, unit: 'L', caption: 'fresh milk this morning' },
    callouts: [
      { x: 0.55, y: 0.82, label: 'Pital ki baalti', at: 0.42 },
      { x: 0.66, y: 0.66, label: 'Pehle iska hissa', at: 0.04, until: 0.22 },
    ],
    particles: 'dust',
    length: 3.8,
  },
  {
    transition: 'milk',
    seam: 1.5,
    field: 'clay',
    // Gemini video, 1280x720. No vertical version yet: phones crop around the pot.
    frames: { desktop: '/frames/ch3-desktop/frame_{n}.webp', mobile: '/frames/ch3-mobile/frame_{n}.webp', count: 120, mobileFocusX: 0.52 },
    // The brass bucket pours the morning's milk into the handi before the boil plays.
    intro: { kind: 'pour-milk', share: 0.6 },
    pour3d: { model: '/models/brass-bucket.glb', mouth: [0.522, 0.478], mouthWidth: 0.155 },
    // The kitchen at sunrise in 3D (lib/live/boil.ts), shown with ?live; its opening camera puts the
    // handi's mouth where the pour aims (keep MOUTH_BOX there in step with pour3d.mouth).
    live: 'boil',
    ghostWord: 'Ubaal',
    eyebrow: 'Chapter 03 · The slow boil',
    titleLines: ['Dheemi aanch,'],
    accent: 'poora swaad.',
    note: {
      label: '07:30 AM · The chulha',
      text: 'The milk goes into a clay handi over a low wood fire and stays there for hours. A thick layer of malai gathers on top.',
    },
    stat: { value: '4', unit: 'hrs', caption: 'on a low flame' },
    callouts: [
      { x: 0.6, y: 0.47, label: 'Mitti ki handi', at: 0.64 },
      { x: 0.55, y: 0.8, label: 'Lakdi ki dheemi aanch', at: 0.78 },
    ],
    particles: 'embers',
    length: 4.4,
  },
  {
    transition: 'smoke',
    field: 'night',
    // Gemini video, 1280x720, no people. Phones crop around the matka and the diya.
    frames: { desktop: '/frames/ch4-desktop/frame_{n}.webp', mobile: '/frames/ch4-mobile/frame_{n}.webp', count: 120, mobileFocusX: 0.62 },
    callouts: [
      { x: 0.56, y: 0.47, label: 'Malmal ka kapda', at: 0.15 },
      { x: 0.83, y: 0.66, label: 'Diya, subah tak', at: 0.4, side: 'left' },
    ],
    particles: 'dust',
    // The night kitchen in 3D (lib/live/curd.ts), shown with ?live.
    live: 'curd',
    ghostWord: 'Dahi',
    eyebrow: 'Chapter 04 · Setting the curd',
    titleLines: ['Ek raat'],
    accent: 'ka intezaar.',
    note: {
      label: '10:00 PM · The matka',
      text: 'Once it is just warm to the touch, a spoon of yesterday’s curd goes in. The matka is covered and left alone till morning.',
    },
    stat: { countTo: 8, unit: 'hrs', caption: 'for the curd to set' },
    length: 2.6,
  },
  {
    transition: 'swirl',
    field: 'butter',
    // Gemini video, 1280x720, hands only. Phones crop around the matka and the churner.
    frames: { desktop: '/frames/ch5-desktop/frame_{n}.webp', mobile: '/frames/ch5-mobile/frame_{n}.webp', count: 120, mobileFocusX: 0.55 },
    live: 'churn', // the kitchen churn in 3D (lib/live/churn.ts), with ?live
    callouts: [
      { x: 0.55, y: 0.24, label: 'Lakdi ki mathani', at: 0.12 },
      { x: 0.6, y: 0.6, label: 'Upar aata makkhan', at: 0.45 },
    ],
    particles: 'flecks',
    ghostWord: 'Bilona',
    eyebrow: 'Chapter 05 · The bilona',
    titleLines: ['Haath se,'],
    accent: 'dhyaan se.',
    note: {
      label: '05:30 AM · The churn',
      text: 'The curd is churned with a wooden mathani, back and forth on a rope, until white makkhan floats up and chaas is left below.',
    },
    stat: { countTo: 400, unit: 'turns', caption: 'of the mathani, by hand' },
    length: 2.8,
  },
  {
    transition: 'gold',
    seam: 1.5,
    field: 'ghee',
    // Gemini video, 1280x720: butter melting to gold, the camera pushes in on the kadhai.
    frames: { desktop: '/frames/ch6-desktop/frame_{n}.webp', mobile: '/frames/ch6-mobile/frame_{n}.webp', count: 120, mobileFocusX: 0.6 },
    // The ghee is ladled into a jar in front of the softened last frame, then the shop opens.
    outro: { kind: 'pour-ghee', share: 0.5 },
    gheePour3d: true,
    // The morning kitchen in 3D (lib/live/ghee.ts), shown with ?live; the ghee pour plays over it as over the video.
    live: 'ghee',
    callouts: [
      { x: 0.6, y: 0.5, label: 'Makkhan, ghee banta hua', at: 0.1, until: 0.45 },
      { x: 0.58, y: 0.88, label: 'Dheemi aanch, ghanton tak', at: 0.25, until: 0.48 },
    ],
    particles: 'embers',
    ghostWord: 'Ghee',
    eyebrow: 'Chapter 06 · Golden ghee',
    titleLines: ['Sabr'],
    accent: 'ka sona.',
    note: {
      label: '08:00 AM · The kadhai',
      text: 'The makkhan is heated slowly in an iron kadhai until the water cooks off and it turns clear and golden, smelling of home.',
    },
    stat: { value: '25–30', unit: 'L', caption: 'of milk for one litre of ghee' },
    length: 4.6,
  },
];

export default function Home() {
  return (
    <LoadProgressProvider>
      <BasketProvider>
        <SmoothScroll>
          <Preloader />
          <ModelPrefetch />
          <a className="skip-link" href="#process">
            Skip the story
          </a>
          <SiteHeader />
          <FpsMeter />
          <main id="top">
            <VillageHero />
            <Story id="story" label="How our dairy is made" chapters={chapters} exitField="clay" />
            <Process />
            <Shop />
            <LabReport />
            <Faq />
          </main>
          <Closing />
          <ScrollEffects />
          <BasketFlightMount />
          <BasketDrawer />
        </SmoothScroll>
      </BasketProvider>
    </LoadProgressProvider>
  );
}
