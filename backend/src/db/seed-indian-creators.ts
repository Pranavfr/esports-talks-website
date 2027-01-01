import fs from 'node:fs'
import path from 'node:path'
import { isNull, eq } from 'drizzle-orm'
import { getDb } from './client'
import { games, orgCreators, orgs, type SocialProfiles } from './schema/esports'

const envPath = path.resolve(process.cwd(), '../.env')
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath)
} else if (fs.existsSync(path.resolve(process.cwd(), '.env'))) {
  process.loadEnvFile(path.resolve(process.cwd(), '.env'))
}

type CreatorCategory =
  | 'Content Creator'
  | 'Streamer'
  | 'YouTuber'
  | 'Coach / Analyst'
  | 'Caster'

interface DirectoryCreatorEntry {
  name: string
  aliases?: string[]
  realName?: string
  orgMatch?: 's8ul' | 'godlike' | 'tag' | 'rntx' | 'ge'
  agencyNote?: string
  affiliationNote?: string
  gameSlug?: 'bgmi' | 'free-fire' | 'codm' | 'valorant'
  category?: CreatorCategory
  profileType: string
  channels?: string[]
  socials?: SocialProfiles
  sourceUrl?: string
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function buildCreatorBio(entry: DirectoryCreatorEntry): string {
  const parts: string[] = [entry.profileType]
  if (entry.channels && entry.channels.length > 0) {
    parts.push(`Channels: ${entry.channels.join(' | ')}`)
  }
  if (entry.agencyNote) {
    parts.push(`Agency: ${entry.agencyNote}`)
  }
  if (entry.affiliationNote) {
    parts.push(`Affiliation: ${entry.affiliationNote}`)
  }
  if (entry.aliases && entry.aliases.length > 0) {
    parts.push(`Also known as: ${entry.aliases.join(', ')}`)
  }
  return parts.join('\n')
}

const DIRECTORY_CREATORS: DirectoryCreatorEntry[] = [
  // Page 1 (#1-#19)
  {
    name: 'Techno Gamerz',
    realName: 'Ujjwal Chaurasia',
    profileType: 'Gaming creator (GTA V, Minecraft & story games)',
    channels: ['YouTube: Techno Gamerz (@TechnoGamerzOfficial)', '2nd Channel: Ujjwal (@UjjwalGamer)'],
    socials: { youtube: 'https://www.youtube.com/@TechnoGamerzOfficial' },
  },
  {
    name: 'Total Gaming',
    aliases: ['Ajjubhai', 'Ajay'],
    realName: 'Ajay (Ajjubhai)',
    profileType: 'Gaming creator (Free Fire & variety)',
    channels: ['YouTube: Total Gaming (@TotalGaming093)', '2nd Channel: Total Gaming Live'],
    socials: { youtube: 'https://www.youtube.com/@TotalGaming093' },
  },
  {
    name: 'AS Gaming',
    aliases: ['Sahil Rana'],
    realName: 'Sahil Rana',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: AS Gaming (@ASGamingsahil)'],
    socials: { youtube: 'https://www.youtube.com/@ASGamingsahil' },
  },
  {
    name: 'Tonde Gamer',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: Tonde Gamer (@TondeGamer)'],
    socials: { youtube: 'https://www.youtube.com/@TondeGamer' },
  },
  {
    name: 'Gyan Gaming',
    gameSlug: 'free-fire',
    profileType: 'Free Fire / variety creator',
    channels: ['YouTube: Gyan Gaming (@GyanGaming)'],
    socials: { youtube: 'https://www.youtube.com/@GyanGaming' },
  },
  {
    name: 'Mythpat',
    aliases: ['Mithilesh Patankar'],
    realName: 'Mithilesh Patankar',
    profileType: 'Gaming entertainer',
    channels: ['YouTube: Mythpat (@Mythpat)', '2nd Channel: MythPlays'],
    socials: { youtube: 'https://www.youtube.com/@Mythpat' },
  },
  {
    name: 'Desi Gamers',
    aliases: ['Amit Bhai'],
    realName: 'Amit Sharma',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: Desi Gamers (@DesiGamers_)', 'Live / 2nd: Amit Bhai (@Amit_Bhai)'],
    socials: { youtube: 'https://www.youtube.com/@DesiGamers_' },
  },
  {
    name: 'Lokesh Gamer',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: Lokesh Gamer (@LOKESHGAMER)'],
    socials: { youtube: 'https://www.youtube.com/@LOKESHGAMER' },
  },
  {
    name: 'Live Insaan',
    realName: 'Nischay Malhan',
    profileType: 'Gaming entertainer (GTA, Minecraft & Variety)',
    channels: ['YouTube: Live Insaan (@liveinsaan)', 'Main Channel: Triggered Insaan (@TriggeredInsaan)'],
    socials: { youtube: 'https://www.youtube.com/@liveinsaan' },
  },
  {
    name: 'Hakson Pro Gaming',
    aliases: ['Hakson Bhai', 'Hakson Official'],
    profileType: 'Gaming creator',
    channels: ['YouTube: Hakson Pro Gaming (@HaksonProGaming)', 'Alt Channels: Hakson Bhai, Hakson Official'],
    socials: { youtube: 'https://www.youtube.com/@HaksonProGaming' },
  },
  {
    name: 'SATVIK',
    profileType: 'Gaming entertainer',
    channels: ['YouTube: SATVIK (@satvik)'],
    socials: { youtube: 'https://www.youtube.com/@satvik' },
  },
  {
    name: 'Assassins ARMY',
    profileType: 'Gaming creator',
    channels: ['YouTube: Assassins ARMY (@AssassinsARMY)'],
    socials: { youtube: 'https://www.youtube.com/@AssassinsARMY' },
  },
  {
    name: 'AMIT FF',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: AMIT FF'],
  },
  {
    name: 'Rai Star',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: Rai Star (@RaiStar)'],
    socials: { youtube: 'https://www.youtube.com/@RaiStar' },
  },
  {
    name: 'CarryisLive',
    aliases: ['Ajey Nagar', 'CarryMinati'],
    realName: 'Ajey Nagar',
    category: 'Streamer',
    profileType: 'Gaming streamer',
    channels: ['YouTube Live: CarryisLive (@CarryisLive)', 'Main Channel: CarryMinati', 'Music/Skits: CarryMinati Productions Official'],
    socials: { youtube: 'https://www.youtube.com/@CarryisLive' },
  },
  {
    name: 'Two Side Gamers',
    aliases: ['Two Side Gamer', 'TSG'],
    realName: 'Ritik Jain & Jash Dhoka',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator duo',
    channels: ['YouTube: Two Side Gamers (@TwoSideGamersYT)', '2nd Channel: TSG Army'],
    socials: { youtube: 'https://www.youtube.com/@TwoSideGamersYT' },
  },
  {
    name: 'Ujjwal',
    aliases: ['Ujjwal Chaurasia'],
    realName: 'Ujjwal Chaurasia',
    profileType: 'Gaming creator (Vlog & variety channel of Techno Gamerz)',
    channels: ['YouTube: Ujjwal (@UjjwalGamer)', 'Main Channel: Techno Gamerz (@TechnoGamerzOfficial)'],
    socials: { youtube: 'https://www.youtube.com/@UjjwalGamer' },
  },
  {
    name: 'Badge 99',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: Badge 99 (@Badge99ff)'],
    socials: { youtube: 'https://www.youtube.com/@Badge99ff' },
  },
  {
    name: 'UnGraduate Gamer',
    realName: 'Ayush Dubey',
    orgMatch: 'rntx',
    gameSlug: 'free-fire',
    profileType: 'Gaming / Free Fire creator',
    channels: ['YouTube: UnGraduate Gamer (@UnGraduateGamer)', 'Kick: ungraduategamer'],
    socials: {
      youtube: 'https://www.youtube.com/@UnGraduateGamer',
      kick: 'https://kick.com/ungraduategamer',
      instagram: 'https://www.instagram.com/ungraduate_ayush',
      x: 'https://x.com/UngraduateG',
    },
  },

  // Page 2 (#20-#47)
  {
    name: 'Sooneeta',
    gameSlug: 'free-fire',
    profileType: 'Gaming / Free Fire creator',
    channels: ['YouTube: Sooneeta (@Sooneeta)'],
    socials: { youtube: 'https://www.youtube.com/@Sooneeta' },
  },
  {
    name: 'Black Flag Army',
    profileType: 'Gaming creator',
    channels: ['YouTube: Black Flag Army (@blackflagarmy9340)'],
    socials: { youtube: 'https://www.youtube.com/@blackflagarmy9340' },
  },
  {
    name: 'Dynamo Gaming',
    aliases: ['Aaditya Sawant', 'Dynamo'],
    realName: 'Aaditya Sawant',
    orgMatch: 'godlike',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / co-owner (GodLike Esports)',
    channels: ['YouTube: Dynamo Gaming (@DynamoGaming)', '2nd Channel: DYNO VLOGS'],
    socials: { youtube: 'https://www.youtube.com/@DynamoGaming' },
    sourceUrl: 'https://godlike.in',
  },
  {
    name: 'ProBoiz 95',
    profileType: 'Minecraft creator',
    channels: ['YouTube: ProBoiz 95 (@ProBoiz95)'],
    socials: { youtube: 'https://www.youtube.com/@ProBoiz95' },
  },
  {
    name: 'RIOT FF',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: RIOT FF (@RIOTFFOFFICIAL)'],
    socials: { youtube: 'https://www.youtube.com/@RIOTFFOFFICIAL' },
  },
  { name: 'Flight Gamer', profileType: 'Gaming creator', channels: ['YouTube: Flight Gamer'] },
  {
    name: 'Chapati Hindustani Gamer',
    profileType: 'Gaming creator',
    channels: ['YouTube: Chapati Hindustani Gamer (@ChapatiHindustaniGamer)'],
    socials: { youtube: 'https://www.youtube.com/@ChapatiHindustaniGamer' },
  },
  {
    name: 'PN ROSE',
    profileType: 'Gaming creator',
    channels: ['YouTube: PN ROSE (@PNROSE)'],
    socials: { youtube: 'https://www.youtube.com/@PNROSE' },
  },
  {
    name: 'Anshu Bisht / GamerFleet',
    aliases: ['Anshu Bisht', 'GamerFleet'],
    realName: 'Anshu Bisht',
    profileType: 'Gaming creator (Minecraft & Variety)',
    channels: ['YouTube Main: Anshu Bisht (@AnshuBisht)', 'Gaming Channel: GamerFleet (@GamerFleet)', 'Alt: NotGamerFleet'],
    socials: { youtube: 'https://www.youtube.com/@AnshuBisht' },
  },
  { name: 'Scalpo', profileType: 'Gaming creator', channels: ['YouTube: Scalpo'] },
  {
    name: 'Jonathan Gaming',
    aliases: ['JONATHAN', 'Jonathan Jude Amaral'],
    realName: 'Jonathan Jude Amaral',
    orgMatch: 'tag',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / founder (Team Apex Gaming)',
    channels: [
      'YouTube: Jonathan Gaming (UCNoiWmvkDUL0q-6ECxNFH0Q)',
      'Instagram: @ig_jonathangaming',
    ],
    socials: {
      youtube: 'https://www.youtube.com/channel/UCNoiWmvkDUL0q-6ECxNFH0Q',
      instagram: 'https://www.instagram.com/ig_jonathangaming/',
    },
  },
  {
    name: 'Helping Gamer',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: Helping Gamer (@helpinggamer)'],
    socials: { youtube: 'https://www.youtube.com/@helpinggamer' },
  },
  { name: 'Rofani', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Rofani'] },
  {
    name: 'Piyush Joshi Gaming',
    realName: 'Piyush Joshi',
    profileType: 'Gaming creator',
    channels: ['YouTube: Piyush Joshi Gaming (@piyushjocgaming)'],
    socials: { youtube: 'https://www.youtube.com/@piyushjocgaming' },
  },
  {
    name: 'Hindustan Gamer Loggy',
    profileType: 'Gaming creator',
    channels: ['YouTube: Hindustan Gamer Loggy (@Loggy_0)'],
    socials: { youtube: 'https://www.youtube.com/@Loggy_0' },
  },
  {
    name: 'BeastBoyShub',
    realName: 'Shubham Saini',
    profileType: 'Gaming creator (Variety & PC/Console)',
    channels: ['YouTube: BeastBoyShub (@BeastBoyShub)'],
    socials: { youtube: 'https://www.youtube.com/@BeastBoyShub' },
  },
  { name: 'Void Gamer', profileType: 'Gaming creator', channels: ['YouTube: Void Gamer'] },
  { name: 'Yippi Gaming', profileType: 'Gaming creator', channels: ['YouTube: Yippi Gaming'] },
  {
    name: 'Mortal',
    aliases: ['MortaL', 'Mortal Gaming', 'Naman Mathur'],
    realName: 'Naman Mathur',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / co-founder (S8UL)',
    channels: ['YouTube: MortaL (@MortaLyt)', 'Kick: mortal', 'Twitch: mortal__soul'],
    socials: {
      youtube: 'https://www.youtube.com/@MortaLyt',
      kick: 'https://kick.com/mortal',
      twitch: 'https://www.twitch.tv/mortal__soul',
      instagram: 'https://www.instagram.com/ig_mortal/',
      x: 'https://x.com/MortalxS8ul',
    },
  },
  {
    name: 'YesSmartyPie',
    profileType: 'Minecraft creator',
    channels: ['YouTube: YesSmartyPie (@YesSmartyPie)'],
    socials: { youtube: 'https://www.youtube.com/@YesSmartyPie' },
  },
  { name: 'Abhishek YT', profileType: 'Gaming creator', channels: ['YouTube: Abhishek YT'] },
  { name: 'PK Gamers', profileType: 'Gaming creator', channels: ['YouTube: PK Gamers'] },
  { name: 'Ajay Verse', profileType: 'Gaming creator', channels: ['YouTube: Ajay Verse'] },
  { name: 'Ayush More', profileType: 'Gaming creator', channels: ['YouTube: Ayush More'] },
  { name: 'TLS Warrior', profileType: 'Gaming creator', channels: ['YouTube: TLS Warrior'] },
  { name: 'The Savage Square', profileType: 'Gaming creator', channels: ['YouTube: The Savage Square'] },
  {
    name: 'The RawKnee Games',
    realName: 'Rony Dasgupta',
    profileType: 'Gaming creator',
    channels: ['YouTube: The RawKnee Games (@TheRawKneeGames)'],
    socials: { youtube: 'https://www.youtube.com/@TheRawKneeGames' },
  },
  { name: 'Kill2Head', profileType: 'Gaming creator', channels: ['YouTube: Kill2Head'] },

  // Page 3 (#48-#75)
  {
    name: 'FireEyes Gaming',
    realName: 'Keshav Kumar',
    gameSlug: 'free-fire',
    profileType: 'Gaming / Free Fire creator',
    channels: ['YouTube: FireEyes Gaming'],
  },
  { name: 'Frostbite Gaming', profileType: 'Gaming creator', channels: ['YouTube: Frostbite Gaming'] },
  {
    name: 'ScoutOP',
    aliases: ['Scout', 'sc0utOP'],
    realName: 'Tanmay Singh',
    orgMatch: 'rntx',
    affiliationNote: 'Revenant XSpark (also featured on S8UL creator directory)',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / co-founder',
    channels: ['YouTube: sc0ut (@officialscoutop)', 'Kick: scoutop'],
    socials: {
      youtube: 'https://www.youtube.com/@officialscoutop',
      kick: 'https://kick.com/scoutop',
      instagram: 'https://www.instagram.com/scoutop',
      x: 'https://x.com/scouttanmay',
    },
  },
  { name: 'Carry Depie', profileType: 'Minecraft creator', channels: ['YouTube: Carry Depie'] },
  { name: 'Star Gamers', profileType: 'Gaming creator', channels: ['YouTube: Star Gamers'] },
  { name: 'NotGamerFleet', realName: 'Anshu Bisht', profileType: 'Gaming creator (Secondary channel of GamerFleet)', channels: ['YouTube: NotGamerFleet'] },
  {
    name: 'Casetoo',
    gameSlug: 'bgmi',
    profileType: 'BGMI creator',
    channels: ['YouTube: Casetoo (@casetooop)'],
    socials: { youtube: 'https://www.youtube.com/@casetooop' },
  },
  { name: 'Deepak RDS', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Deepak RDS'] },
  { name: 'SenpaiSpider', profileType: 'Minecraft creator', channels: ['YouTube: SenpaiSpider', '2nd Channel: SenpaiExtras'] },
  {
    name: 'LoLzZz Gaming',
    aliases: ['LoLzZz'],
    realName: 'Yash Thakker',
    orgMatch: 'tag',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator (Team Apex Gaming)',
    channels: ['YouTube: LoLzZz Gaming (@LoLzZzGaming)', 'Instagram: @lolzzzgaming'],
    socials: {
      youtube: 'https://www.youtube.com/@LoLzZzGaming',
      instagram: 'https://www.instagram.com/lolzzzgaming',
    },
  },
  { name: 'Tyro Gaming', profileType: 'Gaming creator', channels: ['YouTube: Tyro Gaming'] },
  { name: 'Eric is LIVE', gameSlug: 'bgmi', category: 'Streamer', profileType: 'BGMI streamer', channels: ['YouTube: Eric is LIVE'] },
  {
    name: 'Snax',
    aliases: ['Snax Gaming'],
    realName: 'Raj Varma',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: Snax Gaming (@SnaxGaming)', 'Kick: snaxgaming'],
    socials: {
      youtube: 'https://www.youtube.com/@SnaxGaming',
      kick: 'https://kick.com/snaxgaming',
      instagram: 'https://www.instagram.com/snaxgaming',
      x: 'https://x.com/SnaxGamingg',
    },
  },
  { name: 'Mc Flame', profileType: 'Gaming creator', channels: ['YouTube: Mc Flame'] },
  { name: 'KingAnBru', profileType: 'Gaming creator', channels: ['YouTube: KingAnBru'] },
  { name: 'Aryan 2 Toonz', profileType: 'GTA gaming creator', channels: ['YouTube: Aryan 2 Toonz'] },
  { name: 'MythPlays', realName: 'Mithilesh Patankar', profileType: 'Gaming creator (Secondary gaming channel of Mythpat)', channels: ['YouTube: MythPlays', 'Main Channel: Mythpat (@Mythpat)'] },
  { name: 'VeryNuclear', profileType: 'Gaming creator', channels: ['YouTube: VeryNuclear'] },
  {
    name: 'Shreeman Legend',
    realName: 'Siddhant Praveen Joshi',
    orgMatch: 'tag',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / founding member (Team Apex Gaming)',
    channels: ['YouTube: ShreeMan LegenD (@ShreeManLegenD)', 'Live: @shreemanlegendliveofficial'],
    socials: {
      youtube: 'https://www.youtube.com/@ShreeManLegenD',
      instagram: 'https://www.instagram.com/shreemanlegend',
    },
  },
  { name: 'Gaming with Raahim', aliases: ['Gw Raahim'], profileType: 'Gaming creator', channels: ['YouTube: Gaming with Raahim / Gw Raahim'] },
  { name: 'Hitesh KS Hindi Gaming', profileType: 'Gaming creator', channels: ['YouTube: Hitesh KS Hindi Gaming'] },
  {
    name: 'Vasu Gamer',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: Vasu Gamer (@vasugamer001)'],
    socials: { youtube: 'https://www.youtube.com/@vasugamer001' },
  },
  { name: 'SenpaiExtras', profileType: 'Minecraft creator (Secondary channel of SenpaiSpider)', channels: ['YouTube: SenpaiExtras'] },
  { name: 'Sumit 007', profileType: 'Gaming creator', channels: ['YouTube: Sumit 007'] },
  { name: 'Jay Hindi Gaming', profileType: 'Gaming creator', channels: ['YouTube: Jay Hindi Gaming'] },
  {
    name: 'Regaltos',
    realName: 'Parv Singh',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: Regaltos (@soulregaltos9810)', 'Kick: regaltos'],
    socials: {
      youtube: 'https://www.youtube.com/@soulregaltos9810',
      kick: 'https://kick.com/regaltos',
      instagram: 'https://www.instagram.com/soul_regaltos',
      x: 'https://x.com/regaltos__',
    },
  },
  { name: '4Flag Gamer', profileType: 'Gaming creator', channels: ['YouTube: 4Flag Gamer'] },
  { name: 'Dash Empire', profileType: 'Minecraft creator', channels: ['YouTube: Dash Empire'] },

  // Page 4 (#76-#103)
  { name: 'Shivang Mini', profileType: 'Gaming creator', channels: ['YouTube: Shivang Mini'] },
  { name: 'Hakson Bhai', profileType: 'Gaming creator', channels: ['YouTube: Hakson Bhai'] },
  { name: 'AdiSpot', profileType: 'Minecraft creator', channels: ['YouTube: AdiSpot', 'Alt: AdiSpotXD'] },
  { name: 'Desi Chhora YT', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Desi Chhora YT'] },
  { name: 'Ultimate Sagar', profileType: 'Gaming creator', channels: ['YouTube: Ultimate Sagar'] },
  { name: 'Jaswant Gamer', profileType: 'Gaming creator', channels: ['YouTube: Jaswant Gamer'] },
  { name: 'Wasim Gamer', profileType: 'Gaming creator', channels: ['YouTube: Wasim Gamer'] },
  {
    name: 'BandookBaaz',
    gameSlug: 'bgmi',
    profileType: 'BGMI creator',
    channels: ['YouTube: BandookBaaz (@BandookBaaz)'],
    socials: { youtube: 'https://www.youtube.com/@BandookBaaz' },
  },
  {
    name: 'Classy',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: Classy (@ClassyLive)'],
    socials: { youtube: 'https://www.youtube.com/@ClassyLive' },
  },
  {
    name: 'Bebu',
    profileType: 'Gaming creator',
    channels: ['YouTube: Bebu (@Bebu)'],
    socials: { youtube: 'https://www.youtube.com/@Bebu' },
  },
  {
    name: 'Skylord',
    realName: 'Abhiyuday Mishra',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: Skylord / SKYLIVE (@SKYLIVE69)'],
    socials: { youtube: 'https://www.youtube.com/@SKYLIVE69' },
  },
  { name: 'Amaan-T', profileType: 'Gaming creator', channels: ['YouTube: Amaan-T'] },
  { name: 'MrAlpha', profileType: 'Minecraft creator', channels: ['YouTube: MrAlpha'] },
  {
    name: 'OneShot India',
    gameSlug: 'free-fire',
    profileType: 'Free Fire creator',
    channels: ['YouTube: OneShot India (@ONESHOT_INDIA)'],
    socials: { youtube: 'https://www.youtube.com/@ONESHOT_INDIA' },
  },
  { name: 'SenpaiUnlimited', profileType: 'Roblox creator', channels: ['YouTube: SenpaiUnlimited'] },
  { name: 'OneGame', category: 'Caster', profileType: 'Esports broadcaster', channels: ['YouTube / Broadcast: OneGame'] },
  { name: 'Nalla Angel', profileType: 'Gaming creator', channels: ['YouTube: Nalla Angel'] },
  { name: 'Legend X', profileType: 'Gaming creator', channels: ['YouTube: Legend X'] },
  {
    name: 'Kronten Gaming',
    aliases: ['Kronten', 'Chetan Chandgude'],
    realName: 'Chetan Chandgude',
    orgMatch: 'godlike',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / founder (GodLike Esports)',
    channels: ['YouTube: Kronten Gaming (@KrontenGaming)'],
    socials: { youtube: 'https://www.youtube.com/@KrontenGaming' },
    sourceUrl: 'https://godlike.in',
  },
  { name: 'MrGamerJay', profileType: 'Gaming creator', channels: ['YouTube: MrGamerJay'] },
  { name: 'A_s Highlights', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: A_s Highlights'] },
  { name: 'Ron Gaming Live', category: 'Streamer', profileType: 'Gaming streamer', channels: ['YouTube: Ron Gaming Live'] },
  { name: 'G5 Gamers', profileType: 'Gaming creator', channels: ['YouTube: G5 Gamers'] },
  { name: 'Karry Kraft', profileType: 'Minecraft creator', channels: ['YouTube: Karry Kraft'] },
  { name: 'MineFlux', profileType: 'Minecraft creator', channels: ['YouTube: MineFlux'] },
  { name: 'Rawse Gaming', profileType: 'Gaming creator', channels: ['YouTube: Rawse Gaming'] },
  { name: 'Khatarnak Ishan', profileType: 'Gaming creator', channels: ['YouTube: Khatarnak Ishan'] },
  { name: 'Dream Boy', profileType: 'Minecraft creator', channels: ['YouTube: Dream Boy'] },

  // Page 5 (#104-#131)
  { name: 'Ethobot Hindi', profileType: 'Minecraft creator', channels: ['YouTube: Ethobot Hindi'] },
  { name: 'Rahul Gaming', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Rahul Gaming'] },
  { name: 'Fauji CJ Gaming', gameSlug: 'bgmi', profileType: 'BGMI creator', channels: ['YouTube: Fauji CJ Gaming'] },
  { name: 'Hakson Official', profileType: 'Gaming creator', channels: ['YouTube: Hakson Official'] },
  { name: 'Mr. Rishi', profileType: 'Gaming creator', channels: ['YouTube: Mr. Rishi'] },
  { name: 'MRXHindiGaming', gameSlug: 'bgmi', profileType: 'BGMI creator', channels: ['YouTube: MRXHindiGaming'] },
  {
    name: 'Pahadi Gaming',
    aliases: ['Pahadi Gamer', 'Lokesh Karakoti'],
    realName: 'Lokesh Karakoti',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    gameSlug: 'free-fire',
    category: 'Streamer',
    profileType: 'Gaming creator / Free Fire streamer',
    channels: ['YouTube: Pahadi Gamer (@pahadigamer_official)', 'Kick: pahadigamer'],
    socials: {
      youtube: 'https://www.youtube.com/@pahadigamer_official',
      kick: 'https://kick.com/pahadigamer',
      instagram: 'https://www.instagram.com/pahadigaming',
    },
  },
  { name: 'Mr. Gamer', profileType: 'Gaming creator', channels: ['YouTube: Mr. Gamer'] },
  { name: 'MohiT Gaming World', profileType: 'GTA creator', channels: ['YouTube: MohiT Gaming World'] },
  { name: 'Kill Chor', gameSlug: 'bgmi', profileType: 'BGMI creator', channels: ['YouTube: Kill Chor'] },
  { name: 'Risible Twins', profileType: 'Minecraft creator', channels: ['YouTube: Risible Twins'] },
  { name: 'GMR Yash 04', profileType: 'Gaming creator', channels: ['YouTube: GMR Yash 04'] },
  { name: 'Deepex FF', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Deepex FF'] },
  { name: 'Rofani X Saaho', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Rofani X Saaho'] },
  { name: 'Vishwas Rai', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Vishwas Rai'] },
  { name: 'MadStaff Gaming', profileType: 'Gaming creator', channels: ['YouTube: MadStaff Gaming'] },
  { name: 'Shivkanya Gaming', profileType: 'Gaming creator', channels: ['YouTube: Shivkanya Gaming'] },
  {
    name: 'SharkShe',
    aliases: ['Sharkshe S', 'Shakshi Shetty', 'Shakshee Shetty'],
    realName: 'Shakshee Shetty',
    orgMatch: 'tag',
    profileType: 'Gaming creator (Team Apex Gaming)',
    channels: ['YouTube: SHARKSHE (@SHARKSHE)', 'Instagram: @sharkshe'],
    socials: {
      youtube: 'https://www.youtube.com/@SHARKSHE',
      instagram: 'https://www.instagram.com/sharkshe',
    },
  },
  { name: 'Julmi Gamer Free Fire', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Julmi Gamer Free Fire'] },
  { name: 'D-5 FF', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: D-5 FF'] },
  {
    name: 'Goblin',
    realName: 'Harsh Paudwal',
    agencyNote: '8Bit Creatives (talent agency)',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / BGMI pro (8Bit Creatives)',
    channels: ['YouTube: Goblin (@GoblinOfficial)', 'Instagram: @goblin_bgmi'],
    socials: {
      youtube: 'https://www.youtube.com/@GoblinOfficial',
      instagram: 'https://www.instagram.com/goblin_bgmi',
    },
  },
  { name: 'M4X FF', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: M4X FF'] },
  { name: 'Based Piyush', profileType: 'Gaming creator', channels: ['YouTube: Based Piyush'] },
  { name: 'Puja is Live', gameSlug: 'free-fire', category: 'Streamer', profileType: 'Free Fire streamer', channels: ['YouTube: Puja is Live'] },
  { name: 'Gaming with Rittika', gameSlug: 'bgmi', profileType: 'BGMI creator', channels: ['YouTube: Gaming with Rittika'] },
  { name: 'Blackat', profileType: 'Gaming / lifestyle creator', channels: ['YouTube: Blackat'] },
  { name: 'Roy Gaming', profileType: 'Gaming creator', channels: ['YouTube: Roy Gaming'] },
  { name: 'Mighty Gamer 5.6', profileType: 'Gaming creator', channels: ['YouTube: Mighty Gamer 5.6'] },

  // Page 6 (#132-#159)
  { name: 'Foxxedo Gaming', profileType: 'GTA creator', channels: ['YouTube: Foxxedo Gaming'] },
  { name: 'Chiku Pro Gaming', profileType: 'Gaming creator', channels: ['YouTube: Chiku Pro Gaming'] },
  { name: 'Kellyyy Gaming', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Kellyyy Gaming'] },
  { name: 'Sneha Pro Gaming', profileType: 'Gaming creator', channels: ['YouTube: Sneha Pro Gaming'] },
  { name: 'Arpita Playz', profileType: 'Gaming creator', channels: ['YouTube: Arpita Playz'] },
  { name: 'Shaandar Tips', profileType: 'Gaming creator', channels: ['YouTube: Shaandar Tips'] },
  { name: 'Mitsuki Live', gameSlug: 'free-fire', category: 'Streamer', profileType: 'Free Fire streamer', channels: ['YouTube: Mitsuki Live'] },
  { name: 'Lia Playz', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Lia Playz'] },
  { name: 'Meow YT Live', gameSlug: 'free-fire', category: 'Streamer', profileType: 'Free Fire streamer', channels: ['YouTube: Meow YT Live'] },
  { name: 'Gaming Shower', profileType: 'Gaming creator', channels: ['YouTube: Gaming Shower'] },
  { name: 'Gaming Review Top', profileType: 'Gaming creator', channels: ['YouTube: Gaming Review Top'] },
  { name: 'Radhika Live', gameSlug: 'free-fire', category: 'Streamer', profileType: 'Free Fire streamer', channels: ['YouTube: Radhika Live'] },
  { name: 'Anny Gaming', gameSlug: 'bgmi', profileType: 'BGMI creator', channels: ['YouTube: Anny Gaming'] },
  { name: 'Saras Gaming', profileType: 'Gaming creator', channels: ['YouTube: Saras Gaming'] },
  { name: 'Megha Tiwari', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Megha Tiwari'] },
  { name: 'Shivani Gaming', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: Shivani Gaming'] },
  { name: 'Gaming with Latifa', gameSlug: 'bgmi', profileType: 'BGMI creator', channels: ['YouTube: Gaming with Latifa'] },
  { name: 'AdiSpotXD', profileType: 'Gaming creator', channels: ['YouTube: AdiSpotXD'] },
  { name: 'Pritu is Live', gameSlug: 'free-fire', category: 'Streamer', profileType: 'Free Fire streamer', channels: ['YouTube: Pritu is Live'] },
  { name: 'Bindass Queen Gaming', profileType: 'Gaming creator', channels: ['YouTube: Bindass Queen Gaming'] },
  { name: 'Bengal Gamer', profileType: 'Gaming creator', channels: ['YouTube: Bengal Gamer'] },
  {
    name: 'Manya',
    orgMatch: 'godlike',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / esports player (GodLike Esports)',
    channels: ['YouTube: Manya (@GodLmanyaa)', 'Alt: @ManyaManiaa'],
    socials: { youtube: 'https://www.youtube.com/@GodLmanyaa' },
    sourceUrl: 'https://godlike.in',
  },
  {
    name: 'Spower',
    orgMatch: 'godlike',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / esports player (GodLike Esports)',
    channels: ['YouTube: Spower (@SPowerGaming)'],
    socials: { youtube: 'https://www.youtube.com/@SPowerGaming' },
    sourceUrl: 'https://godlike.in',
  },
  {
    name: 'Admino',
    aliases: ['Tanishk Singh'],
    realName: 'Tanishk Singh',
    orgMatch: 'godlike',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / esports player (GodLike Esports)',
    channels: ['YouTube: Admino (@AdminoGaming)'],
    socials: { youtube: 'https://www.youtube.com/@AdminoGaming' },
    sourceUrl: 'https://godlike.in',
  },
  {
    name: 'Saumay Anand',
    aliases: ['Saumay'],
    realName: 'Saumay Anand',
    orgMatch: 'godlike',
    profileType: 'Gaming creator (GodLike Esports)',
    channels: ['YouTube: Saumay (@saumaygaming)'],
    socials: { youtube: 'https://www.youtube.com/@saumaygaming' },
    sourceUrl: 'https://godlike.in',
  },
  { name: 'GodZ', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: GodZ'], sourceUrl: 'https://godlike.in' },
  {
    name: 'Antaryami',
    aliases: ['Antaryami RB'],
    realName: 'Antaryami RB',
    orgMatch: 'godlike',
    profileType: 'Gaming creator (GodLike Esports)',
    channels: ['YouTube: Antaryami (@AntaryamiGaming)'],
    socials: { youtube: 'https://www.youtube.com/@AntaryamiGaming' },
    sourceUrl: 'https://godlike.in',
  },

  // Page 7 (#160-#187)
  { name: 'Guru', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: Guru'], sourceUrl: 'https://godlike.in' },
  {
    name: 'Mizo',
    aliases: ['Mahek Syed'],
    realName: 'Mahek Syed',
    orgMatch: 'godlike',
    profileType: 'Gaming creator (GodLike Esports)',
    channels: ['YouTube: Mizo Plays (@MizoPlays)'],
    socials: { youtube: 'https://www.youtube.com/@MizoPlays' },
    sourceUrl: 'https://godlike.in',
  },
  {
    name: 'Owais',
    aliases: ['Mohammed Owais Lakhani'],
    realName: 'Mohammed Owais Lakhani',
    orgMatch: 'godlike',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator (GodLike Esports)',
    channels: ['YouTube: Owais'],
    sourceUrl: 'https://godlike.in',
  },
  {
    name: 'Vivone',
    aliases: ['Aakarsh Chaudhary'],
    realName: 'Aakarsh Chaudhary',
    orgMatch: 'godlike',
    profileType: 'Gaming creator (GodLike Esports)',
    channels: ['YouTube: Vivone'],
    sourceUrl: 'https://godlike.in',
  },
  { name: 'SMR', aliases: ['Nimma SMR'], realName: 'Nimma SMR', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: SMR'], sourceUrl: 'https://godlike.in' },
  {
    name: 'Crow',
    aliases: ['Crow BGMI'],
    orgMatch: 'godlike',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator (GodLike Esports)',
    channels: ['YouTube: Crow BGMI (@Crowbgmi)'],
    socials: { youtube: 'https://www.youtube.com/@Crowbgmi' },
    sourceUrl: 'https://godlike.in',
  },
  {
    name: 'Mukti Plays',
    aliases: ['Mukti Sujaik'],
    realName: 'Mukti Sujaik',
    orgMatch: 'godlike',
    profileType: 'Gaming creator (GodLike Esports)',
    channels: ['YouTube: Mukti Plays (@Muktiieplays)'],
    socials: { youtube: 'https://www.youtube.com/@Muktiieplays' },
    sourceUrl: 'https://godlike.in',
  },
  { name: 'Bachu', aliases: ['Riya Verma'], realName: 'Riya Verma', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: Bachu'], sourceUrl: 'https://godlike.in' },
  { name: 'Dobby', aliases: ['Deepanshi Rawat'], realName: 'Deepanshi Rawat', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: Dobby Is Live'], sourceUrl: 'https://godlike.in' },
  { name: 'Simp', aliases: ['Simp BGMI'], orgMatch: 'godlike', gameSlug: 'bgmi', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: Simp BGMI'], sourceUrl: 'https://godlike.in' },
  { name: 'Simran Gaming', aliases: ['Simran Mahi'], realName: 'Simran Mahi', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: Simran Gaming'], sourceUrl: 'https://godlike.in' },
  { name: 'Ankibot', aliases: ['Ankit Sharma'], realName: 'Ankit Sharma', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: Ankibot'], sourceUrl: 'https://godlike.in' },
  { name: 'Haivaan', aliases: ['Meghraj Jaat'], realName: 'Meghraj Jaat', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: Haivaan'], sourceUrl: 'https://godlike.in' },
  { name: 'Zap Plays', aliases: ['Zap'], orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: Zap Plays'], sourceUrl: 'https://godlike.in' },
  { name: 'Neutrino', aliases: ['Zeel Patel'], realName: 'Zeel Patel', orgMatch: 'godlike', gameSlug: 'codm', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: Neutrino'], sourceUrl: 'https://godlike.in' },
  { name: 'LearnCool', aliases: ['Jash Shah', 'Learn'], realName: 'Jash Shah', orgMatch: 'godlike', gameSlug: 'codm', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: LearnCool'], sourceUrl: 'https://godlike.in' },
  { name: 'Ridey', aliases: ['Ridey Behl'], realName: 'Ridey Behl', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['YouTube: Ridey'], sourceUrl: 'https://godlike.in' },
  {
    name: 'Nonstop Gaming',
    aliases: ['Shivam Rathi'],
    realName: 'Shivam Rathi',
    orgMatch: 'godlike',
    gameSlug: 'free-fire',
    profileType: 'Gaming / Free Fire creator (GodLike Esports)',
    channels: ['YouTube: Nonstop Gaming (@NonstopGaming_325)'],
    socials: { youtube: 'https://www.youtube.com/@NonstopGaming_325' },
    sourceUrl: 'https://godlike.in',
  },
  {
    name: 'Binks',
    realName: 'Mithul Nayak',
    orgMatch: 's8ul',
    profileType: 'Gaming creator (S8UL)',
    channels: ['YouTube: 8bit Binks69 (@8bitBinks69)', 'Kick: binks69'],
    socials: {
      youtube: 'https://www.youtube.com/@8bitBinks69',
      kick: 'https://kick.com/binks69',
      instagram: 'https://www.instagram.com/8bit_binks',
    },
  },
  {
    name: 'Beg4Mercy',
    aliases: ['Mercy'],
    realName: 'Mrinmoy Lahkar',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator / agency roster',
    channels: ['YouTube: @8bitbeg4mercy2', 'Instagram: @8bit_beg4mercy'],
    socials: {
      youtube: 'https://www.youtube.com/@8bitbeg4mercy2',
      instagram: 'https://www.instagram.com/8bit_beg4mercy',
    },
  },
  {
    name: 'Mamba',
    realName: 'Salman Ahmad',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: @8bitMAMBA', 'Kick: 8bitmamba'],
    socials: {
      youtube: 'https://www.youtube.com/@8bitMAMBA',
      kick: 'https://kick.com/8bitmamba',
      instagram: 'https://www.instagram.com/ig_mamba',
    },
  },
  {
    name: 'Goldy',
    aliases: ['Goldy Bhai', '8Bit Goldy'],
    realName: 'Lokesh Jain',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Co-founder / creator (S8UL)',
    channels: ['YouTube: 8Bit Goldy (@8bitGoldy)', 'Instagram: @8bit_goldy'],
    socials: {
      youtube: 'https://www.youtube.com/@8bitGoldy',
      instagram: 'https://www.instagram.com/8bit_goldy',
    },
  },
  {
    name: '8Bit Thug',
    aliases: ['Thug'],
    realName: 'Animesh Agarwal',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Co-founder / creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: 8Bit Thug (@8bitthug)', 'Kick: 8bit_thug'],
    socials: {
      youtube: 'https://www.youtube.com/@8bitthug',
      kick: 'https://kick.com/8bit_thug',
      instagram: 'https://www.instagram.com/8bit_thug',
      x: 'https://x.com/8bit_thug',
    },
  },
  {
    name: 'Zeref',
    realName: 'Devdeep Dhar',
    orgMatch: 's8ul',
    profileType: 'Gaming creator (S8UL)',
    channels: ['YouTube: @SouLZeref', 'Kick: soulzeref'],
    socials: {
      youtube: 'https://www.youtube.com/@SouLZeref',
      kick: 'https://kick.com/soulzeref',
      instagram: 'https://www.instagram.com/soul_zeref',
    },
  },
  {
    name: 'Kaash Plays',
    aliases: ['Kaashvi'],
    realName: 'Kaashvi Hiranandani',
    orgMatch: 'rntx',
    affiliationNote: 'Revenant XSpark (also listed on S8UL creator directory)',
    profileType: 'Gaming creator',
    channels: ['YouTube: Kaash Plays (@KaashPlays)', 'Kick: kaashplays'],
    socials: {
      youtube: 'https://www.youtube.com/@KaashPlays',
      kick: 'https://kick.com/kaashplays',
      instagram: 'https://www.instagram.com/kaaashvi',
      x: 'https://x.com/KaashviH',
    },
  },
  {
    name: 'K18',
    realName: 'Ketan Patel',
    orgMatch: 's8ul',
    profileType: 'Gaming creator (S8UL)',
    channels: ['YouTube: @ketan_k18', 'Kick: ketan_k18'],
    socials: {
      youtube: 'https://www.youtube.com/@ketan_k18',
      kick: 'https://kick.com/ketan_k18',
      instagram: 'https://www.instagram.com/ketan_k18',
    },
  },

  // Page 8 (#188-#215)
  {
    name: 'Sherlock',
    aliases: ['Sherlock (Monika Jeph)'],
    realName: 'Monika Jeph',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: @sherlockgaming', 'Kick: sherlock'],
    socials: {
      youtube: 'https://www.youtube.com/@sherlockgaming',
      kick: 'https://kick.com/sherlock',
      instagram: 'https://www.instagram.com/sherlock.live',
    },
  },
  {
    name: 'Rebel',
    realName: 'Ayan Ali',
    orgMatch: 's8ul',
    profileType: 'Gaming creator (S8UL)',
    channels: ['YouTube: @8bitrebel', 'Kick: 8bitrebel'],
    socials: {
      youtube: 'https://www.youtube.com/@8bitrebel',
      kick: 'https://kick.com/8bitrebel',
      instagram: 'https://www.instagram.com/8bit_rebel',
    },
  },
  {
    name: 'SouL Aman',
    aliases: ['Aman'],
    realName: 'Aman Jain',
    orgMatch: 's8ul',
    category: 'Streamer',
    profileType: 'Gaming creator (S8UL)',
    channels: ['YouTube: @SoulAman', 'Kick: soulaman'],
    socials: {
      youtube: 'https://www.youtube.com/@SoulAman',
      kick: 'https://kick.com/soulaman',
      instagram: 'https://www.instagram.com/ig_soul_aman',
    },
  },
  {
    name: 'Viper',
    realName: 'Yash Soni',
    orgMatch: 's8ul',
    profileType: 'Gaming creator (S8UL)',
    channels: ['YouTube: @SOULVipeR18', 'Kick: soulviper'],
    socials: {
      youtube: 'https://www.youtube.com/@SOULVipeR18',
      kick: 'https://kick.com/soulviper',
      instagram: 'https://www.instagram.com/soul_viper',
    },
  },
  {
    name: 'Mili Kya MIli',
    aliases: ['Mili', 'Mili (Saloni Kandalgaonkar)'],
    realName: 'Saloni Kandalgaonkar',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: @MilikyaMili', 'Kick: milikyamili'],
    socials: {
      youtube: 'https://www.youtube.com/@MilikyaMili',
      kick: 'https://kick.com/milikyamili',
      instagram: 'https://www.instagram.com/mili_kya_mili',
    },
  },
  {
    name: 'Krutika Plays',
    aliases: ['Krutika'],
    realName: 'Krutika Ojha',
    orgMatch: 's8ul',
    profileType: 'Gaming creator (S8UL)',
    channels: ['YouTube: @KrutikaPlays', 'Kick: krutikaplays'],
    socials: {
      youtube: 'https://www.youtube.com/@KrutikaPlays',
      kick: 'https://kick.com/krutikaplays',
      instagram: 'https://www.instagram.com/ig.krutika',
    },
  },
  {
    name: 'Payal Gaming',
    aliases: ['Payal'],
    realName: 'Payal Dhare',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: @PAYALGAMING', 'Kick: payalgaming'],
    socials: {
      youtube: 'https://www.youtube.com/@PAYALGAMING',
      kick: 'https://kick.com/payalgaming',
      instagram: 'https://www.instagram.com/payalgamingg',
    },
  },
  {
    name: 'Mafia',
    realName: 'Mukul Anchal',
    orgMatch: 's8ul',
    profileType: 'Gaming creator (S8UL)',
    channels: ['YouTube: @8bitMafia', 'Kick: 8bit_mafia'],
    socials: {
      youtube: 'https://www.youtube.com/@8bitMafia',
      kick: 'https://kick.com/8bit_mafia',
      instagram: 'https://www.instagram.com/8bitmafia',
    },
  },
  {
    name: 'Mavi',
    realName: 'Mavi Harman',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: @MAVIOP', 'Kick: mavi'],
    socials: {
      youtube: 'https://www.youtube.com/@MAVIOP',
      kick: 'https://kick.com/mavi',
      instagram: 'https://www.instagram.com/mavi.harman',
    },
  },
  {
    name: 'Akshu',
    orgMatch: 's8ul',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['Instagram: @8bit_akshu', 'YouTube: Akshu'],
    socials: { instagram: 'https://www.instagram.com/8bit_akshu' },
  },
  {
    name: 'Ultron',
    realName: 'Hritik Jain',
    orgMatch: 's8ul',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator (S8UL)',
    channels: ['YouTube: @ultrongaming', 'Instagram: @ultron_bgmi'],
    socials: {
      youtube: 'https://www.youtube.com/@ultrongaming',
      instagram: 'https://www.instagram.com/ultron_bgmi',
    },
  },
  {
    name: 'Pothead',
    aliases: ['Pothead (Nihar Saha)'],
    realName: 'Nihar Saha',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: @s8ulpothead', 'Kick: pothead'],
    socials: {
      youtube: 'https://www.youtube.com/@s8ulpothead',
      kick: 'https://kick.com/pothead',
      instagram: 'https://www.instagram.com/ig_pothead',
    },
  },
  {
    name: 'JokerKiHaveli',
    aliases: ['Joker Ki Haveli', 'Gulrez Khan', 'Gulrez Khan / Joker Ki Haveli'],
    realName: 'Gulrez Khan',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: @Jokerkihavelii', 'Kick: jokerkihaveli'],
    socials: {
      youtube: 'https://www.youtube.com/@Jokerkihavelii',
      kick: 'https://kick.com/jokerkihaveli',
      instagram: 'https://www.instagram.com/jokerkihaveli',
    },
  },
  {
    name: 'Headflicker',
    realName: 'Arpit Wadhawan',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    category: 'Streamer',
    profileType: 'Gaming creator (8Bit Creatives)',
    channels: ['YouTube: @8bitHeadFlickerr', 'Kick: 8bitheadflicker'],
    socials: {
      youtube: 'https://www.youtube.com/@8bitHeadFlickerr',
      kick: 'https://kick.com/8bitheadflicker',
      instagram: 'https://www.instagram.com/8bit_headflicker',
    },
  },
  {
    name: 'MotaaCore',
    aliases: ['Motacore'],
    realName: 'Vansh Khandeka',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (8Bit Creatives)',
    channels: ['YouTube: @Motaacore', 'Kick: motaacores8ul'],
    socials: {
      youtube: 'https://www.youtube.com/@Motaacore',
      kick: 'https://kick.com/motaacores8ul',
      instagram: 'https://www.instagram.com/motaacore',
    },
  },
  {
    name: 'Sarang',
    realName: 'Sarangajyoti Deka',
    agencyNote: '8Bit Creatives (talent agency)',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / BGMI player (8Bit Creatives)',
    channels: ['YouTube: @sarang_bgmi', 'Instagram: @txsaranggg'],
    socials: {
      youtube: 'https://www.youtube.com/@sarang_bgmi',
      instagram: 'https://www.instagram.com/txsaranggg',
    },
  },
  {
    name: 'Jay',
    aliases: ['Mr Jay'],
    realName: 'Jayesh Yadav',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    gameSlug: 'free-fire',
    category: 'Streamer',
    profileType: 'Gaming creator (8Bit Creatives)',
    channels: ['YouTube: @mrjaythedestroyer', 'Instagram: @ig_mr.jay'],
    socials: {
      youtube: 'https://www.youtube.com/@mrjaythedestroyer',
      instagram: 'https://www.instagram.com/ig_mr.jay/',
    },
  },
  {
    name: 'Willy Gaming',
    aliases: ['Willy'],
    realName: 'Nishaant Williams',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (S8UL / 8Bit Creatives)',
    channels: ['YouTube: @WILLYGAMINGG', 'Kick: willygaming'],
    socials: {
      youtube: 'https://www.youtube.com/@WILLYGAMINGG',
      kick: 'https://kick.com/willygaming',
      instagram: 'https://www.instagram.com/willygamingg',
    },
  },
  {
    name: 'PitajiPlayz',
    aliases: ['Pitajiplayz'],
    realName: 'Sunny Jha',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (8Bit Creatives)',
    channels: ['YouTube: @8bit_PitajiPlayz', 'Kick: 8bitpitajiplayzz'],
    socials: {
      youtube: 'https://www.youtube.com/@8bit_PitajiPlayz',
      kick: 'https://kick.com/8bitpitajiplayzz',
      instagram: 'https://www.instagram.com/8bit_pitajiplayz',
    },
  },
  {
    name: 'Amya',
    realName: 'Amya Bhagat',
    agencyNote: '8Bit Creatives (talent agency)',
    profileType: 'Gaming creator (8Bit Creatives)',
    channels: ['YouTube: Amya plays (@amyagaming)', 'Instagram: @amya_yt'],
    socials: {
      youtube: 'https://www.youtube.com/@amyagaming',
      instagram: 'https://www.instagram.com/amya_yt',
    },
  },
  {
    name: 'RusherWow',
    aliases: ['Rusherwow'],
    realName: 'Adil Maniar',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (8Bit Creatives)',
    channels: ['YouTube: @8bitRusherwOw', 'Kick: 8bit_rusherwow'],
    socials: {
      youtube: 'https://www.youtube.com/@8bitRusherwOw',
      kick: 'https://kick.com/8bit_rusherwow',
      instagram: 'https://www.instagram.com/8bit_rusherwow',
    },
  },
  {
    name: 'Simar_Psy',
    aliases: ['Simarpsy'],
    realName: 'Simar Sethi',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (8Bit Creatives)',
    channels: ['YouTube: @psyhubyt', 'Kick: psyhub'],
    socials: {
      youtube: 'https://www.youtube.com/@psyhubyt',
      kick: 'https://kick.com/psyhub',
      instagram: 'https://www.instagram.com/simar_psy',
    },
  },
  {
    name: 'Prateek_Yt',
    aliases: ['Prateek'],
    realName: 'Prateek Shirpurkar',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (8Bit Creatives)',
    channels: ['YouTube: @PRATEEKYT', 'Kick: prateekyt'],
    socials: {
      youtube: 'https://www.youtube.com/@PRATEEKYT',
      kick: 'https://kick.com/prateekyt',
      instagram: 'https://www.instagram.com/prateek_yt/',
      x: 'https://x.com/YT_PRATEEK',
    },
  },
  {
    name: 'Juicy',
    realName: 'Vishwas Battoo',
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (8Bit Creatives)',
    channels: ['YouTube: @8bitjuicy153', 'Instagram: @_juicy08'],
    socials: {
      youtube: 'https://www.youtube.com/@8bitjuicy153',
      instagram: 'https://www.instagram.com/_juicy08/',
    },
  },

  // Page 9 (#216-#243)
  {
    name: 'GIGIGONEMAD',
    aliases: ['Gigi'],
    orgMatch: 's8ul',
    agencyNote: '8Bit Creatives',
    profileType: 'Gaming creator (8Bit Creatives)',
    channels: ['YouTube: @gigigonemad', 'Kick: gigigonemad'],
    socials: {
      youtube: 'https://www.youtube.com/@gigigonemad',
      kick: 'https://kick.com/gigigonemad',
      instagram: 'https://www.instagram.com/gigigonemadyt/',
      x: 'https://x.com/gigigonemad',
    },
  },
  { name: 'Jash Dhoka', profileType: 'Gaming creator (Two Side Gamers co-founder)', channels: ['YouTube: Two Side Gamers (@TwoSideGamersYT)', 'Personal: Jash Dhoka'] },
  {
    name: 'Magsplay',
    realName: 'Magandeep Singh',
    profileType: 'Gaming creator',
    channels: ['YouTube: Magsplay'],
  },
  {
    name: 'Rachitroo',
    realName: 'Rachit Yadav',
    profileType: 'Gaming creator',
    channels: ['YouTube: @theRachitroo', 'Instagram: @rachitroo_1'],
    socials: {
      youtube: 'https://www.youtube.com/@theRachitroo',
      instagram: 'https://www.instagram.com/rachitroo_1',
    },
  },
  { name: 'GodNixon Gaming', realName: 'Lalit Sangwan', gameSlug: 'bgmi', profileType: 'Gaming creator', channels: ['YouTube: GodNixon Gaming'] },
  { name: 'Harshitaa Shuklla', profileType: 'Gaming creator', channels: ['YouTube: Harshitaa Shuklla'] },
  { name: 'Mayur Sojitra', profileType: 'Gaming creator', channels: ['YouTube: Mayur Sojitra'] },
  { name: 'Arman', profileType: 'Gaming creator', channels: ['YouTube: Arman'] },
  { name: 'Rohit Gaming Studio', profileType: 'Gaming creator', channels: ['YouTube: Rohit Gaming Studio'] },
  { name: 'Gamer Bhai', profileType: 'Gaming creator', channels: ['YouTube: Gamer Bhai'] },
  { name: 'Bengal YT Gaming', profileType: 'Gaming creator', channels: ['YouTube: Bengal YT Gaming'] },
  { name: 'ProBoii Gaming', profileType: 'Gaming creator', channels: ['YouTube: ProBoii Gaming'] },
  { name: 'Ausan Gaming', profileType: 'Gaming creator', channels: ['YouTube: Ausan Gaming'] },
  { name: 'Ansh YT Gaming', profileType: 'Gaming creator', channels: ['YouTube: Ansh YT Gaming'] },
  { name: 'Black7Plays', profileType: 'Gaming creator', channels: ['YouTube: Black7Plays'] },
  { name: 'HG Free Fire', gameSlug: 'free-fire', profileType: 'Free Fire creator', channels: ['YouTube: HG Free Fire'] },
  { name: 'Cr7 Horaa', profileType: 'Gaming creator', channels: ['YouTube: Cr7 Horaa'] },
  { name: 'The GTA Assassin', profileType: 'GTA creator', channels: ['YouTube: The GTA Assassin'] },
  { name: 'The Bangla Gamer', profileType: 'Gaming creator', channels: ['YouTube: The Bangla Gamer'] },
  { name: 'Lallu Gamer', profileType: 'Gaming creator', channels: ['YouTube: Lallu Gamer'] },
  { name: 'Gamer Mahi', profileType: 'Gaming creator', channels: ['YouTube: Gamer Mahi'] },
  { name: 'LordN Gaming', profileType: 'Gaming creator', channels: ['YouTube: LordN Gaming'] },
  { name: 'Unq Gamer', aliases: ['UnqGamer'], profileType: 'Gaming creator', channels: ['YouTube: Unq Gamer'] },
  { name: 'Raftaar Gaming', profileType: 'Gaming creator', channels: ['YouTube: Raftaar Gaming'] },
  { name: 'Rahul Gaming 920', profileType: 'Gaming creator', channels: ['YouTube: Rahul Gaming 920'] },
  { name: 'Chirayu Gaming', profileType: 'Gaming creator', channels: ['YouTube: Chirayu Gaming'] },

  // Page 10 (#244-#271)
  { name: 'Duker', profileType: 'Gaming creator', channels: ['YouTube: Duker'] },
  { name: 'Sikhwarrior', realName: 'Anmol Singh', category: 'Streamer', profileType: 'Gaming streamer', channels: ['YouTube: Sikhwarrior'] },
  { name: 'Zhyrx Gaming', profileType: 'Gaming creator', channels: ['YouTube: Zhyrx Gaming'] },
  { name: 'NoFear Nauman', aliases: ['NoFearNauman'], profileType: 'Gaming creator', channels: ['YouTube: NoFear Nauman'] },
  { name: 'GamerzDunk', profileType: 'Gaming creator', channels: ['YouTube: GamerzDunk'] },
  { name: 'RcmT', profileType: 'Gaming creator', channels: ['YouTube: RcmT'] },
  { name: 'Baklol Bunny', profileType: 'Gaming creator', channels: ['YouTube: Baklol Bunny'] },
  { name: 'Tech Droid Hindi', category: 'YouTuber', profileType: 'Gaming tech creator', channels: ['YouTube: Tech Droid Hindi'] },
  { name: 'Ezio18rip', profileType: 'Gaming creator', channels: ['YouTube: Ezio18rip'] },
  { name: 'Techzamazing', profileType: 'Gaming creator', channels: ['YouTube: Techzamazing'] },
  { name: 'Born Creator', profileType: 'Gaming creator', channels: ['YouTube: Born Creator'] },
  { name: 'A K Technical Point', category: 'YouTuber', profileType: 'Gaming tech creator', channels: ['YouTube: A K Technical Point'] },
  { name: '91mobiles Gaming', category: 'YouTuber', profileType: 'Gaming tech/media', channels: ['YouTube: 91mobiles Gaming'] },
  { name: 'Maxtern', realName: 'Sagar Thakur', profileType: 'Gaming creator', channels: ['YouTube: Maxtern'] },
  { name: 'Top 10 Tamil', profileType: 'Gaming creator', channels: ['YouTube: Top 10 Tamil'] },
  { name: 'T Techno Gamerz', profileType: 'Gaming creator', channels: ['YouTube: T Techno Gamerz'] },
  { name: 'Rohit Zinjurke Gaming', profileType: 'Gaming creator', channels: ['YouTube: Rohit Zinjurke Gaming'] },
  { name: 'India Today Gaming', affiliationNote: 'India Today Gaming', profileType: 'Gaming media / creator brand', channels: ['YouTube: India Today Gaming'] },
  { name: 'Upthrust Esports', affiliationNote: 'Upthrust Esports', profileType: 'Esports media / creator brand', channels: ['YouTube: Upthrust Esports'] },
  { name: 'Global Esports', orgMatch: 'ge', profileType: 'Esports organization / creator brand', channels: ['YouTube: Global Esports'] },
  {
    name: 'PVS Gaming',
    aliases: ['Hariraman L'],
    realName: 'Dr. Hariraman L',
    gameSlug: 'free-fire',
    profileType: 'Gaming / Free Fire creator',
    channels: ['YouTube: PVS GAMING', 'Instagram: @pvs__gaming'],
    socials: { instagram: 'https://www.instagram.com/pvs__gaming' },
  },
  {
    name: 'RakaZone Gaming',
    aliases: ['Rakazone Gaming', 'Rishab Karanwal', 'Rishabh Karanwal'],
    realName: 'Rishab Karanwal',
    orgMatch: 'tag',
    profileType: 'Gaming creator (Team Apex Gaming)',
    channels: ['YouTube: RakaZone Gaming (@RakaZoneGaming)', 'Instagram: @rakazonegaming'],
    socials: {
      youtube: 'https://www.youtube.com/@RakaZoneGaming',
      instagram: 'https://www.instagram.com/rakazonegaming',
    },
  },
  { name: 'Madhupennem Gaming', profileType: 'Gaming creator', channels: ['YouTube: Madhupennem Gaming'] },
  { name: 'Raftaar FF21', gameSlug: 'free-fire', profileType: 'Gaming / Free Fire creator', channels: ['YouTube: Raftaar FF21'] },

  // Pages 11-12 remaining distinct individuals & High-Confidence Affiliation Additions
  { name: 'Rudra B.', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['GodLike Esports Roster'], sourceUrl: 'https://godlike.in' },
  { name: 'Mohammad Raja', orgMatch: 'godlike', profileType: 'Gaming creator (GodLike Esports)', channels: ['GodLike Esports Roster'], sourceUrl: 'https://godlike.in' },
  { name: 'Sankalp Baroniya', profileType: 'Gaming creator', channels: ['YouTube: Sankalp Baroniya'] },
  { name: 'Mohammed Shuaib', profileType: 'Gaming creator', channels: ['YouTube: Mohammed Shuaib'] },
  { name: 'Shubhaam Dhingra', profileType: 'Gaming creator', channels: ['YouTube: Shubhaam Dhingra'] },
  { name: 'The Game Palacio', affiliationNote: 'The Game Palacio', profileType: 'Gaming venue / creator brand', channels: ['YouTube / Brand: The Game Palacio'] },

  // Page 12 High-confidence additions not already listed in #1-#307
  {
    name: 'SID',
    aliases: ['Sid', 'Siddharth Joshi'],
    realName: 'Siddharth Joshi',
    orgMatch: 's8ul',
    profileType: 'Esports manager / creator (S8UL)',
    channels: ['S8UL Creator & Management Roster'],
  },
  {
    name: 'Bixi OP',
    realName: 'Abhijeet Singh',
    orgMatch: 's8ul',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator (S8UL — March 2026 signing)',
    channels: ['YouTube: Bixi OP (@BixiOP)', 'Instagram: @bixi_op'],
    socials: {
      youtube: 'https://www.youtube.com/@BixiOP',
      instagram: 'https://www.instagram.com/bixi_op',
    },
  },
  {
    name: 'Sheek',
    realName: 'Tarushika',
    orgMatch: 'tag',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator (Team Apex Gaming)',
    channels: ['YouTube: Sheek Gaming (@sheekgaming)', 'Instagram: @ig.sheek'],
    socials: {
      youtube: 'https://www.youtube.com/@sheekgaming',
      instagram: 'https://www.instagram.com/ig.sheek',
    },
  },
  {
    name: 'SSR Vlogs',
    realName: 'Soham Rathod',
    orgMatch: 'tag',
    profileType: 'Gaming & vlog creator (Team Apex Gaming)',
    channels: ['YouTube: SSR vlogs (@SSR_vlogs24)', 'Instagram: @ssr_vlogs'],
    socials: {
      youtube: 'https://www.youtube.com/@SSR_vlogs24',
      instagram: 'https://www.instagram.com/ssr_vlogs',
    },
  },
  {
    name: 'Mogambo',
    aliases: ['Mogambo Gaming'],
    realName: 'Abhishek',
    orgMatch: 'rntx',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator (Revenant XSpark)',
    channels: ['YouTube: Mogambo Gaming (@mogambogaming2518)', 'Instagram: @ig_mogamboo'],
    socials: {
      youtube: 'https://www.youtube.com/@mogambogaming2518',
      instagram: 'https://www.instagram.com/ig_mogamboo/',
    },
  },
  {
    name: 'Kwisss',
    realName: 'Kristine Sun',
    orgMatch: 'rntx',
    gameSlug: 'bgmi',
    profileType: 'Gaming creator / player (Revenant XSpark)',
    channels: ['Revenant XSpark Creator Roster'],
  },
  {
    name: 'EagleGaming',
    realName: 'Dilin Dinesan',
    orgMatch: 'rntx',
    profileType: 'Gaming creator / GTA RP streamer (Revenant XSpark)',
    channels: ['YouTube: Eagle Gaming (@EagleGaming)'],
    socials: { youtube: 'https://www.youtube.com/@EagleGaming' },
  },
]

function normalizeKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '')
}

async function main() {
  const db = getDb()
  const [orgRows, gameRows, existingCreators] = await Promise.all([
    db.select().from(orgs).where(isNull(orgs.archivedAt)),
    db.select().from(games),
    db.select().from(orgCreators).where(isNull(orgCreators.archivedAt)),
  ])

  const findOrgId = (code?: DirectoryCreatorEntry['orgMatch']): string | null => {
    if (!code) return null
    if (code === 's8ul') {
      return (
        orgRows.find((o) => o.slug === 's8ul-esports' || o.shortCode === 'S8UL')?.id ??
        null
      )
    }
    if (code === 'godlike') {
      return (
        orgRows.find((o) => o.slug === 'godlike-esports' || o.shortCode === 'GODL')?.id ??
        null
      )
    }
    if (code === 'tag') {
      return (
        orgRows.find((o) => o.slug === 'team-apex-gaming' || o.shortCode === 'TAG')?.id ??
        null
      )
    }
    if (code === 'rntx') {
      return (
        orgRows.find((o) => o.slug === 'revenant-xspark' || o.shortCode === 'RNTX')?.id ??
        null
      )
    }
    if (code === 'ge') {
      return (
        orgRows.find((o) => o.slug === 'global-esports' || o.shortCode === 'GE')?.id ??
        null
      )
    }
    return null
  }

  const gameBySlug = new Map(gameRows.map((g) => [g.slug, g.id]))

  const existingByKey = new Map<string, (typeof existingCreators)[number]>()
  const usedSlugs = new Set<string>()
  for (const row of existingCreators) {
    existingByKey.set(normalizeKey(row.name), row)
    existingByKey.set(normalizeKey(row.slug), row)
    usedSlugs.add(row.slug)
  }

  let inserted = 0
  let updated = 0

  for (const entry of DIRECTORY_CREATORS) {
    const candidateKeys = [
      normalizeKey(entry.name),
      ...(entry.aliases ?? []).map(normalizeKey),
    ]
    let existing = candidateKeys
      .map((k) => existingByKey.get(k))
      .find(Boolean)

    const targetOrgId = findOrgId(entry.orgMatch)
    const targetGameId = entry.gameSlug
      ? gameBySlug.get(entry.gameSlug) ?? null
      : null
    const builtBio = buildCreatorBio(entry)

    if (existing) {
      const mergedSocials: SocialProfiles = {
        ...(entry.socials ?? {}),
        ...(existing.socials ?? {}),
      }
      const nextRealName = existing.realName || entry.realName || null
      const nextOrgId = existing.orgId ?? targetOrgId
      const nextPrimaryGameId = existing.primaryGameId ?? targetGameId
      const nextBio =
        existing.bio && existing.bio.trim().length > 0 ? existing.bio : builtBio
      const nextSourceUrl = existing.sourceUrl || entry.sourceUrl || null

      await db
        .update(orgCreators)
        .set({
          realName: nextRealName,
          orgId: nextOrgId,
          primaryGameId: nextPrimaryGameId,
          bio: nextBio,
          socials: mergedSocials,
          sourceUrl: nextSourceUrl,
        })
        .where(eq(orgCreators.id, existing.id))
      updated++
      continue
    }

    const baseSlug = slugify(entry.name) || 'creator'
    let uniqueSlug = baseSlug
    let counter = 2
    while (usedSlugs.has(uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter++}`
    }
    usedSlugs.add(uniqueSlug)

    const [created] = await db
      .insert(orgCreators)
      .values({
        slug: uniqueSlug,
        name: entry.name,
        realName: entry.realName ?? null,
        orgId: targetOrgId,
        primaryGameId: targetGameId,
        category: entry.category ?? 'Content Creator',
        nationality: 'India',
        photoUrl: null,
        galleryUrls: [],
        bio: builtBio,
        socials: entry.socials ?? {},
        status: 'active',
        sourceUrl: entry.sourceUrl ?? null,
      })
      .returning()

    existing = created
    existingByKey.set(normalizeKey(created.name), created)
    existingByKey.set(normalizeKey(created.slug), created)
    inserted++
  }

  console.log(
    `[seed-indian-creators] Completed. Directory entries processed: ${DIRECTORY_CREATORS.length}. Inserted: ${inserted}, Enriched existing: ${updated}.`
  )
  process.exit(0)
}

main().catch((err) => {
  console.error('[seed-indian-creators] Failed:', err)
  process.exit(1)
})
