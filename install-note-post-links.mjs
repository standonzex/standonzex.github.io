import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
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

export function installNotePostLinks(client) {
  const home = readFileSync(join(client, 'index.html'), 'utf8')
  const entry = home.match(/src="(\/assets\/phone-[\w-]+\.js)"/)?.[1]
  if (!entry) throw new Error('Compiled phone entry point is missing.')
  const source = readFileSync(join(client, entry), 'utf8')
  if (!source.includes('zexeai-telegram-') || source.includes('bindTelegramNotePostLink')) return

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
  const patched = source.slice(0, end) + binding + source.slice(end)
  const digest = createHash('sha256').update(patched).digest('hex').slice(0, 12)
  const nextEntry = dirname(entry) + '/phone-' + digest + '.js'
  writeFileSync(join(client, nextEntry), patched)

  for (const file of readdirSync(client, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || !file.name.endsWith('.html')) continue
    const path = join(file.parentPath, file.name)
    const html = readFileSync(path, 'utf8')
    if (html.includes(entry)) writeFileSync(path, html.replaceAll(entry, nextEntry))
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  installNotePostLinks(resolve(process.argv[2] ?? 'dist/client'))
}
