import { Suspense } from 'react'
import { Footer } from '@/components/footer'
import { LiveDataProvider } from '@/components/live-data'
import { Header } from '@/components/header/header'
import { SocialsSection } from '@/components/socials-section/socials-section'
import { TimerSection } from '@/components/timer-section'
import { TweetSection } from '@/components/tweet-section'
import { YoutubeSection } from '@/components/youtube-section'
import { MembersSection } from '@/components/member-section/members-section'
import { StreamSection } from '@/components/stream-section'

export default function Home() {
  return (
    <>
      <LiveDataProvider>
        <Header />

        <main id='main'>
          <StreamSection />
          <TimerSection />
          <MembersSection />
          <YoutubeSection />
          <Suspense>
            <TweetSection />
          </Suspense>
          <SocialsSection />
        </main>
      </LiveDataProvider>

      <Footer />
    </>
  )
}
