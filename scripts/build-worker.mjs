// Keep the offline copy in step with Vite's lazy scene chunks and their textures.
// The deployment path is resolved by the browser from the worker's own scope.
import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const source = await readFile(new URL('../src/worker.js', import.meta.url), 'utf8')
const hash = createHash('sha256').update(source)
const files = []
for (const path of await readdir(dist, { recursive: true, withFileTypes: true })) {
  if (!path.isFile()) continue
  const name = relative(dist, join(path.parentPath, path.name)).split(sep).join('/')
  // The standalone proposal embeds its own photos and fonts. Only readers need it.
  if (name !== 'sw.js' && !name.startsWith('proposal/')) files.push(name)
}
for (const name of files.sort()) hash.update(name).update(await readFile(join(dist, name)))
const revision = hash.digest('hex').slice(0, 16)
await writeFile(
  join(dist, 'sw.js'),
  `const revision = '${revision}'\nconst files = ${JSON.stringify(files, null, 2)}\n${source}`,
)
