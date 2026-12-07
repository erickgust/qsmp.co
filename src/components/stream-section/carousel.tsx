import { useEffect, useRef, useState } from 'react'
import type { UseEmblaCarouselType } from 'embla-carousel-react'
import Image from 'next/image'
import LazyLoad from 'react-lazy-load'
import clsx from 'clsx'

import { StreamDescription } from './stream-description'
import { YoutubeEmbed } from '../ui/youtube-embed'
import TwitchPlayer from '@/lib/TwitchPlayer'
import type { StreamResponse } from '@/utils/schemas/stream-schema'

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
const revealPlayerAfter = 1000

const loginAt = (slides: StreamResponse, index: number) =>
  slides.type === 'live' ? slides.data[index]?.userName : undefined

type CarouselProps = {
  emblaRef: UseEmblaCarouselType[0]
  emblaApi: UseEmblaCarouselType[1]
  slides: StreamResponse
  selectedIndex: number
}

export function Carousel({
  emblaRef,
  emblaApi,
  slides,
  selectedIndex,
}: CarouselProps) {
  const firstLoad = useRef(true)
  const slidesRef = useRef(slides)
  const currentLoginRef = useRef<string>(undefined)
  const [selectedLogin, setSelectedLogin] = useState<string>()
  const [shownLogin, setShownLogin] = useState<string>()
  const [pendingLogin, setPendingLogin] = useState<string>()
  const [playerBox, setPlayerBox] = useState<React.CSSProperties>()
  const [moving, setMoving] = useState(false)

  useEffect(() => {
    slidesRef.current = slides
  })

  const liveStreams = slides.type === 'live' ? slides.data : []
  const findLive = (login?: string) =>
    liveStreams.find((member) => member.userName === login)
  const selected = findLive(selectedLogin) ?? liveStreams[selectedIndex]
  const shown = findLive(shownLogin) ?? selected
  const covered = moving || pendingLogin !== undefined || selected !== shown

  useEffect(() => {
    if (!pendingLogin) return
    const timeout = setTimeout(
      () => setPendingLogin(undefined),
      revealPlayerAfter,
    )
    return () => clearTimeout(timeout)
  }, [pendingLogin])

  useEffect(() => {
    if (!emblaApi) return
    const selectedSlideLogin = () =>
      loginAt(slidesRef.current, emblaApi.selectedScrollSnap())
    const keepCurrent = () => {
      currentLoginRef.current ??= selectedSlideLogin()
      setSelectedLogin(currentLoginRef.current)
    }
    const onSelect = () => {
      const login = selectedSlideLogin()
      if (login !== currentLoginRef.current) setPendingLogin(login)
      currentLoginRef.current = login
      setSelectedLogin(login)
    }
    const showSelected = () => {
      setMoving(false)
      setShownLogin(selectedSlideLogin())
    }
    const onScroll = () => {
      const engine = emblaApi.internalEngine()
      const nearTarget =
        Math.abs(engine.target.get() - engine.location.get()) < 1
      if (nearTarget && !engine.dragHandler.pointerDown()) showSelected()
      else setMoving(true)
    }
    const placePlayer = () => {
      const media =
        emblaApi.slideNodes()[emblaApi.selectedScrollSnap()]?.firstElementChild
      if (!media) return
      const outer = emblaApi.rootNode().getBoundingClientRect()
      const box = media.getBoundingClientRect()
      setPlayerBox({
        left: box.left - outer.left,
        top: box.top - outer.top,
        width: box.width,
        height: box.height,
      })
    }

    keepCurrent()
    placePlayer()
    emblaApi
      .on('select', onSelect)
      .on('scroll', onScroll)
      .on('settle', showSelected)
      .on('reInit', placePlayer)
      .on('reInit', keepCurrent)
    return () => {
      emblaApi
        .off('select', onSelect)
        .off('scroll', onScroll)
        .off('settle', showSelected)
        .off('reInit', placePlayer)
        .off('reInit', keepCurrent)
    }
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    const desktop = window.matchMedia('(min-width: 768px)')
    const reduce = window.matchMedia(reducedMotionQuery)

    const tween = () => {
      const engine = emblaApi.internalEngine()
      const progress = emblaApi.scrollProgress()
      const snaps = emblaApi.scrollSnapList()
      const slides = emblaApi.slideNodes()

      snaps.forEach((snap, snapIndex) => {
        engine.slideRegistry[snapIndex].forEach((slideIndex) => {
          let diff = snap - progress
          // looped slides are drawn one lap away from their snap
          if (engine.options.loop)
            engine.slideLooper.loopPoints.forEach((point) => {
              const target = point.target()
              if (point.index === slideIndex && target !== 0) {
                diff =
                  target < 0 ? snap - (1 + progress) : snap + (1 - progress)
              }
            })

          const media = slides[slideIndex]
            .firstElementChild as HTMLElement | null
          if (!media) return
          if (!desktop.matches) {
            media.style.transform = ''
            return
          }

          let t = Math.min(Math.abs(diff) * snaps.length, 1)
          if (reduce.matches) t = Math.round(t)
          const x = (diff > 0 ? -40 : 368) * t
          media.style.transform = `translateX(${x}px) scale(${1 - 0.134 * t})`
        })
      })
    }

    tween()
    emblaApi.on('scroll', tween).on('reInit', tween)
    desktop.addEventListener('change', tween)
    return () => {
      emblaApi.off('scroll', tween).off('reInit', tween)
      desktop.removeEventListener('change', tween)
    }
  }, [emblaApi])

  return (
    <div className='relative my-10'>
      <div className='relative isolate overflow-hidden' ref={emblaRef}>
        <div className='flex touch-pan-y'>
          {slides.type === 'live' &&
            slides.data.map((member, i) => (
              <Slide
                key={member.userName}
                isSelected={i === selectedIndex}
                media={
                  <LazyLoad
                    height='420px'
                    className='relative z-10 max-w-3xl aspect-video !w-full max-md:!h-auto'
                  >
                    <Image
                      src={`https://static-cdn.jtvnw.net/previews-ttv/live_user_${member.userName}-640x360.jpg`}
                      alt={member.name}
                      fill
                      unoptimized
                      className='object-cover'
                    />
                  </LazyLoad>
                }
                description={
                  <StreamDescription
                    description={member.description}
                    language={member.language}
                    url={`https://twitch.tv/${member.userName}`}
                    channel={{ image: member.avatar, name: member.name }}
                    viewerCount={member.viewerCount}
                    isLive
                  />
                }
              />
            ))}

          {slides.type === 'youtube' &&
            slides.data.map((video, i) => (
              <Slide
                key={i}
                isSelected={i === selectedIndex}
                media={
                  <div className='relative z-10 max-w-3xl !w-full h-auto md:min-h-full md:max-h-0'>
                    <YoutubeEmbed id={video.id} title={video.title} />
                  </div>
                }
                description={
                  <StreamDescription
                    description={video.description}
                    url={`https://www.youtube.com/watch?v=${video.id}`}
                    channel={{
                      image: video.channel.avatar,
                      name: video.channel.name,
                    }}
                  />
                }
              />
            ))}
        </div>

        {covered && playerBox && (
          <div className='absolute -z-[5] bg-white' style={playerBox} />
        )}

        {selected?.platform === 'twitch' && playerBox && (
          <div
            className={clsx('absolute', covered ? '-z-10' : 'z-20')}
            style={playerBox}
          >
            <LazyLoad className='w-full h-full'>
              <TwitchPlayer
                channel={selected.userName}
                height='100%'
                width='100%'
                className='w-full h-full'
                onReady={(player) => {
                  const markReady = () => {
                    const channel = player.getChannel().toLowerCase()
                    setPendingLogin((pending) =>
                      pending === channel ? undefined : pending,
                    )
                  }
                  player.addEventListener('playing', markReady)
                  player.addEventListener('playbackBlocked', markReady)
                  const playCarousel = emblaApi?.plugins().autoplay?.play

                  if (
                    firstLoad.current &&
                    playCarousel &&
                    !window.matchMedia(reducedMotionQuery).matches
                  ) {
                    playCarousel()
                  }

                  firstLoad.current = false
                }}
              />
            </LazyLoad>
          </div>
        )}
      </div>
    </div>
  )
}

type SlideProps = {
  isSelected: boolean
  // must render a single element: the tween above moves the slide's first child
  media: React.ReactNode
  description: React.ReactNode
}

function Slide({ isSelected, media, description }: SlideProps) {
  return (
    <div
      data-selected={isSelected}
      className='group flex-[0_0_100%] md:flex-[0_0_67.5rem] px-8 md:px-0 flex flex-col md:flex-row gap-6 md:mx-12 md:justify-center'
    >
      {media}

      <div
        className='relative inline-block opacity-0 group-data-[selected=true]:opacity-100 transition-opacity duration-300 [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]'
        inert={!isSelected}
      >
        {description}
      </div>
    </div>
  )
}
