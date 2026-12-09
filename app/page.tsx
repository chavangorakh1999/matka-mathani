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

          {/* Placeholder until chapter 2's frames exist */}
          <section className="next-chapter" aria-labelledby="ch2-title">
            <p className="eyebrow-pill">Chapter 02 · The milking</p>
            <h2 className="heading" id="ch2-title">
              Pehle bachhde ka hissa.
            </h2>
            <p className="body-lg">The calf drinks first. Only then does the brass bucket come out.</p>
          </section>
        </main>
      </SmoothScroll>
    </LoadProgressProvider>
  );
}
