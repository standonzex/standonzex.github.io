import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

function bindTelegramNotePostLink(button, getNote, effect) {
  const postUrl = () => {
    const match = /^zexeai-telegram-([1-9]\d*)$/.exec(getNote().id)
    return match ? 'https://t.me/zexeAI/' + match[1] : null
  }
  effect(() => {
    const title = document.documentElement.lang === 'en'
      ? 'Open this post in Telegram'
      : 'Открыть этот пост в Telegram'
    button.disabled = !postUrl()
    button.title = button.disabled ? '' : title
    button.setAttribute('aria-label', title)
  })
  button.addEventListener('click', () => {
    const url = postUrl()
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
  })
}

function installTelegramNoteSync(getNotes, persist, defaults, notesKey, bundledNotes) {
  const feed = 'https://zexeai-guestbook.stsxyx.workers.dev/notes-feed'
  const syncedKey = 'notes.telegram-sync.v1'
  const importedId = /^zexeai-telegram-([1-9]\d*)$/
  let started = false
  let fetching = false

  async function refresh() {
    if (fetching || document.hidden) return
    fetching = true
    try {
      const response = await fetch(feed, { credentials: 'omit' })
      if (!response.ok) return
      const { notes: incoming } = await response.json()
      if (!Array.isArray(incoming)) return

      const current = defaults.object(notesKey) ?? getNotes()
      const history = defaults.object(syncedKey)
      const seen = new Set(bundledNotes.map(note => note.id))
      if (Array.isArray(history)) for (const id of history) seen.add(id)
      for (const note of current) seen.add(note.id)
      const additions = []
      for (const note of incoming.slice(0, 200)) {
        if (!note || typeof note.id !== 'string' || seen.has(note.id)) continue
        const post = importedId.exec(note.id)?.[1]
        if (!post || typeof note.content !== 'string' || note.content.length > 12200 ||
            !note.content.endsWith('\n\nhttps://t.me/zexeAI/' + post) ||
            !Number.isSafeInteger(note.createdAt) || note.createdAt <= 0) continue
        seen.add(note.id)
        additions.push({ id: note.id, content: note.content, createdAt: note.createdAt, editedAt: note.createdAt })
      }
      if (additions.length) {
        persist([...current, ...additions])
        defaults.setObject(syncedKey, [...seen].filter(id => importedId.test(id)))
      } else {
        const visibleIds = new Set(getNotes().map(note => note.id))
        if (current.some(note => importedId.test(note.id) && !visibleIds.has(note.id))) persist(current)
      }
    } catch {
      // The Notes app remains available while the channel feed is offline.
    } finally {
      fetching = false
    }
  }

  return () => {
    if (started) return
    started = true
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    window.setInterval(refresh, 20_000)
    void refresh()
  }
}

function linkNotesSync(source) {
  const marker = source.indexOf('"notes.telegram-import.v1"')
  if (marker < 0 || source.includes('requestTelegramNoteSync')) return source
  const store = source.slice(marker, marker + 7500)
  const seed = store.match(/\.\.\.([\w$]+)\.filter\([\w$]+=>![\w$]+\.has\([\w$]+\.id\)\)\]/)?.[1]
  const sorted = store.match(/(?:\[\.\.\.)?([\w$]+)\(\)(?:\])?\.filter\([\w$]+=>[\w$]+\.content\.length>0\)\.sort\(/)
  const save = store.match(/([\w$]+)=([\w$]+)=>\{[\w$]+\(\2\),([\w$]+)\.setObject\(([\w$]+),\[\.\.\.\2\]\)\}/)
  if (!seed || !sorted || !save) throw new Error('The compiled Notes store could not be identified.')
  const [, getter] = sorted
  const [, persist, , defaults, key] = save
  const start = marker + sorted.index + sorted[0].indexOf(getter + '()')
  const end = marker + save.index + save[0].length
  const binding = `,requestTelegramNoteSync=(${installTelegramNoteSync.toString()})(${getter}, ${persist}, ${defaults}, ${key}, ${seed})`
  return source.slice(0, start) + '(requestTelegramNoteSync(), ' + getter + '())' +
    source.slice(start + getter.length + 2, end) + binding + source.slice(end)
}

function linkNotesToolbar(source) {
  if (!source.includes('zexeai-telegram-') || source.includes('bindTelegramNotePostLink')) return source
  // The published phone UI is a compiled bundle. Identify the mail button by
  // its Notes neighbors, and use the editor's own reactive note and effect.
  const mailIcon = /\b[\w$]+\(([\w$]+),[\w$]+\([\w$]+,\{name:"email"\}\)\)/g
  const toolbar = Array.from(source.matchAll(mailIcon)).flatMap(match => {
    const end = match.index + match[0].length
    const next = source.slice(end, end + 240)
    const props = next.match(/^,[\w$]+\([\w$]+,"click",([\w$]+)\.onDelete,/)
    const effect = next.match(/name:"arrow_right"\}\)\),([\w$]+)\(/)
    return props && effect && next.includes('name:"trash"')
      ? [{ end, button: match[1], props: props[1], effect: effect[1] }]
      : []
  })
  if (toolbar.length !== 1) throw new Error('The Notes toolbar could not be identified.')

  const { end, button, props, effect } = toolbar[0]
  const binding = `,(${bindTelegramNotePostLink.toString()})(${button}, () => ${props}.note, ${effect})`
  return source.slice(0, end) + binding + source.slice(end)
}

function restoreHomeUnlock(source) {
  const replyLabel = '("Сдвинь, чтобы ответить","slide to reply")'
  if (!source.includes(replyLabel)) return source

  // The lock notifications pass an explicit destination. The slider should
  // run the same unlock animation without launching a notification's app.
  const keyboard = [...source.matchAll(/onKeyboardActivate:\(\)=>\s*([\w$]+)\("santai"\)/g)]
  if (keyboard.length !== 1) throw new Error('The lock slider keyboard action could not be identified.')
  const [keyboardAction, open] = keyboard[0]
  const pointerAction = `{${open}("santai");return}`
  if (source.split(pointerAction).length !== 2 || source.split(replyLabel).length !== 2) {
    throw new Error('The lock slider swipe action or label could not be identified.')
  }

  return source
    .replace(pointerAction, `{${open}();return}`)
    .replace(keyboardAction, `onKeyboardActivate:()=>${open}()`)
    .replace(replyLabel, '("Разблокировать","slide to unlock")')
}

const originalSantaiClip = 'santai-winter-ipod-ru'
const squareSantaiClip = 'santai-winter-ipod-square-ru'

function useSquareSantaiVideo(source) {
  if (!source.includes(`file:"${originalSantaiClip}.mp4"`)) return source

  const gallery = [...source.matchAll(/id:([\w$]+)\.slice\(0,\1\.lastIndexOf\("\."\)\),mediaType:[\w$]+===void 0\?"image":"video",path:([\w$]+)\(\1\)/g)]
  const template = source.match(/([\w$]+)=[\w$]+\("<div class=portfolio-videos-player>"\)/)
  const player = [...source.matchAll(/var ([\w$]+)=([\w$]+)\(\);return [\w$]+\(\1,[\w$]+\([\w$]+,\{asset:([\w$]+),assets:[\w$]+,get autoplay\(\)\{/g)]
    .filter(match => match[2] === template?.[1])
  if (gallery.length !== 1 || player.length !== 1) {
    throw new Error('The santAI video path or player could not be identified.')
  }

  const [galleryItem, file, galleryPath] = gallery[0]
  const [render, container, , video] = player[0]
  // Keep the catalog ID stable so existing view counts carry over.
  const videoPath = `path:${galleryPath}(${file}==="${originalSantaiClip}.mp4"?"${squareSantaiClip}.mp4":${file})`
  const squareFrame = `if(${video}.id==="${originalSantaiClip}")${container}.style.aspectRatio="1";`
  return source
    .replace(galleryItem, () => galleryItem.replace(`path:${galleryPath}(${file})`, videoPath))
    .replace(`poster:"${originalSantaiClip}.jpg"`, `poster:"${squareSantaiClip}.jpg"`)
    .replace(render, () => render.replace(';return ', `;${squareFrame}return `))
}

export function installNotePostLinks(client) {
  const gallery = join(client, 'zexeai', 'gallery')
  for (const extension of ['mp4', 'jpg']) {
    const name = squareSantaiClip + '.' + extension
    copyFileSync(new URL('./' + name, import.meta.url), join(gallery, name))
  }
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
    modules.set(name, { source, updated: useSquareSantaiVideo(restoreHomeUnlock(linkNotesSync(linkNotesToolbar(source)))), dependencies })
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

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  installNotePostLinks(resolve(process.argv[2] ?? 'dist/client'))
}
