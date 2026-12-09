import { LoadProgressProvider } from '@/components/LoadProgress';
import { Preloader } from '@/components/Preloader';
import { ScrollChapter } from '@/components/ScrollChapter';
import { SiteHeader } from '@/components/SiteHeader';
import { SmoothScroll } from '@/components/SmoothScroll';

export default function Home() {
  return (
    <LoadProgressProvider>
      <SmoothScroll>
        <Preloader />
        <SiteHeader />
        <main id="top">
          <ScrollChapter
            id="story"
            reportsLoading
            headingLevel={1}
            frames={{
              desktop: '/frames/ch1-desktop/frame_{n}.webp',
              mobile: '/frames/ch1-mobile/frame_{n}.webp',
              count: 120,
            }}
            eyebrow="Chapter 01 · Dawn"
            titleId="ch1-title"
            title="Har subah yahan se shuru hoti hai."
            narration="Before the village wakes, Gauri is already up, waiting for the first light over the fields."
          />

          <ScrollChapter
            frames={{
              desktop: '/frames/ch2-desktop/frame_{n}.webp',
              count: 120,
              // No vertical video yet: phones crop the desktop frames around the milker and the calf.
              mobileFocusX: 0.8,
            }}
            eyebrow="Chapter 02 · The milking"
            titleId="ch2-title"
            title="Pehle bachhde ka hissa."
            narration="The calf has had her fill. Only then does the brass bucket come out, one slow pull at a time."
          />

          {/* Placeholder until chapter 3's frames exist */}
          <section className="next-chapter" aria-labelledby="ch3-title">
            <p className="eyebrow-pill">Chapter 03 · The slow boil</p>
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
