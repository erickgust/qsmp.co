import { members } from '@/components/member-section/members'
import type { LiveData } from '@/components/live-data'
import { getLiveStreams, twitchLogin } from '@/lib/twitch'

export async function GET() {
  const live = await getLiveStreams()

  const liveMembers = live.flatMap((stream) => {
    const member = members.find(
      (member) =>
        member.channel.platform === 'twitch' &&
        twitchLogin(member.channel.url) === stream.login,
    )
    return member ? [{ member, stream }] : []
  })

  const liveData: LiveData = {
    streams: liveMembers.map(({ member, stream }, i) => ({
      id: i,
      name: member.name,
      avatar: stream.avatar ?? member.characterImage,
      userName: stream.login,
      viewerCount: stream.viewerCount,
      language: stream.language,
      description: stream.title,
      platform: 'twitch',
    })),
    liveMemberIds: liveMembers.map(({ member }) => member.id),
  }

  return Response.json(liveData, {
    headers: { 'Cache-Control': 'public, s-maxage=30' },
  })
}
