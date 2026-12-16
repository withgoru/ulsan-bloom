import { RepeatWrapping, SRGBColorSpace, Texture } from 'three'
import { sheet } from '../canvas.ts'
import bark from './woodland/zelkova.webp'
import grass from './woodland/understory.webp'

// The scene is imported only when entering the garden. Resolve these two
// local images once, so both the first shadow pass and a photo see them.
async function surface(url: string, fallback: string) {
  const image = new Image()
  image.src = url
  try {
    await image.decode()
    return image
  } catch {
    const c = sheet(4)
    c.fillStyle = fallback
    c.fillRect(0, 0, 4, 4)
    return c.canvas
  }
}
const [trunk, meadow] = await Promise.all([surface(bark, '#897b6e'), surface(grass, '#95836d')])

export function woodland(name: 'trunk' | 'meadow') {
  const map = new Texture(name === 'trunk' ? trunk : meadow)
  map.colorSpace = SRGBColorSpace
  map.wrapS = map.wrapT = RepeatWrapping
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}
