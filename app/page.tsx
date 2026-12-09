import { LoadProgressProvider } from '@/components/LoadProgress';
import { Preloader } from '@/components/Preloader';
import { SiteHeader } from '@/components/SiteHeader';
import { SmoothScroll } from '@/components/SmoothScroll';
import { Story, type StoryChapter } from '@/components/Story';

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
      <SmoothScroll>
        <Preloader />
        <SiteHeader />
        <main id="top">
          <Story id="story" label="How our dairy is made" chapters={chapters} exitField="clay" />

          {/* Placeholder until chapter 3's frames exist; it becomes the next chapter in `chapters`. */}
          <section className="next-chapter field-clay" aria-labelledby="ch3-title">
            <p className="chapter-micro">Chapter 03 · The slow boil</p>
            <h2 className="heading" id="ch3-title">
              Dheemi aanch, poora swaad.
            </h2>
            <p className="body-lg">The milk warms over a wood fire until a thick layer of malai forms on top.</p>
          </section>
        </main>
      </SmoothScroll>
    </LoadProgressProvider>
  );
}
