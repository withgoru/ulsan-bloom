import { sites, version, type Pose, type Site } from './world.ts'
import { canWalk } from './walk.ts'

export type Bloom = {
  art: Blob
  site: Site
  mapVersion: number
  found: boolean
  greeted?: boolean
  pose: Pose
}
export function validLocation(bloom: Bloom) {
  const site = sites.find((s) => s.id === bloom.site?.id)
  return bloom.mapVersion === version && site && site.x === bloom.site.x && site.z === bloom.site.z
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

export async function gardenRecord(save?: Bloom) {
  const db = await connect()
  return new Promise<Bloom | undefined>((resolve, reject) => {
    const tx = db.transaction('garden', save ? 'readwrite' : 'readonly')
    const store = tx.objectStore('garden')
    const req = save ? store.put(save, 'current') : store.get('current')
    tx.oncomplete = () => resolve(save ?? req.result)
    tx.onabort = () => reject(tx.error)
  })
}
