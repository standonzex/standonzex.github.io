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

const mirrorCopyEdits = [
  [
    'Сюда я добавляю даты запусков, конкурсов и других событий. Их можно смотреть по дням или одним списком во «Всех анонсах».',
    'Запуски, конкурсные заявки, результаты и публикации. Нажми на дату или открой «Все вехи», чтобы посмотреть хронологию.'
  ],
  [
    'I keep track of launches, contests, and other events here. Browse by day or see everything under All announcements.',
    'Launches, contest submissions, results, and publications. Pick a date or open All milestones to see the timeline.'
  ],
  [
    'Если у тебя есть идея для проекта или ты заметила ошибку на сайте, напиши мне через «Сообщения».',
    'В «Сообщениях» можно предложить идею или сообщить об ошибке в любом из трёх проектов или на сайте. Ник в Telegram оставляй, если хочешь получить ответ.'
  ],
  [
    'Send me a message if you have an idea for a project or spot a bug on the site.',
    'Use Messages to suggest an idea or report a bug in any of the three projects or on the site. Leave your Telegram username if you would like a reply.'
  ],
  [
    'Я сделала santAI для друзей, которые говорят на разных языках. В демо можно открыть тайный чат и попробовать перевести анонимный вопрос.',
    'Тайный Санта в Telegram с интерфейсом на 18 языках. В демо можно ответить на анонимный вопрос и увидеть перевод с русского на английский.'
  ],
  [
    'I made santAI for friends who speak different languages. In the demo, open the Secret Santa chat and try translating an anonymous question.',
    'Secret Santa in Telegram with an interface in 18 languages. In the demo, reply to an anonymous question and see the Russian-to-English translation.'
  ],
  [
    'Я сделала agAIn после того, как случайно удалила пост. В демо можно создать резерв канала и восстановить удалённую фотографию.',
    'В демо можно создать резерв канала и восстановить фото. Бот помогает вернуть заранее сохранённую публикацию. Копия появится в канале как новый пост.'
  ],
  [
    'I made agAIn after accidentally deleting a post. In the demo, back up a channel and recover a deleted photo.',
    'In the demo, back up a channel and recover a photo. The bot helps recover posts already in the backup by publishing a new copy to the channel.'
  ],
  [
    'Я придумала PULP, чтобы из новости можно было сделать что-то своё. В демо можно отправить газету в шредер и получить чек.',
    'На сайте можно пропустить газету через шредер и забрать чек. В игре в Telegram из бумажной массы можно слепить фигурку.'
  ],
  [
    'I made PULP so you can turn the news into something of your own. In the demo, feed a newspaper into the shredder and get a receipt.',
    'On the site, feed a newspaper into the shredder and collect a receipt. In the Telegram game, you can sculpt a figurine from the paper pulp.'
  ],
  [
    'Здесь я собрала ролики о своих проектах. Можно посмотреть, как устроены тайный Санта, восстановление постов и шредер в PULP.',
    'Ролики о santAI, agAIn и PULP, а также отдельная конкурсная работа для Telegram о восстановлении удалённых постов.'
  ],
  [
    'I collected short videos about my projects here. See how Secret Santa, post recovery, and the PULP shredder work.',
    'Videos about santAI, agAIn, and PULP, plus a separate Telegram contest entry about recovering deleted posts.'
  ],
  [
    'Я Анастасия. Здесь рассказываю, как придумываю, рисую и собираю свои проекты. Отсюда можно открыть демо или написать мне.',
    'Я Анастасия, дизайнер и разработчик. Здесь рассказываю, какие задачи решают мои проекты и что я в них сделала. Можно открыть демо или обсудить свой проект.'
  ],
  [
    'I’m Anastasia. Here’s how I come up with, design, and build my projects. You can try a demo or get in touch from my profile.',
    'I’m Anastasia, a designer and developer. See what problems my projects solve and what I built. You can open a demo or discuss your own project.'
  ],
  [
    'В почте можно почитать примеры переписки со мной. Общие вопросы лежат отдельно, а у PULP, agAIn и santAI есть свои папки с письмами.',
    'Здесь я отвечаю на вопросы о себе, сайте и проектах. Можно задать свой вопрос прямо в Mail.'
  ],
  [
    'Read sample exchanges with me. There’s a folder for general questions and one each for PULP, agAIn, and santAI.',
    'Find answers about me, the site, and my projects. You can ask your own question in Mail.'
  ],
  [
    'Здесь можно записать голосовой отзыв. В списке записей можно послушать опубликованные отзывы.',
    'Длительность новой записи — до 30 секунд. После «Стоп» его услышат другие посетители. Нажми на три точки, чтобы открыть список записей.'
  ],
  [
    'Record a voice review here. Open the recordings list to listen to published reviews.',
    'Record a new voice review of up to 30 seconds. Stop publishes it for other visitors. Tap the three dots to open the recordings.'
  ],
  ['Голосовой отзыв · до 30 секунд', 'Новая запись · до 30 секунд'],
  ['Voice review · up to 30 seconds', 'New recording · up to 30 seconds'],
  [
    `santAI · игра на двух языках

Я сделала santAI для друзей, которые говорят на разных языках. Участник может анонимно задать вопрос получателю, а бот переведёт вопрос и ответ между русским и английским.`,
    `santAI · 18 языков

В одной игре могут участвовать друзья из разных стран, и каждый выбирает язык интерфейса. На сайте я показала, как анонимный ответ о подарке переводится с русского на английский.`
  ],
  [
    `santAI · a bilingual game

I made santAI for friends who speak different languages. A player can ask their gift recipient a question anonymously, and the bot translates the question and answer between Russian and English.`,
    `santAI · 18 languages

Friends in different countries can join one game and choose their own interface language. The site demo shows an anonymous reply about a gift being translated from Russian into English.`
  ],
  [
    'Бот сохраняет новые посты в отдельном приватном канале. Когда нужен удалённый пост, сохранённую копию можно опубликовать заново. Попробовать восстановление на примере можно командой /demo.',
    'Бот сохраняет новые посты в отдельном приватном канале. Если удалённый пост успел попасть в резерв, его копию можно заново опубликовать. В веб-демо можно попробовать это на фотографии.'
  ],
  [
    'The bot saves new posts in a separate private channel. If you need a deleted post, you can republish the saved copy. Use /demo to try a sample recovery.',
    'The bot saves new posts in a separate private channel. If a deleted post made it into the backup, you can republish a copy. Try recovering a photo in the web demo.'
  ],
  [
    'Выбираешь новость, измельчаешь лист и превращаешь бумажную массу в фигурку. Фигурку можно раскрасить и поставить на свою полку.',
    'В веб-демо можно пропустить газету через шредер и забрать чек. В игре в Telegram из бумажной массы можно слепить фигурку, раскрасить и поставить на свою полку.'
  ],
  [
    'Pick a news story, shred the page, and turn the paper pulp into a figurine. You can paint it and put it on your shelf.',
    'In the web demo you can shred a newspaper and collect a receipt. In the Telegram game, sculpt a figurine from the paper pulp, paint it, and put it on your shelf.'
  ],
  ['Тайный Санта на двух языках', 'Можно играть на разных языках?'],
  ['Secret Santa in two languages', 'Can we play in different languages?'],
  [
    'Да, одной игры хватит на всех. В santAI есть русский и английский, а анонимный вопрос своему получателю можно перевести прямо в боте. Я как раз делала это для компании друзей, которые говорят на разных языках.',
    'Да, одной игры хватит на всех. В santAI каждый выбирает свой язык из 18. В демо на сайте можно увидеть, как анонимный ответ о подарке переводится с русского на английский.'
  ],
  [
    'Yes, everyone can join the same game. santAI supports Russian and English, and the bot can translate an anonymous question for your gift recipient. I built it for groups like yours.',
    'Yes, everyone can join the same game and choose their own interface language from 18 options. The site demo shows how an anonymous reply about a gift is translated from Russian into English.'
  ],
  [
    'Да, напиши мне в личку канала zexeAI. Расскажи в паре предложений, что игрок делает в игре и что тебе в этой идее самой нравится.',
    'На главной открой «Сообщения», затем «Идеи для zexeAI». Расскажи в паре предложений, что игрок делает и что тебе нравится в этой идее.'
  ],
  [
    'Yes, send a direct message to the zexeAI channel. Tell me in a couple of sentences what the player does and what you like about the idea.',
    'Open Messages on the home screen, then choose Ideas for zexeAI. In a couple of sentences, tell me what the player does and what you like about the idea.'
  ],
  [
    ',link:{href:Ki.contact,label:N("Написать в Telegram","Message on Telegram")}}];',
    '}];'
  ],
  [
    'Собрала игру в Telegram с жеребьёвкой, списками желаний и анонимными вопросами с переводом. В демо можно пройти такую переписку.',
    'Собрала игру в Telegram с жеребьёвкой, списками желаний и интерфейсом на 18 языках. В веб-демо можно пройти анонимную переписку с переводом с русского на английский.'
  ],
  [
    'I built a Telegram game with a gift draw, wish lists, and translated anonymous messages. The demo lets you try a conversation.',
    'I built a Telegram game with a gift draw, wish lists, and an interface in 18 languages. The web demo lets you try an anonymous conversation with Russian-to-English translation.'
  ],
  [
    'Жеребьёвка в Telegram, вишлисты и анонимные вопросы с переводом между русским и английским.',
    'Тайный Санта в Telegram с жеребьёвкой, вишлистами и интерфейсом на 18 языках. В веб-демо показан анонимный диалог с переводом с русского на английский.'
  ],
  [
    'A gift draw, wish lists, and anonymous questions with Russian–English translation in Telegram.',
    'Secret Santa in Telegram with a gift draw, wish lists, and an interface in 18 languages. The web demo shows an anonymous exchange translated from Russian into English.'
  ],
  [
    'Демонстрация восстановления публикаций в Telegram.',
    'Отдельная конкурсная работа для Telegram Designers × AI. В прототипе удалённый пост возвращается на прежнее место в канале.'
  ],
  [
    'A demo of how to recover Telegram posts.',
    'A separate entry for Telegram Designers × AI. The prototype restores a deleted post to its original place in the channel.'
  ],
  [
    'um=e=>or(e)?"zexeai.com":e',
    'um=e=>or(e)?window.location.host:e'
  ],

]

const annotatedVideos = {
  'again-photo-restore.mp4': [
    'В ролике показано, как найти в резерве сохранённую фотографию и опубликовать её заново.',
    'See how to find a saved photo in the backup and publish it again.'
  ],
  'again-channel-backup.mp4': [
    'В ролике показано, как выбрать историю канала для резервного копирования.',
    'See how to choose which channel history to back up.'
  ]
}

function addAgAInVideoDescriptions(source) {
  for (const [file, description] of Object.entries(annotatedVideos)) {
    const marker = 'file:"' + file + '",caption:'
    const start = source.indexOf(marker)
    const end = source.indexOf('}', start)
    const item = source.slice(start, end)
    if (start < 0 || end < 0) throw new Error('Could not identify the video: ' + file)
    if (item.includes(',description:')) continue
    const translate = item.match(/,caption:([\w$]+)\(/)?.[1]
    if (!translate || !item.includes(',duration:')) throw new Error('Video caption or duration missing: ' + file)
    const updated = item.replace(',duration:', () => ',description:' + translate + '(' +
      description.map(text => JSON.stringify(text)).join(',') + '),duration:')
    source = source.slice(0, start) + updated + source.slice(end)
  }
  return source
}

const oldNoteContent = Object.fromEntries([
  ['zexeai-santai-notes', '', 'santAI · игра на двух языках'],
  ['zexeai-again-notes', 'agAIn · как работает резерв\n\n', 'Бот сохраняет новые посты в отдельном приватном канале.'],
  ['zexeai-pulp-notes', 'PULP · от новости к фигурке\n\n', 'Выбираешь новость, измельчаешь лист']
].map(([id, prefix, start]) => {
  const previous = mirrorCopyEdits.find(([text]) => text.startsWith(start))[0]
  return [id, prefix + previous]
}))

function refreshUneditedNotes(saved, defaults, previous) {
  let changed = false
  const notes = saved.map(note => {
    if (typeof note.content !== 'string' || note.content !== previous[note.id]) return note
    const revised = defaults.find(entry => entry.id === note.id)
    if (!revised) return note
    changed = true
    return { ...note, content: revised.ru }
  })
  return changed ? notes : saved
}

function installNoteCopyMigration(source) {
  // Keep deletions, user edits and dates. Replace only the old built-in copy.
  if (source.includes('function refreshUneditedNotes(')) return source
  const initialization = source.match(/([\w$]+)=([\w$]+)\?\?([\w$]+)\(\),([\w$]+)=[\w$]+\.object\([\w$]+\),([\w$]+)=new Set\(\1\.map/)
  const defaults = source.match(/([\w$]+)=\[\{id:"zexeai-santai-notes"/)?.[1]
  if (!initialization || !defaults) throw new Error('Could not identify built-in Notes storage.')
  const [match, current, saved, create] = initialization
  const oldAssign = current + '=' + saved + '??' + create + '()'
  const migration = '(' + refreshUneditedNotes.toString() + ')(' +
    [saved, defaults, JSON.stringify(oldNoteContent)].join(',') + ')'
  const nextAssign = current + '=' + saved + '?' + migration + ':' + create + '()'
  const store = '(' + saved + '===void 0||!'
  if (source.split(store).length !== 2) throw new Error('Could not identify the Notes persistence check.')
  return source.replace(match, () => match.replace(oldAssign, () => nextAssign))
    .replace(store, '(' + saved + '!==' + current + '||!')
}

function updateMailAccountSubtitle(source) {
  const subtitle = /(\b[\w$]+\([\w$]+,\(\)=>[\w$]+\("Почта zexeAI","zexeAI Mail"\)\),[\w$]+\([\w$]+,\(\)=>[\w$]+\()"Общие вопросы","General questions"(\)\))/g
  const matches = [...source.matchAll(subtitle)]
  if (matches.length === 0 && source.includes('"Вопросы и ответы","Questions & Answers"')) return source
  if (matches.length !== 1) throw new Error('Could not identify the Mail account subtitle.')
  return source.replace(subtitle, (_, before, after) => before + '"Вопросы и ответы","Questions & Answers"' + after)
}

function createMailQuestion(root, english) {
  const copy = (ru, en) => english ? en : ru
  const ask = copy('Задать вопрос', 'Ask a question')
  const sendLabel = copy('Отправить', 'Send')
  const text = (tag, value, className) => {
    const node = document.createElement(tag)
    if (value) node.textContent = value
    if (className) node.className = className
    return node
  }
  if (!document.getElementById('zexe-mail-question-styles')) {
    const style = text('style', [
      '.mq-entry{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;padding:8px 14px;text-align:left;background:linear-gradient(#fff,#e8edf4);border-bottom:1px solid #a4b1c2;font-size:15px;font-weight:700;color:#254a7d;text-shadow:0 1px #fff}',
      '.mq-entry span{font-size:24px;line-height:1}',
      '.mail-threads{position:relative}',
      '.mq-composer{position:absolute;z-index:5;inset:20px 0 0;display:flex;flex-direction:column;background:#f6f8fb;color:#202a39;overflow:hidden}',
      '.mq-bar{display:grid;grid-template-columns:76px 1fr 86px;gap:4px;align-items:center;min-height:44px;padding:0 5px;background:linear-gradient(#b8c6d9,#859bb9 49%,#758bab 51%,#6880a1);border-block:1px solid #576b89;text-align:center;color:#fff;text-shadow:0 -1px #425772}',
      '.mq-bar h1{margin:0;font-size:18px;font-weight:700;overflow-wrap:anywhere}',
      '.mq-bar button{min-height:31px;padding:2px 4px;border:1px solid #475e80;border-radius:5px;background:linear-gradient(#a9b9d0,#778dad 48%,#6a81a4 50%,#5e769c);color:#fff;font-size:12px;font-weight:700;text-shadow:0 -1px #425772;box-shadow:inset 0 1px #ffffff77,0 1px #ffffff40}',
      '.mq-bar button[type=submit]{background:linear-gradient(#89abdf,#517abd 48%,#3e67ae 50%,#325898)}.mq-bar button:disabled{opacity:.65}',
      '.mq-form{display:flex;flex:1;flex-direction:column;min-height:0}.mq-body{overflow:auto;flex:1;background:#fff}',
      '.mq-line{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:43px;padding:7px 14px;border-bottom:1px solid #c9d0da;color:#4c5f79;font-size:14px}',
      '.mq-line strong{font-size:15px;color:#243244}.mq-line input{width:52%;min-width:5rem;text-align:right;color:#213349;border:0;background:#fff;padding:4px;font-size:16px}',
      '.mq-line select{max-width:55%;background:#fff;color:#234570;border:1px solid #b7c4d6;border-radius:4px;padding:4px 6px;font-size:16px}',
      '.mq-optin{display:flex;gap:8px;align-items:center;min-height:42px;margin:0 14px;font-size:14px;line-height:1.35;color:#273a54}',
      '.mq-optin input{width:17px;height:17px;flex:none;accent-color:#4778b9}',
      '.mq-message{display:block;padding:11px 14px 0;color:#435771;font-size:14px;font-weight:700}',
      '.mq-message textarea{display:block;width:100%;min-height:114px;resize:vertical;margin-top:6px;border:1px solid #b7c4d6;border-radius:4px;padding:8px;color:#182538;background:#fff;font-size:16px;line-height:1.45}',
      '.mq-note,.mq-status{margin:9px 14px;font-size:13px;line-height:1.45;color:#4a5d76}.mq-status[data-error=true]{color:#922e32}.mq-status[data-success=true]{color:#28704e;font-weight:700}',
      '.mq-composer [hidden]{display:none!important}',
      '.mq-composer :focus-visible,.mq-entry:focus-visible{outline:2px solid #376db4;outline-offset:-2px}'
    ].join('\n'))
    style.id = 'zexe-mail-question-styles'
    document.head.append(style)
  }
  let composer
  let openingButton
  let returnToCaller
  let covered = []
  let sending = false
  let sent = false
  let attempt

  function build() {
    const panel = text('section', '', 'mq-composer')
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-modal', 'true')
    panel.setAttribute('aria-label', ask)
    const form = text('form', '', 'mq-form')
    const bar = text('header', '', 'mq-bar')
    const close = text('button', copy('Отмена', 'Cancel'))
    close.type = 'button'
    const title = text('h1', ask)
    const send = text('button', sendLabel)
    send.type = 'submit'
    bar.append(close, title, send)

    const body = text('div', '', 'mq-body')
    const recipient = text('p', '', 'mq-line')
    recipient.append(text('span', copy('Кому', 'To')), text('strong', copy('Анастасии', 'Anastasia')))
    const contactRow = text('label', '', 'mq-line')
    const contact = text('input')
    Object.assign(contact, { type: 'text', name: 'telegram', placeholder: '@username', maxLength: 33, autocomplete: 'off', spellcheck: false })
    contact.setAttribute('autocapitalize', 'none')
    contactRow.append(text('span', copy('Telegram · по желанию', 'Telegram · optional')), contact)
    const topicRow = text('label', '', 'mq-line')
    const topic = text('select')
    topic.name = 'topic'
    for (const [value, label] of [['', copy('Общий вопрос', 'General question')], ['santai', 'santAI'], ['again', 'agAIn'], ['pulp', 'PULP']]) {
      const option = text('option', label)
      option.value = value
      topic.append(option)
    }
    topicRow.append(text('span', copy('Тема', 'Topic')), topic)
    const messageRow = text('label', '', 'mq-message')
    const message = text('textarea')
    Object.assign(message, { name: 'message', required: true, maxLength: 1000, rows: 5 })
    messageRow.append(text('span', copy('Твой вопрос', 'Your question')), message)
    const hint = text('p', copy('Оставь свой @ник для личного ответа в Telegram.', 'Leave your @username for a private reply on Telegram.'), 'mq-note')
    const permissionRow = text('label', '', 'mq-optin')
    const permission = text('input')
    permission.type = 'checkbox'
    permission.name = 'allowPublic'
    permissionRow.append(permission, text('span', copy('Разрешаю показать вопрос и ответ в Mail', 'Allow my question and reply to appear in Mail')))
    const nameRow = text('label', '', 'mq-line')
    const name = text('input')
    Object.assign(name, { type: 'text', name: 'publicName', maxLength: 32, placeholder: copy('Гость', 'Guest'), autocomplete: 'off' })
    nameRow.append(text('span', copy('Имя для Mail · по желанию', 'Name in Mail · optional')), name)
    const showName = () => { nameRow.hidden = !permission.checked }
    permission.addEventListener('change', showName)
    showName()
    const status = text('p', '', 'mq-status')
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')
    body.append(recipient, topicRow, contactRow, messageRow, hint, permissionRow, nameRow, status)
    form.append(bar, body)
    panel.append(form)

    function dismiss() {
      if (sending) return
      panel.remove()
      for (const element of covered) element.inert = false
      covered = []
      if (sent) {
        sent = false
        attempt = undefined
        form.reset()
        recipient.hidden = topicRow.hidden = contactRow.hidden = messageRow.hidden = hint.hidden = permissionRow.hidden = false
        showName()
        close.textContent = copy('Отмена', 'Cancel')
        send.hidden = false
        status.textContent = ''
        delete status.dataset.error
        delete status.dataset.success
      }
      if (returnToCaller) {
        const goBack = returnToCaller
        returnToCaller = undefined
        goBack()
      } else if (openingButton?.isConnected) openingButton.focus()
    }
    close.addEventListener('click', dismiss)
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        dismiss()
      }
    })
    form.addEventListener('submit', async event => {
      event.preventDefault()
      if (sending || sent) return
      const question = message.value.trim()
      const telegram = contact.value.trim().replace(/^@/, '')
      delete status.dataset.success
      delete status.dataset.error
      if (!question || !/^[a-zA-Z0-9_]{0,32}$/.test(telegram)) {
        status.dataset.error = 'true'
        status.textContent = !question
          ? copy('Напиши свой вопрос.', 'Write your question.')
          : copy('Проверь @ник в Telegram или оставь поле пустым.', 'Check the Telegram @username or leave it blank.')
        return
      }

      const fields = {
        message: question, telegram, topic: topic.value, allowPublic: permission.checked,
        name: permission.checked ? name.value.trim() : ''
      }
      const payload = JSON.stringify(fields)
      if (attempt?.payload !== payload) attempt = {payload, id:crypto.randomUUID().replaceAll('-', '')}
      sending = true
      close.disabled = send.disabled = topic.disabled = contact.disabled = message.disabled = permission.disabled = name.disabled = true
      status.textContent = copy('Отправляем…', 'Sending…')
      try {
        const response = await fetch('https://zexeai-guestbook.stsxyx.workers.dev/mail/questions', {
          method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({id:attempt.id, ...fields}),
          signal: AbortSignal.timeout(12000)
        })
        if (!response.ok || (await response.json()).ok !== true) throw new Error('Not accepted')
        sent = true
        message.value = contact.value = name.value = ''
        recipient.hidden = topicRow.hidden = contactRow.hidden = messageRow.hidden = hint.hidden = permissionRow.hidden = nameRow.hidden = true
        send.hidden = true
        close.textContent = copy('Готово', 'Done')
        status.dataset.success = 'true'
        status.textContent = copy('Вопрос отправлен Анастасии.', 'Your question was sent to Anastasia.')
      } catch {
        status.dataset.error = 'true'
        status.textContent = copy('Вопрос пока не отправлен. Попробуй ещё раз.', 'Your question has not been sent yet. Please try again.')
      } finally {
        sending = false
        close.disabled = send.disabled = topic.disabled = contact.disabled = message.disabled = permission.disabled = name.disabled = false
        if (sent) close.focus()
      }
    })
    return {panel, close, topic, message}
  }

  function open(initialTopic = '', onClose) {
    composer ??= build()
    if (composer.panel.isConnected) return
    if (!composer.message.value) composer.topic.value = initialTopic
    openingButton = document.activeElement
    returnToCaller = onClose
    covered = [...root.children].filter(element => !element.inert)
    for (const element of covered) element.inert = true
    root.append(composer.panel)
    composer.close.focus()
  }

  function withAction(pane) {
    const entry = text('button', ask, 'mq-entry')
    entry.type = 'button'
    const chevron = text('span', '›')
    chevron.setAttribute('aria-hidden', 'true')
    entry.append(chevron)
    entry.addEventListener('click', () => open())
    pane.prepend(entry)
    return pane
  }

  return {open, withAction}
}

async function readPublishedMail(english) {
  const request = await fetch('https://zexeai-guestbook.stsxyx.workers.dev/mail/threads', {
    credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(7000)
  })
  if (!request.ok) throw new Error('The Mail feed could not be loaded.')
  const { letters } = await request.json()
  if (!Array.isArray(letters)) return []
  return letters.filter(letter => typeof letter.id === 'string' && typeof letter.question === 'string' &&
    typeof letter.answer === 'string' && letter.question.trim() && letter.answer.trim()
  ).map(letter => {
    const line = letter.question.trim().replace(/\s+/g, ' ')
    const subject = line.length > 76 ? line.slice(0, 75).trimEnd() + '…' : line
    return {
      id: letter.id, topic: letter.topic,
      sender: letter.sender?.trim() || (english ? 'Guest' : 'Гость'),
      subject, question: letter.question, answer: letter.answer
    }
  })
}

function installMailQuestion(source) {
  if (source.includes('function createMailQuestion(')) return source
  const folders = source.indexOf('mailFolders=(function buildMailFolders(')
  if (folders < 0) return source
  const end = source.indexOf('statusBarHeight:24,titleBarHeight:60,directionsBarHeight:', folders)
  if (end < 0) throw new Error('Could not identify the end of Mail.')
  let mail = source.slice(folders, end)
  const frame = mail.match(/var ([\w$]+)=[\w$]+\(\);return [\w$]+\(\1,[\w$]+\([\w$]+,\{style:"inApp"\}\)/)
  const action = 'mailFolders.list(setMailFolder)'
  const folderState = mail.match(/\[mailFolder,setMailFolder\]=([\w$]+)\(\),mailThreads=\(\)=>mailFolder\(\)\?\.threads\?\?\[\],/)
  const toolbar = /get detail\(\)\{return [\w$]+\(\)!==void 0\},get status\(\)\{return [\w$]+\("Почта zexeAI","zexeAI Mail"\)\}/
  if (!frame || !folderState || !mail.includes(action) || !toolbar.test(mail)) throw new Error('Could not connect the Mail composer.')
  const [entry, root] = frame
  mail = mail.replace(entry, () => entry.replace(
    ';return ', () => ';const mailQuestion=(' + createMailQuestion.toString() + ')(' + root + ',document.documentElement.lang==="en")' +
      ";if(e.initialWallMail)queueMicrotask(()=>{const entry=e.initialWallMail;if(!WALL_ROOT.isConnected)return;if(entry.mode===\"compose\"){mailQuestion.open(entry.topic,e.onReturnToWall);return}const folder=mailFolders.findByTopic(entry.topic);if(!folder)return;setMailFolder(folder);if(entry.id===\"sample-pulp\"){if(folder.threads[0])h(folder.threads[0]);return}refreshMailThreads().then(letters=>{const letter=letters.find(item=>item.id===entry.id);if(WALL_ROOT.isConnected&&letter)h(letter)})});return ".replaceAll('WALL_ROOT', root)
  ))
  const [oldState, signal] = folderState
  const publishedState = '[mailFolder,setMailFolder]=' + signal + '(),[publishedMail,setPublishedMail]=' + signal + '([]),' +
    'mailFolderTopic=()=>{const name=mailFolder()?.name.toLowerCase();return ["santai","again","pulp"].includes(name)?name:""},' +
    'refreshMailThreads=()=>(' + readPublishedMail.toString() + ')(document.documentElement.lang==="en").then(letters=>{setPublishedMail(letters);return letters}).catch(()=>[]),' +
    'openMailFolder=folder=>{setMailFolder(folder);refreshMailThreads()},' +
    'mailThreads=()=>mailFolder()?[...publishedMail().filter(letter=>letter.topic===mailFolderTopic()),...mailFolder().threads]:[],'
  mail = mail.replace(oldState, () => publishedState)
    .replace(action, () => 'mailQuestion.withAction(mailFolders.list(openMailFolder))')
    .replace(toolbar, original => original + ',onRefresh:refreshMailThreads,onCompose:()=>mailQuestion.open(mailFolderTopic())')
  const folderReturn = "return { title: copy('Папки', 'Mailboxes'), of: copy('из', 'of'), heading, list }"
  const previousBack = 'get back(){return a()?mailFolder()?.back:mailFolder()?mailFolders.title:void 0},get stepping(){return a()!==void 0},onBack:()=>a()?l(void 0):setMailFolder(void 0)'
  const previousInit = 'sz=e=>{const[t,i]=H(),[n,o]=H(!1),[a,l]=H(),[s,d]=H(new Set),'
  const prefix = source.slice(0, folders)
  if (!mail.includes(folderReturn) || !mail.includes(previousBack) || !prefix.endsWith(previousInit)) {
    throw new Error('Could not connect Mail to the Telegram wall.')
  }
  mail = mail
    .replace(folderReturn, () => folderReturn.slice(0, -2) + ', findByTopic: topic => folders.find(folder => folder.name.toLowerCase() === topic) }')
    .replace(previousBack, () => 'get back(){return e.initialWallMail?.mode==="thread"?"Telegram":a()?mailFolder()?.back:mailFolder()?mailFolders.title:void 0},get stepping(){return a()!==void 0},onBack:()=>e.initialWallMail?.mode==="thread"?e.onReturnToWall():a()?l(void 0):setMailFolder(void 0)')
  return prefix.slice(0, -previousInit.length) + previousInit.replace('H(!1)', 'H(Boolean(e.initialWallMail))') + mail + source.slice(end)
}

function renderTelegramWall(props, data, english, styleText) {
  const copy = (ru, en) => english ? en : ru
  const wallApi = 'https://zexeai-guestbook.stsxyx.workers.dev'
  const node = (tag, className, text) => {
    const element = document.createElement(tag)
    if (className) element.className = className
    if (text) element.textContent = text
    return element
  }
  const title = text => node('h2', 'tw-strip', text)
  const action = (text, handler, className = 'tw-link') => {
    const control = node('button', className, text)
    control.type = 'button'
    control.addEventListener('click', handler)
    return control
  }
  const link = (text, url, className = '') => {
    const anchor = node('a', className, text)
    anchor.href = url
    return anchor
  }
  const image = (src, alt = '') => {
    const img = node('img')
    img.src = src
    img.alt = alt
    img.draggable = false
    return img
  }
  if (!document.getElementById('zexeai-telegram-wall-css')) {
    const css = node('style', '', styleText)
    css.id = 'zexeai-telegram-wall-css'
    document.head.append(css)
  }
  const photoModal = node('dialog', 'tw-photo-dialog')
  const large = image(data.asset('ZexePortrait'), data.profileName)
  const closePhoto = action(copy('Закрыть', 'Close'), () => photoModal.close())
  photoModal.append(large, closePhoto)
  photoModal.addEventListener('click', event => {
    if (event.target === photoModal) photoModal.close()
  })
  function photoButton(src, alt, className) {
    const button = action('', () => {
      large.src = src
      large.alt = alt
      photoModal.showModal()
    }, className)
    button.setAttribute('aria-label', alt)
    button.append(image(src, alt))
    return button
  }
  function demoLink(project, label, className) {
    const anchor = link(label, (english ? '/en' : '') + '/projects/' + project + '/', className)
    anchor.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !props.onOpenProject) return
      event.preventDefault()
      props.onOpenProject(project)
    })
    return anchor
  }

  const page = node('div')
  const topline = node('header', 'tw-topline')
  topline.append(node('strong', '', 'zexeAI'), node('span', '', data.profile.handle))
  const container = node('div', 'tw-container')
  const profile = node('div', 'tw-profile')
  const avatar = node('div')
  const channel = link(copy('Открыть канал', 'Open channel'), data.profile.channel, 'tw-channel')
  channel.target = '_blank'
  channel.rel = 'noopener noreferrer'
  avatar.append(photoButton(data.asset('ZexePortrait'), data.profileName, 'tw-portrait'), channel)

  const identity = node('section', 'tw-identity')
  const photos = node('div', 'tw-photos')
  for (const photo of data.photos) photos.append(photoButton(photo.src, photo.alt))
  identity.append(node('h1', '', data.profileName), node('p', '', copy(data.profile.status, 'I build bots, games, and tools.')),
    title(copy('Фотографии', 'Photos')), photos)
  profile.append(avatar, identity)

  const columns = node('div', 'tw-columns')
  const projects = node('aside', 'tw-projects')
  projects.append(title(copy('Мои проекты', 'My projects')))
  for (const project of data.projects) {
    const row = demoLink(project.slug, project.name)
    row.prepend(image(data.asset(project.icon)))
    projects.append(row)
  }

  const wall = node('section', 'tw-wall')
  const post = node('article', 'tw-post')
  const byline = node('div', 'tw-byline')
  const author = node('div')
  const date = node('time', '', copy('20 ноября', 'November 20'))
  date.dateTime = '2026-11-20'
  author.append(node('strong', '', data.profileName), date)
  byline.append(image(data.asset('ZexePortrait')), author)
  const media = node('figure')
  media.append(image('/zexeai/pulp/pulp-workshop.webp', copy('Шредер «Моль» в веб-демо PULP', 'The Moth shredder in the PULP web demo')))
  const controls = node('div', 'tw-actions')
  const ask = action(copy('Задать вопрос', 'Ask a question'), () => props.onOpenMail({wallMail:true, mode:'compose', topic:'pulp'}))
  const error = node('p', 'tw-feedback')
  error.hidden = true
  let liked = false
  let count = null
  let visitor
  let sending = false
  try {
    visitor = localStorage.getItem('zexeai.wall.visitor')
    liked = localStorage.getItem('zexeai.wall.pulp-liked') === '1'
  } catch {}
  if (!/^[a-f0-9]{32}$/.test(visitor ?? '')) {
    visitor = crypto.randomUUID().replaceAll('-', '')
    try { localStorage.setItem('zexeai.wall.visitor', visitor) } catch {}
  }

  function redrawLike() {
    like.textContent = copy('Мне нравится', 'Like') + (count ? ' ' + count : '')
    like.setAttribute('aria-pressed', String(liked))
  }

  const like = action('', async () => {
    if (sending) return
    sending = true
    like.disabled = true
    error.hidden = true
    try {
      const result = await fetch(wallApi + '/wall/pulp-shredder/likes', {
        method:'POST', credentials:'omit', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({visitor, liked:!liked}), signal:AbortSignal.timeout(10000)
      })
      if (!result.ok) throw new Error('Could not save reaction')
      const state = await result.json()
      if (typeof state.liked !== 'boolean' || !Number.isSafeInteger(state.count)) throw new Error('Invalid reaction')
      liked = state.liked
      count = state.count
      try { localStorage.setItem('zexeai.wall.pulp-liked', liked ? '1' : '0') } catch {}
      redrawLike()
    } catch {
      error.textContent = copy('Не получилось сохранить отметку. Попробуй ещё раз.', 'Could not save your like. Try again.')
      error.hidden = false
    } finally {
      sending = false
      like.disabled = false
    }
  }, 'tw-link tw-like')
  redrawLike()
  fetch(wallApi + '/wall/pulp-shredder/likes', {credentials:'omit', cache:'no-store', signal:AbortSignal.timeout(6500)})
    .then(result => result.ok ? result.json() : null)
    .then(state => {
      if (count === null && !sending && Number.isSafeInteger(state?.count)) {
        count = state.count
        redrawLike()
      }
    }).catch(() => {})

  controls.append(ask, like)
  post.append(byline, node('h3', '', copy('Как работает шредер в PULP', 'How the PULP shredder works')),
    node('p', '', copy('Пропусти газету через шредер и забери чек.', 'Feed a newspaper into the shredder and collect your receipt.')), media,
    demoLink('pulp', copy('Попробовать демо ›', 'Try the demo ›'), 'tw-primary'), controls, error)

  const body = node('section', 'tw-conversation')
  function brief(text) {
    const compact = text.trim().replace(/\s+/g, ' ')
    return compact.length <= 155 ? compact : compact.slice(0, 152).trimEnd() + '…'
  }
  function showLetter(letter) {
    const question = node('div', 'tw-letter-part')
    const answer = node('div', 'tw-letter-part')
    question.append(node('strong', '', letter.sender || copy('Гость', 'Guest')), node('p', '', brief(letter.question)))
    answer.append(node('strong', '', data.profileName), node('p', '', brief(letter.answer)))
    const open = action(copy('Читать в Mail ›', 'Read in Mail ›'), () => {
      props.onOpenMail({wallMail:true, mode:'thread', topic:'pulp', id:letter.id})
    }, 'tw-link tw-read')
    body.replaceChildren(title(copy('Вопрос и ответ', 'Question and answer')), question, answer, open)
  }
  showLetter({id:'sample-pulp',sender:copy('Маша','Masha'),question:copy('Что печатает шредер?', 'What does the shredder print?'),
    answer:copy('Чек на память о новости, которую ты отправила в шредер.', 'A receipt to remember the news story you shredded.')})
  fetch(wallApi + '/mail/threads', {credentials:'omit', cache:'no-store', signal:AbortSignal.timeout(6500)})
    .then(result => result.ok ? result.json() : null)
    .then(feed => {
      const letter = feed?.letters?.find(item => item.topic === 'pulp' && typeof item.question === 'string' && typeof item.answer === 'string')
      if (letter) showLetter(letter)
    }).catch(() => {})
  post.append(body)
  wall.append(title(copy('Стена', 'Wall')), post)

  for (const project of data.projects.filter(item => item.slug !== 'pulp')) {
    const extra = node('article', 'tw-post tw-post-related')
    const heading = node('h3', 'tw-related-title')
    const story = english ? data.projectCopy[project.slug].story : project.story
    heading.append(image(data.asset(project.icon)), node('span', '', project.name))
    extra.append(heading, node('p', '', story), demoLink(project.slug, copy('Открыть демо ›', 'Open the demo ›')))
    wall.append(extra)
  }
  columns.append(projects, wall)
  container.append(profile, columns)
  page.append(topline, container, photoModal)
  return page
}

const telegramWallStyles = ".zexe-wall {\n  --wall-rule: #c4d2e1;\n  --wall-strip: #d3deec;\n  --wall-ink: #182a3e;\n  --wall-link: #285783;\n  --wall-quiet: #526378;\n  background: #fff;\n  color: var(--wall-ink);\n  font-family: Tahoma, Arial, Helvetica, sans-serif;\n  font-size: 13px;\n  line-height: 1.36;\n}\n.zexe-wall .tw-topline {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 8px;\n  min-height: 28px;\n  background: #d2dfed;\n  color: #263b51;\n  border-bottom: 1px solid #b4c5d8;\n  padding: 3px 12px;\n  font-size: 12px;\n}\n.zexe-wall .tw-topline strong {font-size: 14px; color: #203e60;}\n.zexe-wall .tw-container {max-width: 800px; margin: 0 auto; padding: 12px 8px 18px;}\n.zexe-wall .tw-profile {display:grid; grid-template-columns: minmax(0,30%) minmax(0,1fr); gap:7px; margin:0 3px 10px 3px;}\n.zexe-wall .tw-identity {min-width:0; padding:0 0 0 2px;}\n.zexe-wall .tw-identity h1 {font-size:21px; line-height:1.18; margin:0 0 5px; font-weight:700;}\n.zexe-wall .tw-identity p {font-size:13px; line-height:1.3; margin:0 0 7px; padding-bottom:8px; border-bottom:1px solid var(--wall-rule);}\n.zexe-wall .tw-profile .tw-portrait,.zexe-wall .tw-photos button {width:100%; aspect-ratio:1; border:1px solid #b9cada; padding:0; display:block; background:#edf3f9; overflow:hidden;}\n.zexe-wall .tw-profile .tw-portrait img,.zexe-wall .tw-photos img {width:100%; height:100%; object-fit:cover; display:block;}\n.zexe-wall .tw-channel {\n  margin-top:6px; display:block; min-height:27px; padding:5px 2px; border:1px solid #345677;\n  border-radius:1px; background:linear-gradient(#7596b5,#4b7398 50%,#3c6185);\n  color:#fff; text-align:center; text-shadow:0 -1px #385575; font-weight:700; font-size:12px;\n}\n.zexe-wall .tw-channel:hover {color:white; background:#416d96;}\n.zexe-wall .tw-strip {\n  padding:5px 7px; min-height:23px; margin:0; font-size:13px; line-height:1.2;\n  color:#284663; background:var(--wall-strip); font-weight:700; border-bottom:1px solid #becddd;\n}\n.zexe-wall .tw-photos {display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:3px; margin-top:6px;}\n.zexe-wall .tw-columns {display:grid; grid-template-columns:minmax(0,25.5%) minmax(0,1fr); gap:6px; align-items:start;}\n.zexe-wall .tw-projects .tw-strip {white-space:nowrap; font-size:clamp(10px,3.2vw,13px); letter-spacing:-.15px;}\n.zexe-wall .tw-projects {border:1px solid #c9d6e4; border-top:0;}\n.zexe-wall a,.zexe-wall .tw-link {color:var(--wall-link); text-decoration:none;}\n.zexe-wall a:hover,.zexe-wall .tw-link:hover {text-decoration:underline;}\n.zexe-wall .tw-projects > a {display:flex; align-items:center; gap:6px; padding:6px 4px; min-height:34px; font-size:12px; font-weight:700;}\n.zexe-wall .tw-projects img {width:25px;height:25px; flex:none;}\n.zexe-wall .tw-post {padding:8px 5px 8px; border-bottom:1px solid var(--wall-rule); min-width:0;}\n.zexe-wall .tw-byline {display:flex; align-items:center; gap:7px; margin:0 0 5px;}\n.zexe-wall .tw-byline img {width:37px; height:37px; object-fit:cover; border:1px solid #b9cada;}\n.zexe-wall .tw-byline strong {display:block; font-size:13px; color:#274c70;}\n.zexe-wall .tw-byline time {font-size:12px; color:var(--wall-quiet);}\n.zexe-wall .tw-post h3 {font-size:15px; line-height:1.21; margin:0 0 5px; font-weight:700;}\n.zexe-wall .tw-post p {margin:0 0 7px; font-size:12.5px;}\n.zexe-wall .tw-post figure {margin:0 0 4px; background:#252321; overflow:hidden;}\n.zexe-wall .tw-post figure img {width:100%; aspect-ratio:1.07; display:block; object-fit:cover; object-position:center; transform:scale(1.40); transform-origin:50% 42%;}\n.zexe-wall .tw-primary {display:inline-block; padding:2px 0 5px; text-decoration:underline;}\n.zexe-wall .tw-actions {display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:2px 8px; min-height:28px;}\n.zexe-wall .tw-link {font:inherit; border:0; background:transparent; text-align:left; padding:2px 0; cursor:pointer;}\n.zexe-wall .tw-actions .tw-like {color:var(--wall-quiet);}\n.zexe-wall .tw-actions .tw-like[aria-pressed=true] {color:#285c96; font-weight:700;}\n.zexe-wall .tw-feedback {font-size:11px; color:#8b3940; margin:2px 0;}\n.zexe-wall .tw-conversation {margin:6px 0 0; border-top:1px solid var(--wall-rule);}\n.zexe-wall .tw-conversation .tw-strip {margin:5px 0 3px;}\n.zexe-wall .tw-letter-part {padding:4px 5px; overflow-wrap:anywhere;}\n.zexe-wall .tw-letter-part + .tw-letter-part {border-top:1px solid #d9e3ed;}\n.zexe-wall .tw-letter-part strong {color:#24496e;}\n.zexe-wall .tw-letter-part p {margin:2px 0 0;}\n.zexe-wall .tw-read {display:inline-block; padding:3px 5px; text-decoration:underline;}\n.zexe-wall .tw-post-related {padding-top:9px;}\n.zexe-wall .tw-post-related .tw-related-title {display:flex; align-items:center; gap:5px;}\n.zexe-wall .tw-post-related img {width:23px; height:23px;}\n.zexe-wall :focus-visible,.tw-photo-dialog :focus-visible {outline:2px solid #255686; outline-offset:1px;}\n.tw-photo-dialog {\n  max-width:min(92vw,550px); max-height:86vh; margin:auto; padding:7px; border:1px solid #335574; background:#e5edf6;\n  color:#203e60; font:13px Tahoma,Arial,sans-serif;\n}\n.tw-photo-dialog::backdrop {background:#0f2039b5;}\n.tw-photo-dialog img {display:block; width:auto; max-width:100%; max-height:73vh; object-fit:contain;}\n.tw-photo-dialog button {display:block; margin:6px 0 0 auto; padding:4px 7px; color:#285783; background:white; border:1px solid #b1c2d4;}\n@media(max-width:350px){\n  .zexe-wall .tw-identity h1{font-size:19px;}\n  .zexe-wall .tw-identity p{font-size:12px;padding-bottom:6px;margin-bottom:5px;}\n  .zexe-wall .tw-channel,.zexe-wall .tw-projects > a{font-size:11px;}\n  .zexe-wall .tw-strip{font-size:12px;padding-inline:5px;}\n  .zexe-wall .tw-projects img{width:21px;height:21px;}\n  .zexe-wall .tw-projects > a{gap:4px;}\n  .zexe-wall .tw-post h3{font-size:13px;}\n}\n"

function installTelegramWall(source) {
  if (source.includes('function renderTelegramWall(') || !source.includes('title:"Telegram"')) return source
  const start = source.indexOf(',gV=()=>c(op,{title:"Telegram",')
  const end = source.indexOf(';te(["click"]);var hV=', start)
  const profile = 'c(gV,{})'
  const mail = 'c(sz,{get author(){return N(Ki.name,"Anastasia")},threads:kX})'
  if (start < 0 || end < 0 || source.split(profile).length !== 2 || source.split(mail).length !== 2) {
    throw new Error('Could not connect the existing Telegram and Mail applications.')
  }
  const component = ',gV=props=>c(op,{title:"Telegram",get leading(){return c(pt,{title:N("‹ Назад","‹ Back"),tone:"blueGray",onClick:props.onBack})},get children(){return c(_e,{class:"telegram-profile zexe-wall h-full w-full",get children(){return (' +
    renderTelegramWall.toString() + ')(props,{asset:me,profile:Ki,profileName:rb,photos:uV,projects:Lr,projectCopy:nb},document.documentElement.lang==="en",' +
    JSON.stringify(telegramWallStyles) + ')}})}})'
  return (source.slice(0, start) + component + source.slice(end))
    .replace(profile, () => 'c(gV,{onBack:se,onOpenProject:ve,onOpenMail:entry=>{const app=Ii(AY);if(app)oe(app,!1,entry)}})')
    .replace(mail, () => mail.slice(0, -2) + ',get initialWallMail(){return l()?.wallMail===true?l():void 0},onReturnToWall:()=>{const app=Ii(Nm);if(app)oe(app,!1)}})')
}

function addVirtualPhoneFootnote(source) {
  const message = 'Wi-Fi, оператор и геолокация работают внутри виртуального телефона на сайте.'
  if (source.includes(message)) return source
  const translated = 'Wi-Fi, carrier, and location apply to the virtual phone on this site.'
  const footnote = ', ...(section.id === "usage" && { footnote: copy(' +
    [message, translated].map(value => JSON.stringify(value)).join(',') + ') })'
  const header = 'header: headers[section.id] ?? section.header'
  if (source.includes(header)) return source.replace(header, () => header + footnote)
  const row = "return { ...section, header, rows: section.id === 'apps' ? rows : section.rows }"
  if (!source.includes(row)) throw new Error('Could not identify the Settings group header.')
  return source.replace(row, () => row.slice(0, -2) + footnote + ' }')
}

function updateMirrorCopy(source) {
  if (!source.includes('function buildPortfolioAppGuide(')) return source
  for (const [previous, next] of mirrorCopyEdits) {
    if (source.includes(next) && !source.includes(previous)) continue
    if (source.split(previous).length !== 2) {
      throw new Error('Could not identify the mirror copy: ' + previous)
    }
    source = source.replace(previous, () => next)
  }
  return installMailQuestion(installNoteCopyMigration(addAgAInVideoDescriptions(updateMailAccountSubtitle(addVirtualPhoneFootnote(source)))))
}

export function installMirrorCopy(client) {
  transformPhoneModules(client, updateMirrorCopy)
}

export function installSantaiMirrorUpdates(client) {
  const gallery = join(client, 'zexeai', 'gallery')
  for (const extension of ['mp4', 'jpg']) {
    const name = squareSantaiClip + '.' + extension
    copyFileSync(new URL('./' + name, import.meta.url), join(gallery, name))
  }
  transformPhoneModules(client, source => installTelegramWall(updateMirrorCopy(installCalendarAgenda(useSquareSantaiVideo(restoreHomeUnlock(source))))))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  installSantaiMirrorUpdates(resolve(process.argv[2]))
}
