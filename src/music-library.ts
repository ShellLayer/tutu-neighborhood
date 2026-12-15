import { records } from './home-radio'

export type TrackSymbol = 'sun' | 'rain' | 'moon' | 'star' | 'note'
export type TrackSource = 'builtin' | 'online' | 'url' | 'local'

export type Track = {
  id: string
  name: string
  artist?: string
  color: string
  symbol: TrackSymbol
  source: TrackSource
  url?: string
  cover?: string
}

export type SearchSong = {
  id: string
  name: string
  artist: string
  url: string
  cover: string
  seconds: number
}

const META_KEY = 'tutu-neighborhood.custom-music.v1'
const DB_NAME = 'tutu-neighborhood.music'
const STORE = 'files'
const PALETTE = ['#e59d76', '#79b0c2', '#a892c4', '#86b584', '#e8be62', '#d98ba6'] as const

const blobUrlCache = new Map<string, string>()

export function builtinTracks(): Track[] {
  return records.map(record => ({
    id: record.id,
    name: record.name,
    color: record.color,
    symbol: record.symbol,
    source: 'builtin',
    url: import.meta.env.BASE_URL + 'music/' + record.id + '.mp3',
  }))
}

function readCustomMeta(): Track[] {
  try {
    const raw = localStorage.getItem(META_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is Track =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.color === 'string' &&
        ['online', 'url', 'local'].includes(item.source),
    )
  } catch {
    return []
  }
}

function writeCustomMeta(tracks: Track[]) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(tracks))
  } catch {}
}

export function listTracks(): Track[] {
  return [...builtinTracks(), ...readCustomMeta()]
}

function openMusicDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function putLocalBlob(id: string, blob: Blob) {
  const db = await openMusicDB()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(blob, id)
    tx.oncomplete = () => { db.close(); resolve() }
    tx.onerror = () => { db.close(); reject(tx.error) }
  })
}

async function getLocalBlob(id: string): Promise<Blob | null> {
  const db = await openMusicDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get(id)
    req.onsuccess = () => { db.close(); resolve(req.result instanceof Blob ? req.result : null) }
    req.onerror = () => { db.close(); reject(req.error) }
  })
}

async function deleteLocalBlob(id: string) {
  try {
    const db = await openMusicDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).delete(id)
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onerror = () => { db.close(); reject(tx.error) }
    })
  } catch {}
}

export async function resolveTrackUrl(track: Track): Promise<string | null> {
  if (track.source !== 'local') return track.url ?? null
  const cached = blobUrlCache.get(track.id)
  if (cached) return cached
  const blob = await getLocalBlob(track.id).catch(() => null)
  if (!blob) return null
  const url = URL.createObjectURL(blob)
  blobUrlCache.set(track.id, url)
  return url
}

function nextColor(existing: number) {
  return PALETTE[existing % PALETTE.length]
}

function makeId(prefix: string) {
  const rand = crypto.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10)
  return `${prefix}-${rand}`
}

export function addOnlineTrack(song: SearchSong): Track {
  const current = readCustomMeta()
  const exists = current.find(item => item.url === song.url)
  if (exists) return exists
  const track: Track = {
    id: makeId('online'),
    name: song.name.slice(0, 24),
    artist: song.artist.slice(0, 20),
    color: nextColor(current.length),
    symbol: 'note',
    source: 'online',
    url: song.url,
    cover: song.cover,
  }
  writeCustomMeta([...current, track])
  return track
}

export function addUrlTrack(name: string, url: string): Track {
  const parsed = new URL(url.trim())
  if (!['http:', 'https:'].includes(parsed.protocol)) throw Error('请输入 http 或 https 开头的音频网址')
  const current = readCustomMeta()
  const cleanName = name.trim().slice(0, 24) || '我的歌曲'
  const track: Track = {
    id: makeId('url'),
    name: cleanName,
    color: nextColor(current.length),
    symbol: 'star',
    source: 'url',
    url: parsed.href,
  }
  writeCustomMeta([...current, track])
  return track
}

export async function addLocalFiles(files: FileList | File[]): Promise<Track[]> {
  const current = readCustomMeta()
  const added: Track[] = []
  for (const file of Array.from(files)) {
    if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name)) continue
    const id = makeId('local')
    await putLocalBlob(id, file)
    const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 24) || '本地歌曲'
    const track: Track = {
      id,
      name: cleanName,
      artist: '本机歌曲',
      color: nextColor(current.length + added.length),
      symbol: 'note',
      source: 'local',
    }
    added.push(track)
  }
  if (added.length) writeCustomMeta([...current, ...added])
  return added
}

export async function removeCustomTrack(id: string) {
  const current = readCustomMeta()
  const target = current.find(item => item.id === id)
  if (!target) return
  writeCustomMeta(current.filter(item => item.id !== id))
  if (target.source === 'local') {
    const cached = blobUrlCache.get(id)
    if (cached) {
      URL.revokeObjectURL(cached)
      blobUrlCache.delete(id)
    }
    await deleteLocalBlob(id)
  }
}

export const quickQueries = ['小星星', '两只老虎', '贝瓦儿歌', '摇篮曲', 'Mozart Lullaby'] as const

export async function searchFreeSongs(keyword: string, signal?: AbortSignal): Promise<SearchSong[]> {
  const term = keyword.trim()
  if (!term) return []
  const endpoint =
    'https://itunes.apple.com/search?term=' +
    encodeURIComponent(term) +
    '&media=music&entity=song&limit=12'
  const response = await fetch(endpoint, { signal })
  if (!response.ok) throw Error('音乐库暂时忙，请稍后再试')
  const data = (await response.json()) as {
    results?: {
      trackId?: number
      trackName?: string
      artistName?: string
      previewUrl?: string
      artworkUrl100?: string
      trackTimeMillis?: number
    }[]
  }
  return (data.results ?? [])
    .filter(item => item.trackName && item.previewUrl)
    .map(item => ({
      id: String(item.trackId ?? item.previewUrl),
      name: item.trackName!,
      artist: item.artistName || '儿歌音乐',
      url: item.previewUrl!,
      cover: item.artworkUrl100 || '',
      seconds: Math.round((item.trackTimeMillis || 30000) / 1000),
    }))
}
