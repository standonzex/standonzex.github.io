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

const milestones = [
  {
    "date": "2026-12-04",
    "kind": "press",
    "title": [
      "santAI на DTF",
      "santAI on DTF"
    ],
    "summary": [
      "В разделе «Инди» вышел пост о Тайном Санте с анонимными вопросами к получателю подарка.",
      "DTF’s Indie section published a post about Secret Santa and anonymous questions for gift recipients."
    ],
    "links": [
      {
        "url": "https://dtf.ru/indie/5453634-taynyy-santa-v-telegram-s-anonimnymi-voprosami",
        "label": [
          "Открыть пост на DTF",
          "Read the DTF post"
        ]
      }
    ]
  },
  {
    "date": "2026-12-04",
    "kind": "press",
    "title": [
      "agAIn на DTF",
      "agAIn on DTF"
    ],
    "summary": [
      "В разделе «Софт» вышел пост о резервном копировании и повторной публикации постов в Telegram.",
      "DTF’s Software section published a post about backing up and republishing Telegram posts."
    ],
    "links": [
      {
        "url": "https://dtf.ru/software/5453638-rezervnoe-kopirovanie-postov-v-telegram-s-pomoshchyu-again",
        "label": [
          "Открыть пост на DTF",
          "Read the DTF post"
        ]
      }
    ]
  },
  {
    "date": "2026-12-04",
    "kind": "submission",
    "title": [
      "Заявка PULP в just1more",
      "PULP submitted to just1more"
    ],
    "summary": [
      "Каталог just1more подтвердил получение браузерной демоверсии PULP на проверку.",
      "just1more confirmed receipt of the PULP browser demo for review."
    ],
    "links": []
  },
  {
    "date": "2026-12-04",
    "kind": "submission",
    "title": [
      "Заявка PULP в Rando.gg",
      "PULP submitted to Rando.gg"
    ],
    "summary": [
      "Каталог Rando.gg поставил демоверсию PULP в очередь на проверку.",
      "Rando.gg queued the PULP demo for review."
    ],
    "links": []
  },
  {
    "date": "2026-12-03",
    "kind": "listing",
    "title": [
      "santAI на LaunchSquare",
      "santAI on LaunchSquare"
    ],
    "summary": [
      "На платформе вышла карточка santAI в раунде Launch and Win.",
      "The santAI listing went live in the Launch and Win round."
    ],
    "links": [
      {
        "url": "https://launchsquare.co/product/santai/launch/01a23523-3f24-7251-971b-a1ffc5c9b2a9",
        "label": [
          "Открыть LaunchSquare",
          "Open LaunchSquare"
        ]
      }
    ]
  },
  {
    "date": "2026-12-03",
    "kind": "press",
    "title": [
      "santAI на vc.ru и PULP на DTF",
      "santAI on vc.ru and PULP on DTF"
    ],
    "summary": [
      "В «Трибуне» вышел рассказ о Тайном Санте, а в разделе «Инди» на DTF — о демо PULP.",
      "Posts about the Secret Santa app and the PULP demo went live on vc.ru and DTF."
    ],
    "links": [
      {
        "url": "https://vc.ru/tribuna/3294722-santai-mini-prilozhenie-dlya-taynogo-santy-v-telegram",
        "label": [
          "santAI на vc.ru",
          "santAI on vc.ru"
        ]
      },
      {
        "url": "https://dtf.ru/indie/5451952-pulp-igra-v-telegram-dlya-sozdaniya-figurok-iz-novostey",
        "label": [
          "PULP на DTF",
          "PULP on DTF"
        ]
      }
    ]
  },
  {
    "date": "2026-12-03",
    "kind": "listing",
    "title": [
      "Девять карточек в каталогах",
      "Nine directory listings"
    ],
    "summary": [
      "К этой дате santAI, agAIn и PULP уже появились в TechTools, TeleSeeker и TelegramDir.",
      "By this date, santAI, agAIn and PULP were listed on TechTools, TeleSeeker and TelegramDir."
    ],
    "links": [
      {
        "url": "https://t.me/zexeAI/76",
        "label": [
          "Пост со ссылками на каталоги",
          "See the listings in Telegram"
        ]
      }
    ]
  },
  {
    "date": "2026-12-03",
    "kind": "submission",
    "title": [
      "Code & Create Award и Players Beacon",
      "Code & Create Award and Players Beacon"
    ],
    "summary": [
      "Объявили о подаче santAI, agAIn и PULP на Code & Create Award и заявке PULP на показ Players Beacon.",
      "Announced the three Code & Create Award entries and the PULP submission to Players Beacon."
    ],
    "links": [
      {
        "url": "https://t.me/zexeAI/76",
        "label": [
          "Пост о заявках",
          "Read the submission update"
        ]
      }
    ]
  },
  {
    "date": "2026-12-03",
    "kind": "listing",
    "title": [
      "agAIn в каталоге Talira",
      "agAIn listed on Talira"
    ],
    "summary": [
      "В разделе Telegram-инструментов Talira появилась карточка agAIn.",
      "A public listing for agAIn went live in Talira’s Telegram tools directory."
    ],
    "links": [
      {
        "url": "https://talira.ai/ecosystems/telegram#ext-z7hp2xtt",
        "label": [
          "Открыть карточку agAIn",
          "Open the agAIn listing"
        ]
      }
    ]
  },
  {
    "date": "2026-12-02",
    "kind": "submission",
    "title": [
      "PULP · Indie Showcase",
      "PULP · Indie Showcase"
    ],
    "summary": [
      "Отправили трейлер на витрину Lone Wulf Studio. Организаторы подтвердили получение заявки.",
      "Submitted the PULP trailer to Lone Wulf Studio. The organizers confirmed receipt."
    ],
    "links": [
      {
        "url": "https://t.me/zexeAI/76",
        "label": [
          "Пост о заявках",
          "Read the submission update"
        ]
      }
    ]
  },
  {
    "date": "2026-12-01",
    "kind": "launch",
    "title": [
      "Открыли santAI",
      "santAI went live"
    ],
    "summary": [
      "Опубликовали ссылку на Тайного Санту. Стало можно создать игру и пригласить свою компанию.",
      "The Secret Santa app opened to the public. Players could create a game and invite their group."
    ],
    "links": [
      {
        "url": "https://t.me/SECRETsantai_bot",
        "label": [
          "Запустить santAI",
          "Launch santAI"
        ]
      },
      {
        "url": "https://t.me/zexeAI/73",
        "label": [
          "Пост о запуске",
          "Launch announcement"
        ]
      }
    ]
  },
  {
    "date": "2026-11-20",
    "kind": "launch",
    "title": [
      "Открыли тестовую версию PULP",
      "PULP public test opened"
    ],
    "summary": [
      "Стало можно попробовать игру в Telegram и превратить новость в бумажную фигурку.",
      "The Telegram test build let visitors turn a news story into a paper figurine."
    ],
    "links": [
      {
        "url": "https://t.me/PULPnews_bot",
        "label": [
          "Попробовать PULP",
          "Try PULP"
        ]
      },
      {
        "url": "https://t.me/zexeAI/68",
        "label": [
          "Пост о тестовой версии",
          "Public test announcement"
        ]
      }
    ]
  },
  {
    "date": "2026-11-19",
    "kind": "launch",
    "title": [
      "Вышел бот agAIn",
      "The agAIn bot went live"
    ],
    "summary": [
      "Открыли бота для резервного копирования Telegram-каналов и повторной публикации сохранённых постов.",
      "The bot for backing up Telegram channels and republishing saved posts opened to the public."
    ],
    "links": [
      {
        "url": "https://t.me/agAIn_app",
        "label": [
          "Запустить agAIn",
          "Launch agAIn"
        ]
      },
      {
        "url": "https://t.me/zexeAI/64",
        "label": [
          "Пост о запуске",
          "Launch announcement"
        ]
      }
    ]
  },
  {
    "date": "2026-11-19",
    "kind": "submission",
    "title": [
      "Заявка на Designers × AI",
      "Designers × AI submission"
    ],
    "summary": [
      "Отправили команде Telegram отдельный прототип восстановления удалённого поста на прежнее место.",
      "Submitted a separate prototype for restoring a deleted post to its original place to the Telegram team."
    ],
    "links": [
      {
        "url": "https://t.me/zexeAI/65",
        "label": [
          "Пост о прототипе",
          "Read about the prototype"
        ]
      }
    ]
  }
]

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

  const categories = {
    launch: copy('Запуск', 'Launch'),
    submission: copy('Заявка', 'Submission'),
    listing: copy('Размещение', 'Listing'),
    press: copy('Публикация', 'Publication')
  }

  function eventCard(event, showDate) {
    const article = element('article', 'border-b border-[#cbd3de] bg-[#f8fafc] px-3 py-2 text-[13px] text-[#263646]')
    const meta = element('p', 'block text-xs text-[#4d6580]')
    if (showDate) {
      const time = element('time', '', prettyDate(event.date))
      time.dateTime = event.date
      meta.append(time, ' · ')
    }
    meta.append(categories[event.kind])
    const title = element('h3', 'text-sm font-bold text-[#172e44]', event.title)
    title.style.margin = '0'
    const description = element('p', 'mt-0.5 leading-snug', event.summary)
    const actions = element('div', 'flex flex-wrap')
    actions.style.columnGap = '14px'
    for (const action of event.links) {
      const link = element('a', 'mt-1 inline-block font-medium text-[#315e8c] underline-offset-2 hover:underline', action.label)
      link.href = action.url
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      actions.append(link)
    }
    article.append(meta, title, description, actions)
    return article
  }

  function note(label) {
    return element('p', 'p-4 text-center text-sm text-[#525f6e]', label)
  }

  effect(() => {
    const day = selected()
    if (archive()) {
      root.replaceChildren(
        ...(upcoming.length
          ? [heading(copy('Предстоящие', 'Upcoming')), ...upcoming.map(event => eventCard(event, true))]
          : []),
        ...(past.length
          ? [heading(copy('Хронология проектов', 'Project milestones')), ...past.map(event => eventCard(event, true))]
          : []),
        ...(!upcoming.length && !past.length ? [note(copy('Вех пока нет.', 'No milestones yet.'))] : [])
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
    const empty = note(copy('На эту дату событий нет.', 'No milestones for this date.'))
    root.replaceChildren(dateHeading, empty)
    if (suggestion) {
      root.append(
        heading(upcoming.length
          ? copy('Ближайшее событие', 'Next event')
          : copy('Последняя веха', 'Latest milestone')),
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
  const listPrefix = `,${events}=[{date:"`
  const listDeclaration = source.lastIndexOf(listPrefix, titleAt)
  const weekdays = source.slice(listDeclaration, titleAt).match(
    /\],[\w$]+=[\w$]+\?\["Sun","Mon","Tue","Wed","Thu","Fri","Sat"\]/
  )
  if (listDeclaration < 0 || !weekdays) throw new Error('The published calendar event list could not be identified.')
  const listStart = listDeclaration + listPrefix.indexOf('[')
  const listEnd = listDeclaration + weekdays.index + 1

  const data = `${JSON.stringify(milestones)}.map(entry=>({date:entry.date,kind:entry.kind,title:${copy}(...entry.title),summary:${copy}(...entry.summary),links:entry.links.map(link=>({url:link.url,label:${copy}(...link.label)}))}))`
  const originalStart = source.slice(0, listStart) + data + source.slice(listEnd, start)
  const controls = source.slice(end + 1).replace(`${copy}("Все анонсы","All announcements")`, `${copy}("Все вехи","All milestones")`)
  return originalStart + newAgenda + controls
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
