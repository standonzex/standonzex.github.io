import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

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
  if (source.includes(`"${squareSantaiClip}.mp4"`) || !source.includes(`file:"${originalSantaiClip}.mp4"`)) return source

  const gallery = [...source.matchAll(/id:([\w$]+)\.slice\(0,\1\.lastIndexOf\("\."\)\),mediaType:[\w$]+===void 0\?"image":"video",path:([\w$]+)\(\1\)/g)]
  const template = source.match(/([\w$]+)=[\w$]+\("<div class=portfolio-videos-player>"\)/)
  const player = [...source.matchAll(/var ([\w$]+)=([\w$]+)\(\);return [\w$]+\(\1,[\w$]+\([\w$]+,\{asset:([\w$]+),assets:[\w$]+,get autoplay\(\)\{/g)]
    .filter(match => match[2] === template?.[1])
  if (gallery.length !== 1 || player.length !== 1) {
    throw new Error('The santAI video path or player could not be identified.')
  }

  const [galleryItem, file, galleryPath] = gallery[0]
  const [render, container] = player[0]
  // Keep the catalog ID stable so existing view counts carry over.
  const videoPath = `path:${galleryPath}(${file}==="${originalSantaiClip}.mp4"?"${squareSantaiClip}.mp4":${file})`
  const squareFrame = `${container}.style.aspectRatio="1";`
  return source
    .replace(galleryItem, () => galleryItem.replace(`path:${galleryPath}(${file})`, videoPath))
    .replace(`poster:"${originalSantaiClip}.jpg"`, `poster:"${squareSantaiClip}.jpg"`)
    .replace(render, () => render.replace(';return ', `;${squareFrame}return `))
}

function renderCalendarAgenda(effect, today, selected, archive, events, copy) {
  const root = document.createElement('div')
  const formatter = new Intl.DateTimeFormat(document.documentElement.lang || 'ru', {
    day: 'numeric', month: 'long', year: 'numeric'
  })
  const dateKey = date => [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-')
  const prettyDate = date => formatter.format(new Date(date + 'T12:00:00'))
  const todayKey = dateKey(today)
  const upcoming = events.filter(event => event.date >= todayKey)
    .sort((first, second) => first.date.localeCompare(second.date))
  const past = events.filter(event => event.date < todayKey)
    .sort((first, second) => second.date.localeCompare(first.date))

  function element(tag, className, value) {
    const node = document.createElement(tag)
    node.className = className
    if (value) node.textContent = value
    return node
  }

  function heading(label) {
    const bar = element('h2', 'border-y border-[#bac4d0] bg-[#d4dde7] px-3 py-1.5 text-[13px] font-bold text-[#36526e]', label)
    bar.style.margin = '0'
    return bar
  }

  function actionLabel(address) {
    const link = new URL(address, location.href)
    switch (link.hostname) {
      case 'launchsquare.co':
        return link.pathname.includes('/launch/')
          ? copy('Страница конкурса', 'Open contest page')
          : copy('Открыть на LaunchSquare', 'Open on LaunchSquare')
      case 'vc.ru': return copy('Читать на vc.ru', 'Read on vc.ru')
      case 'lonewulfstudio.com': return copy('Открыть витрину', 'Open showcase')
      case 'codeandcreateaward.com': return copy('Сайт премии', 'Open award website')
      default: return copy('Открыть ссылку', 'Open link')
    }
  }

  function eventCard(event, showDate) {
    const article = element('article', 'border-b border-[#cbd3de] bg-[#f8fafc] px-3 py-2 text-[13px] text-[#263646]')
    if (showDate) {
      const time = element('time', 'block text-xs text-[#4d6580]', prettyDate(event.date))
      time.dateTime = event.date
      article.append(time)
    }
    const title = element('h3', 'text-sm font-bold text-[#172e44]', event.title)
    title.style.margin = '0'
    const description = element('p', 'mt-0.5 leading-snug', event.summary)
    const link = element('a', 'mt-1 inline-block font-medium text-[#315e8c] underline-offset-2 hover:underline', actionLabel(event.url))
    link.href = event.url
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    article.append(title, description, link)
    return article
  }

  function note(label) {
    return element('p', 'p-4 text-center text-sm text-[#525f6e]', label)
  }

  effect(() => {
    const day = selected()
    if (archive()) {
      root.replaceChildren(
        heading(copy('Предстоящие', 'Upcoming')),
        ...(upcoming.length
          ? upcoming.map(event => eventCard(event, true))
          : [note(copy('Предстоящих событий пока нет.', 'No upcoming events yet.'))]),
        heading(copy('Прошедшие', 'Past events')),
        ...(past.length
          ? past.map(event => eventCard(event, true))
          : [note(copy('Прошедших событий пока нет.', 'No past events yet.'))])
      )
      return
    }

    const matches = events.filter(event => event.date === dateKey(day))
    const dateHeading = heading(formatter.format(day))
    if (matches.length) {
      root.replaceChildren(dateHeading, ...matches.map(event => eventCard(event, false)))
      return
    }

    const suggestion = upcoming[0] ?? past[0]
    const empty = note(copy('На эту дату анонсов нет.', 'No announcements for this date.'))
    root.replaceChildren(dateHeading, empty)
    if (suggestion) {
      root.append(
        heading(upcoming.length
          ? copy('Ближайшее событие', 'Next event')
          : copy('Последнее событие', 'Most recent event')),
        eventCard(suggestion, true)
      )
    }
  })
  return root
}

function installCalendarAgenda(source) {
  const title = '("Календарь zexeAI","zexeAI Calendar")'
  const titleAt = source.indexOf(title)
  if (titleAt < 0 || source.includes('function renderCalendarAgenda(')) return source

  const state = source.slice(titleAt - 600, titleAt).match(
    /const ([\w$]+)=[\w$]+\(new Date\),\[([\w$]+),[\w$]+\]=[\w$]+\(\1\),\[([\w$]+),[\w$]+\]=[\w$]+\(!1\),[\w$]+=\(\)=>\3\(\)\?([\w$]+):/
  )
  const before = 'class:"h-full w-full",get children(){return'
  const start = source.indexOf(before + '[', titleAt) + before.length
  const end = source.indexOf(']}})),', start)
  const effect = source.slice(end, end + 850).match(
    /([\w$]+)\([\w$]+=>\{var [\w$]+=([\w$]+)\("Календарь анонсов","Announcements calendar"\)/
  )
  if (!state || start < titleAt || end < start || end - start > 3000 || !effect ||
      !source.slice(start, end).includes('На эту дату анонсов нет.')) {
    throw new Error('The existing calendar agenda could not be identified.')
  }
  const [, today, selected, archive, events] = state
  const [, renderEffect, copy] = effect
  const newAgenda = `(${renderCalendarAgenda.toString()})(${renderEffect},${today},${selected},${archive},${events},${copy})`
  return source.slice(0, start) + newAgenda + source.slice(end + 1)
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

export function installSantaiMirrorUpdates(client) {
  const gallery = join(client, 'zexeai', 'gallery')
  for (const extension of ['mp4', 'jpg']) {
    const name = squareSantaiClip + '.' + extension
    copyFileSync(new URL('./' + name, import.meta.url), join(gallery, name))
  }
  transformPhoneModules(client, source => installCalendarAgenda(useSquareSantaiVideo(restoreHomeUnlock(source))))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  installSantaiMirrorUpdates(resolve(process.argv[2]))
}
