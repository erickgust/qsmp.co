'use client'

import { createContext, useContext, useEffect, useState } from 'react'

import type { StreamResponse } from '@/utils/schemas/stream-schema'

export type LiveStreamSlide = Extract<
  StreamResponse,
  { type: 'live' }
>['data'][number]

export type LiveData = {
  streams: LiveStreamSlide[]
  liveMemberIds: number[]
}

const POLL_INTERVAL = 60_000
const emptyLiveData: LiveData = { streams: [], liveMemberIds: [] }

const LiveDataContext = createContext<LiveData>(emptyLiveData)

export function LiveDataProvider({ children }: { children: React.ReactNode }) {
  const [liveData, setLiveData] = useState(emptyLiveData)

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined

    const load = async () => {
      try {
        const res = await fetch('/api/live/')
        if (res.ok) setLiveData(await res.json())
      } catch {}
    }
    const start = () => {
      timer = setInterval(load, POLL_INTERVAL)
    }
    const onVisibilityChange = () => {
      clearInterval(timer)
      if (document.hidden) return
      load()
      start()
    }

    load()
    if (!document.hidden) start()
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return <LiveDataContext value={liveData}>{children}</LiveDataContext>
}

export function useLiveData() {
  return useContext(LiveDataContext)
}
