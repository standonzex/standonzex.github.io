import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Catalog IDs and video URLs stay unchanged, preserving view counts and playback.
const covers = {
  'durov-contest.mp4': 'video-cover-durov-contest-v1.jpg',
  'santai-winter-ipod-ru.mp4': 'video-cover-santai-v1.jpg',
  'again-photo-restore.mp4': 'video-cover-again-restore-v1.jpg',
  'again-channel-backup.mp4': 'video-cover-again-backup-v1.jpg',
  'pulp-radar.mp4': 'video-cover-pulp-v1.jpg'
}

function updateVideoCatalog(source) {
  if (!source.includes('file:"durov-contest.mp4"')) return source
  let updated = source
  for (const [video, poster] of Object.entries(covers)) {
    const marker = 'file:"' + video + '"'
    const start = updated.indexOf(marker)
    const end = updated.indexOf('}', start)
    if (start < 0 || end < start) throw new Error('Missing video: ' + video)
    const item = updated.slice(start, end)
    if (!/poster:"[^"]+"/.test(item)) throw new Error('Missing poster: ' + video)
    const replacement = item.replace(/poster:"[^"]+"/, 'poster:"' + poster + '"')
      .replaceAll('PULP для Радара', 'PULP').replaceAll('PULP for Radar', 'PULP')
    updated = updated.slice(0, start) + replacement + updated.slice(end)
  }
  return updated
}

function transformPhoneModules(client, transform) {
  const home = readFileSync(join(client, 'index.html'), 'utf8')
  const entry = home.match(/src="\/assets\/(phone-[\w-]+\.js)"/)?.[1]
  if (!entry) throw new Error('Compiled phone entry point is missing.')

  // The desktop scene can load another copy of the phone bundle. Follow the
  // emitted local imports and rename changed files together to preserve cycles.
  const reference = /"(\.\/|assets\/)([\w.-]+\.js)"/g
  const assets = join(client, 'assets')
  const modules = new Map()
  const pending = [entry]
  while (pending.length) {
    const name = pending.pop()
    if (modules.has(name)) continue
    const source = readFileSync(join(assets, name), 'utf8')
    const dependencies = [...source.matchAll(reference)].map(match => match[2])
      .filter(file => existsSync(join(assets, file)))
    modules.set(name, { source, updated: transform(source), dependencies })
    pending.push(...dependencies)
  }
  const changed = new Set([...modules].filter(([, module]) => module.source !== module.updated).map(([name]) => name))
  if (!changed.size) return
  for (let size = 0; size !== changed.size;) {
    size = changed.size
    for (const [name, module] of modules) {
      if (module.dependencies.some(file => changed.has(file))) changed.add(name)
    }
  }
  const hash = createHash('sha256')
  for (const name of [...changed].sort()) hash.update(name).update(modules.get(name).updated)
  const suffix = '-' + hash.digest('hex').slice(0, 12) + '.js'
  const renamed = new Map([...changed].map(name => [name, name.replace(/\.js$/, suffix)]))
  for (const [name, output] of renamed) {
    const linked = modules.get(name).updated.replace(reference, (original, prefix, file) =>
      renamed.has(file) ? '"' + prefix + renamed.get(file) + '"' : original
    )
    writeFileSync(join(assets, output), linked)
  }
  for (const file of readdirSync(client, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || !file.name.endsWith('.html')) continue
    const path = join(file.parentPath, file.name)
    const html = readFileSync(path, 'utf8')
    const updated = html.replace(/(["'])\/assets\/([\w.-]+\.js)\1/g, (original, quote, name) =>
      renamed.has(name) ? quote + '/assets/' + renamed.get(name) + quote : original
    )
    if (updated !== html) writeFileSync(path, updated)
  }
}

export function installVideoCovers(client) {
  const gallery = join(client, 'zexeai', 'gallery')
  mkdirSync(gallery, { recursive: true })
  for (const filename of Object.values(covers)) {
    copyFileSync(new URL('./' + filename, import.meta.url), join(gallery, filename))
  }
  transformPhoneModules(client, updateVideoCatalog)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  installVideoCovers(resolve(process.argv[2] ?? 'site'))
}
