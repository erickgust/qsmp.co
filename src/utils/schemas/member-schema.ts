export type Platform = 'twitch' | 'chzzk' | 'afreeca'
export type Language = 'EN' | 'ES' | 'PT-BR' | 'FR' | 'DE' | 'KO'

export type Member = {
  id: number
  name: string
  characterImage: string
  flag: string
  languages: [Language, ...Language[]]
  channel: { platform: Platform; url: string }
  twitter?: string
  youtube: string
}
