import type { Platform } from './member-schema'

type Stream = {
  id: number
  name: string
  avatar: string
  userName: string
  viewerCount: number
  language: string
  description: string
  platform?: Platform
}

export type Video = {
  id: string
  title: string
  description: string
  channel: { name: string; avatar: string }
}

export type StreamResponse =
  { type: 'youtube'; data: Video[] } | { type: 'live'; data: Stream[] }
