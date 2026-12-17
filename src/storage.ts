import type { MemorialRecord } from './memorial/plan.ts'
import type { Notes } from './field.ts'
import type { Flower } from './templates.ts'
import type { SilverId } from './silver.ts'
import { pendingJourney, type Quest } from './journey.ts'
import { sites, version, type Pose, type Site } from './world.ts'
import { canWalk } from './walk.ts'

export type Bloom = {
  art: Blob
  flower?: Flower
  site?: Site
  quest?: Quest
  silver?: SilverId[]
  notes?: Notes
  memory?: 'pending' | 'watched'
  memorial?: MemorialRecord
  mapVersion: number
  found: boolean
  greeted?: boolean
  pose: Pose
}
function knownSite(point: Site) {
  return sites.find((s) => s.id === point.id && s.x === point.x && s.z === point.z)
}

export function validLocation(bloom: Bloom) {
  if (bloom.mapVersion !== version) return false
  const current = bloom.site
  if (!current) return pendingJourney(bloom)
  return !!knownSite(current)
}
export function validPose(pose: Pose) {
  return pose && [pose.x, pose.z, pose.pitch, pose.yaw].every(Number.isFinite) && canWalk(pose)
}

let link: Promise<IDBDatabase> | undefined
function connect() {
  if (link) return link
  link = new Promise<IDBDatabase>((resolve, reject) => {
    let blocked = false
    const req = indexedDB.open('ulsan-bloom', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('garden')
    req.onsuccess = () => {
      if (blocked) return req.result.close()
      req.result.onclose = () => {
        link = undefined
      }
      req.result.onversionchange = () => {
        req.result.close()
        link = undefined
      }
      resolve(req.result)
    }
    // An open request may still be pending when another tab blocks the upgrade.
    req.onblocked = () => {
      blocked = true
      reject(new Error('정원을 열 수 없어요.'))
    }
    req.onerror = () => reject(req.error)
  }).catch((error) => {
    link = undefined
    throw error
  })
  return link
}

type StoredBloom = Omit<Bloom, 'art'> & { art: Blob | ArrayBuffer }

async function transfer(save?: StoredBloom) {
  const db = await connect()
  return new Promise<StoredBloom | undefined>((resolve, reject) => {
    const tx = db.transaction('garden', save ? 'readwrite' : 'readonly')
    const store = tx.objectStore('garden')
    const req = save ? store.put(save, 'current') : store.get('current')
    req.onerror = () => reject(req.error)
    tx.oncomplete = () => resolve(save ?? req.result)
    tx.onabort = () => reject(tx.error)
  })
}

// Some WebKit contexts accept IndexedDB records but reject a Blob when
// preparing its file data. Store identical PNG bytes in those contexts.
let useBytes = false
let pending = Promise.resolve()
const bytes = new WeakMap<Blob, ArrayBuffer>()

async function write(save: Bloom) {
  if (!useBytes) {
    try {
      await transfer(save)
      return
    } catch (error) {
      if (!(error instanceof DOMException) || !['DataCloneError', 'UnknownError'].includes(error.name))
        throw error
    }
  }
  const buffer = bytes.get(save.art) ?? (await save.art.arrayBuffer())
  await transfer({ ...save, art: buffer })
  bytes.set(save.art, buffer)
  useBytes = true
}

export async function gardenRecord(save?: Bloom) {
  if (save) {
    // A slow retry for an earlier coin must never overwrite a later arrival.
    const commit = pending.then(() => write(save))
    pending = commit.catch(() => {})
    await commit
    return save
  }
  await pending
  const row = await transfer()
  if (!row) return
  // The map and JPG use the garden's own labels. Preserve unmatched
  // coordinates so an outdated record still follows the recovery flow.
  if (row.site) row.site = knownSite(row.site) ?? row.site
  if (row.art instanceof ArrayBuffer) {
    useBytes = true
    const art = new Blob([row.art], { type: 'image/png' })
    bytes.set(art, row.art)
    return { ...row, art }
  }
  return { ...row, art: row.art }
}
