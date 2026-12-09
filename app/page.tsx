import { BasketProvider } from '@/components/Basket';
import { LoadProgressProvider } from '@/components/LoadProgress';
import { Preloader } from '@/components/Preloader';
import { SiteHeader } from '@/components/SiteHeader';
import { SmoothScroll } from '@/components/SmoothScroll';
import { Story, type StoryChapter } from '@/components/Story';
import { Closing } from '@/components/sections/Closing';
import { Faq } from '@/components/sections/Faq';
import { GheeShop } from '@/components/sections/GheeShop';
import { LabReport } from '@/components/sections/LabReport';
import { Process } from '@/components/sections/Process';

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
    length: 3.2,
  },
  {
    field: 'milk',
    // No vertical video yet: phones crop the desktop frames around the milker and the calf.
    frames: { desktop: '/frames/ch2-desktop/frame_{n}.webp', count: 120, mobileFocusX: 0.8 },
    ghostWord: 'Doodh',
    eyebrow: 'Chapter 02 · The milking',
    titleLines: ['Pehle bachhde'],
    accent: 'ka hissa.',
    note: {
      label: '06:10 AM · Inside the shed',
      text: 'The calf has had her fill. Only then does the brass bucket come out, one slow pull at a time.',
    },
    stat: { countTo: 8, unit: 'L', caption: 'fresh milk this morning' },
    length: 3.2,
  },
];

export default function Home() {
  return (
    <LoadProgressProvider>
      <BasketProvider>
        <SmoothScroll>
          <Preloader />
          <SiteHeader />
          <main id="top">
            <Story id="story" label="How our dairy is made" chapters={chapters} exitField="clay" />
            <Process />
            <GheeShop />
            <LabReport />
            <Faq />
          </main>
          <Closing />
        </SmoothScroll>
      </BasketProvider>
    </LoadProgressProvider>
  );
}
