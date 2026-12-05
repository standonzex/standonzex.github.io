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
    "date": "2026-12-05",
    "kind": "launch",
    "title": [
      "Представили сайт zexeAI",
      "Introduced the zexeAI website"
    ],
    "summary": [
      "Собрали santAI, agAIn и PULP на одном сайте. Все три демо можно попробовать прямо в браузере.",
      "We brought santAI, agAIn and PULP together on one site. All three demos can be tried in the browser."
    ],
    "links": [
      {
        "url": "https://t.me/zexeAI/80",
        "label": [
          "Пост о сайте",
          "Website announcement"
        ]
      }
    ]
  },
  {
    "date": "2026-12-04",
    "kind": "update",
    "title": [
      "santAI на 18 языках",
      "santAI in 18 languages"
    ],
    "summary": [
      "Добавили 16 языков. Теперь участники одной игры могут выбрать свой язык интерфейса.",
      "We added 16 languages. Players in the same game can each choose their own interface language."
    ],
    "links": [
      {
        "url": "https://t.me/zexeAI/79",
        "label": [
          "Пост об обновлении",
          "Update announcement"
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
      "Отправили проект на конкурс Павла Дурова",
      "Submitted a project to Pavel Durov’s contest"
    ],
    "summary": [
      "Для Designers × AI отправили команде Telegram прототип Restore Channel Post. Он показывает, как вернуть удалённую публикацию на прежнее место.",
      "We submitted Restore Channel Post to Telegram’s Designers × AI contest. The prototype shows how a deleted post could be restored to its original place."
    ],
    "links": [
      {
        "url": "https://t.me/zexeAI/65",
        "label": [
          "Пост о заявке",
          "Submission announcement"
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
  const upcoming = events.filter(event => event.date > todayKey)
    .sort((first, second) => first.date.localeCompare(second.date))
  const past = events.filter(event => event.date <= todayKey)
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
    update: copy('Обновление', 'Update')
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
    const scroll = root.closest('.gs-scroll-view')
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
      scroll?.scrollTo(0, 0)
      return
    }

    const matches = events.filter(event => event.date === dateKey(day))
    root.replaceChildren(
      heading(formatter.format(day)),
      ...(matches.length
        ? matches.map(event => eventCard(event, false))
        : [note(copy('На эту дату событий нет.', 'No milestones for this date.'))])
    )
    scroll?.scrollTo(0, 0)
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
  ["Здесь собраны ссылки на мой канал и проекты в Telegram. В канале я показываю, над чем работаю, и делюсь новыми версиями.", "Голосуй за идеи для следующих проектов. Нажми на вариант, чтобы отдать анонимный голос и увидеть результаты. Новый опрос закреплён наверху стены. Здесь же можно открыть мой Telegram-канал."],
  ["Find my channel and Telegram projects here. In the channel I share what I’m working on and post updates.", "Vote on ideas for upcoming projects. Tap an option to vote anonymously and see the results. The newest poll is pinned at the top of the wall. You can also open my Telegram channel here."],

  [
    'Сюда я добавляю даты запусков, конкурсов и других событий. Их можно смотреть по дням или одним списком во «Всех анонсах».',
    'Запуски проектов, крупные обновления и главные новости. Нажми на дату или открой «Все вехи», чтобы посмотреть хронологию.'
  ],
  [
    'I keep track of launches, contests, and other events here. Browse by day or see everything under All announcements.',
    'Project launches, major updates and studio news. Pick a date or open All milestones to see the timeline.'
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
      if (openingButton?.isConnected) openingButton.focus()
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

  function open(initialTopic = '') {
    composer ??= build()
    if (composer.panel.isConnected) return
    if (!composer.message.value) composer.topic.value = initialTopic
    openingButton = document.activeElement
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
    ';return ', () => ';const mailQuestion=(' + createMailQuestion.toString() + ')(' + root + ',document.documentElement.lang==="en");return '
  ))
  const [oldState, signal] = folderState
  const publishedState = '[mailFolder,setMailFolder]=' + signal + '(),[publishedMail,setPublishedMail]=' + signal + '([]),' +
    'mailFolderTopic=()=>{const name=mailFolder()?.name.toLowerCase();return ["santai","again","pulp"].includes(name)?name:""},' +
    'refreshMailThreads=()=>(' + readPublishedMail.toString() + ')(document.documentElement.lang==="en").then(setPublishedMail).catch(()=>{}),' +
    'openMailFolder=folder=>{setMailFolder(folder);refreshMailThreads()},' +
    'mailThreads=()=>mailFolder()?[...publishedMail().filter(letter=>letter.topic===mailFolderTopic()),...mailFolder().threads]:[],'
  mail = mail.replace(oldState, () => publishedState)
    .replace(action, () => 'mailQuestion.withAction(mailFolders.list(openMailFolder))')
    .replace(toolbar, original => original + ',onRefresh:refreshMailThreads,onCompose:()=>mailQuestion.open(mailFolderTopic())')
  return source.slice(0, folders) + mail + source.slice(end)
}

function renderTelegramPoll(props, data, english, styleText, polls) {
  const copy = (ru, en) => english ? en : ru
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
  if (!document.getElementById('zexeai-telegram-poll-css')) {
    const css = node('style', '', styleText)
    css.id = 'zexeai-telegram-poll-css'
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
  const message = link(copy('Написать сообщение', 'Send a message'), data.profile.personalContact, 'tw-message')
  for (const contact of [channel, message]) {
    contact.target = '_blank'
    contact.rel = 'noopener noreferrer'
  }
  avatar.append(photoButton(data.asset('ZexePortrait'), data.profileName, 'tw-portrait'), channel, message)

  const identity = node('section', 'tw-identity')
  const photos = node('div', 'tw-photos')
  for (const photo of data.photos) photos.append(photoButton(photo.src, photo.alt))
  const details = node('dl', 'tw-profile-details')
  for (const [label, value] of [
    [copy('Город', 'City'), copy('Пхукет', 'Phuket')],
    [copy('Языки', 'Languages'), copy('Русский, украинский, английский, испанский, французский', 'Russian, Ukrainian, English, Spanish, French')],
    [copy('Семейное положение', 'Relationship status'), copy('Замужем за Михаилом', 'Married to Mikhail')]
  ]) {
    details.append(node('dt', '', label), node('dd', '', value))
  }
  identity.append(node('h1', '', data.profileName), node('p', '', copy(data.profile.status, 'I build bots, games, and tools.')),
    details, title(copy('Фотографии', 'Photos')), photos)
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
  const selectedPoll = new URLSearchParams(window.location.search).get('poll')
  let requestedPost
  wall.append(title(copy('Стена', 'Wall')))
  for (const config of polls) {
    const post = node('article', 'tw-post')
    const byline = node('div', 'tw-byline')
    byline.append(image(data.asset('ZexePortrait')), node('strong', '', data.profileName))
    if (config.pinned) {
      byline.append(node('span', 'tw-post-pin', copy('Закреплено', 'Pinned')))
      post.dataset.pinned = 'true'
    }
    post.append(byline, createTelegramPoll(config, copy, english, node, action))
    wall.append(post)
    if (config.id === selectedPoll && !config.pinned) requestedPost = post
  }
  if (requestedPost) requestAnimationFrame(() => requestedPost.scrollIntoView({block:'nearest'}))
  columns.append(projects, wall)
  container.append(profile, columns)
  page.append(topline, container, photoModal)
  return page
}

function createTelegramPoll(config, copy, english, node, action) {
  const url = 'https://zexeai-guestbook.stsxyx.workers.dev/polls/' + config.id
  const storageKey = 'zexeai.poll.' + config.id
  const options = config.answers.map(([id, name, detail]) => [id, copy(...name), detail ? copy(...detail) : null])
  const locale = english ? 'en' : 'ru'
  const numbers = new Intl.NumberFormat(locale)
  const percentages = new Intl.NumberFormat(locale, {style:'percent', maximumFractionDigits:1})
  const plural = new Intl.PluralRules(locale)
  const isChoice = id => options.some(([key]) => key === id)
  const storageGet = suffix => {
    try { return localStorage.getItem(storageKey + suffix) } catch { return null }
  }
  const storageSet = (suffix, value) => {
    try { localStorage.setItem(storageKey + suffix, value) } catch {}
  }

  let choice = storageGet('.choice')
  let visitor = storageGet('.visitor')
  if (!isChoice(choice)) choice = null
  let counts = null
  let votePending = false
  let errorText = ''

  const poll = node('section', 'tw-poll')
  const heading = node('div', 'tw-poll-heading')
  const question = node('h3', '', copy(...config.question))
  question.id = 'zexeai-poll-' + config.id
  poll.setAttribute('aria-labelledby', question.id)
  heading.append(question, node('span', '', copy('Анонимное голосование', 'Anonymous poll')))
  const body = node('ul', 'tw-poll-rows')
  const footer = node('div', 'tw-poll-footer')
  const count = node('p', 'tw-poll-total')
  const feedback = node('p', 'tw-poll-feedback')
  feedback.setAttribute('role', 'status')
  footer.append(count, feedback)
  poll.append(heading, body, footer)

  function render() {
    const total = counts ? Object.values(counts).reduce((sum, amount) => sum + amount, 0) : null
    const formatted = numbers.format(total ?? 0)
    const countText = total === null ? '' : plural.select(total) === 'one'
      ? copy('Проголосовал ' + formatted + ' человек.', formatted + ' person voted.')
      : copy('Проголосовало ' + formatted + (plural.select(total) === 'few' ? ' человека.' : ' человек.'), formatted + ' people voted.')
    count.textContent = countText
    feedback.textContent = votePending ? copy('Сохраняем голос…', 'Saving your vote…') : errorText
    const existingRetry = footer.querySelector('.tw-poll-retry')
    if (choice && !counts && errorText && !existingRetry) {
      footer.append(action(copy('Повторить загрузку', 'Reload results'), refresh, 'tw-poll-retry'))
    } else if (existingRetry && (counts || !errorText)) {
      existingRetry.remove()
    }

    if (!choice) {
      if (!body.firstChild) {
        for (const [id, name, caption] of options) {
          const row = node('li')
          const circle = node('span', 'tw-poll-circle')
          circle.setAttribute('aria-hidden', 'true')
          const button = action('', () => submit(id), 'tw-poll-choice')
          const label = node('span', 'tw-poll-label')
          label.append(node('strong', '', name))
          if (caption) label.append(document.createTextNode(' · ' + caption))
          button.append(circle, label)
          row.append(button)
          body.append(row)
        }
      }
      for (const button of body.querySelectorAll('button')) button.disabled = votePending
      return
    }

    body.replaceChildren()
    if (counts) {
      for (const [id, name, caption] of options) {
        const row = node('li', 'tw-poll-result')
        const label = node('div', 'tw-poll-label')
        label.append(node('strong', '', name))
        if (caption) label.append(document.createTextNode(' · ' + caption))
        if (id === choice) {
          const selected = node('small', 'tw-poll-mine', copy('Твой голос', 'Your vote'))
          label.append(selected)
          row.dataset.selected = 'true'
        }
        const meter = node('div', 'tw-poll-meter')
        const track = node('span', 'tw-poll-track')
        track.setAttribute('aria-hidden', 'true')
        const fill = node('span', 'tw-poll-fill')
        track.append(fill)
        const votes = counts[id]
        const fraction = total ? votes / total : 0
        fill.style.width = fraction * 100 + '%'
        meter.append(track, node('span', 'tw-poll-votes', numbers.format(votes)),
          node('span', 'tw-poll-percent', percentages.format(fraction)))
        row.append(label, meter)
        body.append(row)
      }
    } else {
      body.append(node('li', 'tw-poll-waiting', copy('Твой голос учтён.', 'Your vote has been counted.')))
    }
  }

  async function request(vote) {
    const requestOptions = {credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)}
    if (vote) Object.assign(requestOptions, {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(vote)
    })
    const response = await fetch(url, requestOptions)
    if (!response.ok) throw new Error('Could not load the poll.')
    const result = await response.json()
    if (!result?.counts || !options.every(([id]) =>
      Number.isSafeInteger(result.counts[id]) && result.counts[id] >= 0
    )) throw new Error('Invalid vote counts.')
    return result
  }

  async function refresh() {
    errorText = ''
    render()
    try {
      const result = await request()
      if (!votePending && !counts) counts = result.counts
    } catch {
      if (choice && !counts) errorText = copy('Не удалось загрузить результаты.', 'Could not load the results.')
    }
    render()
  }

  async function submit(id) {
    if (votePending || choice) return
    votePending = true
    errorText = ''
    render()
    try {
      visitor = storageGet('.visitor') ?? visitor
      if (!/^[a-f0-9]{32}$/.test(visitor ?? '')) {
        visitor = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
        storageSet('.visitor', visitor)
      }
      const result = await request({visitor,choice:id})
      if (!isChoice(result.choice)) throw new Error('Vote was not saved.')
      choice = result.choice
      counts = result.counts
      storageSet('.choice', choice)
    } catch {
      errorText = copy('Не удалось отправить голос. Нажми на вариант ещё раз.', 'Could not save your vote. Select an option to try again.')
    } finally {
      votePending = false
      render()
      if (choice) {
        question.tabIndex = -1
        question.focus({preventScroll:true})
      }
    }
  }

  void refresh()
  return poll
}

const telegramPollConfig = [{"id": "photo-video-effects", "pinned": true, "question": ["Сделать следующий проект с эффектами для фото и видео?", "Should I make a photo and video effects tool next?"], "answers": [["yes", ["Да, хочу попробовать", "Yes, I’d try it"]], ["no", ["Нет, лучше другой проект", "No, I’d prefer a different project"]]]}, {"id": "project-breakdown", "question": ["Какой проект разобрать изнутри?", "Which project should I take you behind the scenes of?"], "answers": [["santai", ["santAI", "santAI"], ["перевод сообщений", "message translation"]], ["again", ["agAIn", "agAIn"], ["возврат удалённых постов", "recovering deleted posts"]], ["pulp", ["PULP", "PULP"], ["шредер и чек", "the shredder and receipt"]]]}]
const telegramWallStyles = ".zexe-wall {\n  --wall-rule: #d6dde5;\n  --wall-strip: #dde5ee;\n  --wall-ink: #1a2533;\n  --wall-link: #2d4b68;\n  --wall-quiet: #526378;\n  background: #fff;\n  color: var(--wall-ink);\n  font-family: Tahoma, Arial, Helvetica, sans-serif;\n  font-size: 13px;\n  line-height: 1.36;\n}\n.zexe-wall .tw-topline {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 8px;\n  min-height: 28px;\n  background: #dce5ef;\n  color: #263b51;\n  border-bottom: 1px solid #b4c5d8;\n  padding: 3px 12px;\n  font-size: 12px;\n}\n.zexe-wall .tw-topline strong {font-size: 14px; color: #203e60;}\n.zexe-wall .tw-container {max-width: 800px; margin: 0 auto; padding: 12px 8px 18px;}\n.zexe-wall .tw-profile {display:grid; grid-template-columns: minmax(0,30%) minmax(0,1fr); gap:7px; margin:0 3px 10px 3px;}\n.zexe-wall .tw-identity {min-width:0; padding:0 0 0 2px;}\n.zexe-wall .tw-identity h1 {font-size:21px; line-height:1.18; margin:0 0 5px; font-weight:700;}\n.zexe-wall .tw-identity p {font-size:13px; line-height:1.3; margin:0 0 7px; padding-bottom:8px; border-bottom:1px solid var(--wall-rule);}\n.zexe-wall .tw-profile .tw-portrait,.zexe-wall .tw-photos button {width:100%; aspect-ratio:1; border:1px solid #b9cada; padding:0; display:block; background:#edf3f9; overflow:hidden;}\n.zexe-wall .tw-profile .tw-portrait img,.zexe-wall .tw-photos img {width:100%; height:100%; object-fit:cover; display:block;}\n.zexe-wall .tw-channel {\n  margin-top:6px; display:block; min-height:27px; padding:5px 2px; border:1px solid #345677;\n  border-radius:1px; background:linear-gradient(#7596b5,#4b7398 50%,#3c6185);\n  color:#fff; text-align:center; text-shadow:0 -1px #385575; font-weight:700; font-size:12px;\n}\n.zexe-wall .tw-channel:hover {color:white; background:#416d96;}\n.zexe-wall .tw-strip {\n  padding:5px 7px; min-height:23px; margin:0; font-size:13px; line-height:1.2;\n  color:#284663; background:var(--wall-strip); font-weight:700; border-bottom:1px solid #becddd;\n}\n.zexe-wall .tw-photos {display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:3px; margin-top:6px;}\n.zexe-wall .tw-columns {display:grid; grid-template-columns:minmax(0,25.5%) minmax(0,1fr); gap:6px; align-items:start;}\n.zexe-wall .tw-projects .tw-strip {white-space:nowrap; font-size:clamp(10px,3.2vw,13px); letter-spacing:-.15px;}\n.zexe-wall .tw-projects {border:1px solid #c9d6e4; border-top:0;}\n.zexe-wall a {color:var(--wall-link); text-decoration:none;}\n.zexe-wall a:hover {text-decoration:underline;}\n.zexe-wall .tw-projects > a {display:flex; align-items:center; gap:6px; padding:6px 4px; min-height:34px; font-size:12px; font-weight:700;}\n.zexe-wall .tw-projects img {width:25px;height:25px; flex:none;}\n.zexe-wall :focus-visible,.tw-photo-dialog :focus-visible {outline:2px solid #255686; outline-offset:1px;}\n.tw-photo-dialog {\n  max-width:min(92vw,550px); max-height:86vh; margin:auto; padding:7px; border:1px solid #335574; background:#e5edf6;\n  color:#203e60; font:13px Tahoma,Arial,sans-serif;\n}\n.tw-photo-dialog::backdrop {background:#0f2039b5;}\n.tw-photo-dialog img {display:block; width:auto; max-width:100%; max-height:73vh; object-fit:contain;}\n.tw-photo-dialog button {display:block; margin:6px 0 0 auto; padding:4px 7px; color:#2d4b68; background:white; border:1px solid #b1c2d4;}\n@media(max-width:350px){\n  .zexe-wall .tw-identity h1{font-size:19px;}\n  .zexe-wall .tw-identity p{font-size:12px;padding-bottom:6px;margin-bottom:5px;}\n  .zexe-wall .tw-channel,.zexe-wall .tw-projects > a{font-size:11px;}\n  .zexe-wall .tw-strip{font-size:12px;padding-inline:5px;}\n  .zexe-wall .tw-projects img{width:21px;height:21px;}\n  .zexe-wall .tw-projects > a{gap:4px;}\n}\n\n.zexe-wall .tw-post {padding:7px 5px 9px; min-width:0; border-bottom:1px solid var(--wall-rule);}\n.zexe-wall .tw-byline {display:flex; align-items:center; gap:6px; margin-bottom:8px; color:#2c4e6c;}\n.zexe-wall .tw-byline img {width:29px; height:29px; object-fit:cover; border:1px solid #bdcad8;}\n.zexe-wall .tw-poll-heading {\n  display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:3px 9px;\n  padding-bottom:5px; border-bottom:1px solid #e0e5eb;\n}\n.zexe-wall .tw-poll-heading h3 {margin:0; font-size:14px; font-weight:700; line-height:1.25; color:#274864;}\n.zexe-wall .tw-poll-heading > span {font-size:11px; color:#526378;}\n.zexe-wall .tw-poll-rows {list-style:none; margin:3px 0 4px; padding:0;}\n.zexe-wall .tw-poll-choice {\n  display:flex; align-items:center; gap:7px; min-height:44px; width:100%;\n  padding:4px 1px; border:0; background:transparent;\n  color:var(--wall-ink); text-align:left; cursor:pointer;\n}\n.zexe-wall .tw-poll-choice:hover {background:#eef3f8;}\n.zexe-wall .tw-poll-choice:disabled {color:var(--wall-quiet); cursor:wait;}\n.zexe-wall .tw-poll-circle {\n  width:13px; height:13px; flex:none; border:1px solid #a6b4c3; border-radius:50%;\n  background:linear-gradient(#fafbfd,#e8edf2);\n}\n.zexe-wall .tw-poll-choice:hover .tw-poll-circle,\n.zexe-wall .tw-poll-choice:focus-visible .tw-poll-circle {border-color:#6082a1;}\n.zexe-wall .tw-poll-label {font-size:13px; line-height:1.25; overflow-wrap:break-word;}\n.zexe-wall .tw-poll-label strong {font-weight:700; color:#253d55;}\n.zexe-wall .tw-poll-result {padding:5px 0;}\n.zexe-wall .tw-poll-mine {display:inline-block; margin-left:5px; color:#416583; font-size:10px; white-space:nowrap;}\n.zexe-wall .tw-poll-meter {\n  display:grid; grid-template-columns:minmax(0,1fr) 7ch 7ch; gap:5px; align-items:center;\n  min-height:16px; margin-top:3px; color:#40556c; font-size:11px; font-variant-numeric:tabular-nums;\n}\n.zexe-wall .tw-poll-track {display:block; min-width:0; height:11px; background:#edf0f4;}\n.zexe-wall .tw-poll-fill {display:block; height:100%; background:#d2dbe5;}\n.zexe-wall .tw-poll-result[data-selected=true] .tw-poll-fill {background:#aebfd1;}\n.zexe-wall .tw-poll-votes,.zexe-wall .tw-poll-percent {text-align:right; white-space:nowrap;}\n.zexe-wall .tw-poll-footer {margin-top:5px; font-size:12px;}\n.zexe-wall .tw-poll-footer p {margin:0;}\n.zexe-wall .tw-poll-footer .tw-poll-feedback:not(:empty) {margin-top:4px; color:var(--wall-quiet);}\n.zexe-wall .tw-poll-waiting {font-size:12px; padding:4px 0;}\n.zexe-wall .tw-poll-retry {color:var(--wall-link); text-decoration:underline; padding:5px 0;}\n\n.zexe-wall .tw-post + .tw-post {margin-top:4px;}\n.zexe-wall .tw-post[data-pinned=true] {background:#f9fbfd;}\n.zexe-wall .tw-post-pin {margin-left:auto; color:var(--wall-quiet); font-weight:400; font-size:11px;}\n\n.zexe-wall .tw-profile-details {\n  display:grid; grid-template-columns:minmax(0,37%) minmax(0,1fr); gap:4px 7px;\n  margin:0 0 7px; padding:0 0 7px; border-bottom:1px solid var(--wall-rule);\n  font-size:12px; line-height:1.27;\n}\n.zexe-wall .tw-profile-details dt {color:var(--wall-quiet);}\n.zexe-wall .tw-profile-details dd {margin:0; overflow-wrap:break-word;}\n\n.zexe-wall .tw-message {\n  display:block; min-height:26px; margin-top:4px; padding:5px 3px;\n  border:1px solid #bdc9d7; border-radius:1px; background:#eaf0f6;\n  color:#2d4b68; text-align:center; font-size:11px; line-height:1.2; font-weight:600;\n}\n.zexe-wall .tw-message:hover {background:#dce7f2;}\n"

function installTelegramWall(source) {
  if (source.includes('function renderTelegramPoll(') || !source.includes('title:"Telegram"')) return source
  const start = source.indexOf(',gV=()=>c(op,{title:"Telegram",')
  const end = source.indexOf(';te(["click"]);var hV=', start)
  const profile = 'c(gV,{})'
  const initialApp = 'Em=e=>{if(ep(e))return sh;'
  if (start < 0 || end < 0 || source.split(profile).length !== 2 || source.split(initialApp).length !== 2) {
    throw new Error('Could not identify the existing Telegram application.')
  }
  const component = ',gV=props=>c(op,{title:"Telegram",get leading(){return c(pt,{title:N("‹ Назад","‹ Back"),tone:"blueGray",onClick:props.onBack})},get children(){return c(_e,{class:"telegram-profile zexe-wall h-full w-full",get children(){return ((' +
    'createTelegramPoll)=>(' + renderTelegramPoll.toString() + ')(props,{asset:me,profile:Ki,profileName:rb,photos:uV,projects:Lr},document.documentElement.lang==="en",' +
    JSON.stringify(telegramWallStyles) + ',' + JSON.stringify(telegramPollConfig) + '))(' + createTelegramPoll.toString() + ')}})}})'
  return (source.slice(0, start) + component + source.slice(end))
    .replace(profile, () => 'c(gV,{onBack:se,onOpenProject:ve})')
    .replace(initialApp, () => initialApp + 'if((e==="/"||e==="/en/"||e==="/en")&&' +
      JSON.stringify(telegramPollConfig.map(poll=>poll.id)) + '.includes(new URLSearchParams(window.location.search).get("poll")))return qy;')
}

function createPortfolioNavigation(activeApp, currentEntry, backAction, launch, returnHome) {
  function open(app, entry, sourceEntry = currentEntry()) {
    const origin = activeApp()
    const previousBack = backAction()
    const returnToOrigin = origin && (() => launch(origin, false, sourceEntry, previousBack))
    launch(app, false, entry, returnToOrigin)
  }

  function back() {
    const returnToOrigin = backAction()
    if (returnToOrigin) returnToOrigin()
    else returnHome()
  }

  return { open, back }
}

function installPortfolioNavigation(source) {
  if (!source.includes('function renderTelegramPoll(') || source.includes('function createPortfolioNavigation(')) return source

  // Extend the existing SpringBoard launch and back handlers. The system Home
  // control and the navigation within each app keep their original handlers.
  const replacements = [
    ['const oe=(de,xe=!0,Ue)=>{', 'const oe=(de,xe=!0,Ue,returnToOrigin)=>{'],
    ['const ze=o();u(de.bundleId===Gm&&(ze==null?void 0:ze.bundleId)===Nm?ze:void 0),', ''],
    ['C(0),s(Ue),a(de),', 'C(0),s(Ue),u(()=>returnToOrigin),a(de),'],
    ['se=()=>{const de=o();if(de){', 'se=()=>{const de=o();if(de){u(void 0);'],
    ['},Je=de=>{if(!i()||b()!==0)return;', '},portfolioNavigation=createPortfolioNavigation(o,l,d,oe,se),backToSource=portfolioNavigation.back,Je=de=>{if(!i()||b()!==0)return;'],
    ['Ue.slug===de);xe&&oe(xe,!1)},Ke=de=>{const xe=Ii(Wm);xe&&oe(xe,!1,de)},Pe=()=>{const de=Ii(cc);de&&oe(de,!1)}',
      'Ue.slug===de);xe&&portfolioNavigation.open(xe)},Ke=de=>{const xe=Ii(Wm);xe&&portfolioNavigation.open(xe,de)},Pe=()=>portfolioNavigation.back()'],
    ['c(gV,{onBack:se,onOpenProject:ve})', 'c(gV,{onBack:portfolioNavigation.back,onOpenProject:ve})'],
    ['onBack:()=>{const Ve=d();Ve?oe(Ve,!1):se()}', 'onBack:portfolioNavigation.back'],
    ['onBack:se,onReview:()=>ie(Ve.slug)', 'onBack:backToSource,onReview:()=>ie(Ve.slug)'],
    ['openPortfolioApp:bundle=>{const app=Ii(bundle);if(app)oe(app,false)},',
      'openPortfolioApp:(bundle,guide)=>{const app=Ii(bundle);if(app)portfolioNavigation.open(app,void 0,{settingsGuide:guide})},get initialGuide(){return l()?.settingsGuide},'],
    ['appGuide.render(C,e.openPortfolioApp,', 'appGuide.render(C,bundle=>e.openPortfolioApp(bundle,C),'],
    ['})(e.findPortfolioApp,document.documentElement.lang==="en",me);const[t,i]=H(He.root)',
      '})(e.findPortfolioApp,document.documentElement.lang==="en",me);const[t,i]=H(appGuide.byId.has(e.initialGuide)?e.initialGuide:He.root)'],
    ['V=zt("Домой","Home"),U=zt("Домой","Home")', 'V=zt("Назад","Back"),U=zt("Назад","Back")'],
  ]

  for (const [previous, next] of replacements) {
    if (source.split(previous).length !== 2) {
      throw new Error('Could not identify the existing portfolio navigation: ' + previous)
    }
    source = source.replace(previous, () => next)
  }
  return createPortfolioNavigation.toString() + '\n' + source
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


function startMusicDirectly(source) {
  if (source.includes('yi=qb(!0)') || !source.includes('asset:"zexeai/music/play/')) return source
  // Start the song within the triggering gesture. A suspended AudioContext
  // must not prevent the music element from playing or receiving volume changes.
  const edits = [
    ['yi=qb(),qf=Ar', 'yi=qb(!0),qf=Ar'],
    ['qb=()=>{const[e,t]=H(Bi.stopped)', 'qb=(nativeOutput=!1)=>{const[e,t]=H(Bi.stopped)'],
    [
      'await Ws(),m(w);try{await w.play(),f(Bi.playing)}catch{f(Bi.blocked)}',
      'if(nativeOutput){w.volume=v;w.muted=v===0}else{await Ws();m(w)}try{await w.play();f(Bi.playing)}catch{f(Bi.blocked)}'
    ],
    ['l&&(l.volume=v)},onFinish(', 'l&&(l.volume=v,nativeOutput&&(l.muted=v===0))},onFinish(']
  ]
  for (const [before, after] of edits) {
    if (source.split(before).length !== 2) throw new Error('Could not identify the Music audio player.')
    source = source.replace(before, () => after)
  }
  return source
}

function stabilizeHomeIcons(source) {
  if (!source.includes('WallpaperIconShadow') || !source.includes('iconLabelSpacing')) return source
  const tile = '<div class=relative style=z-index:1><img alt class="relative block w-full"'
  const dock = /g\(([\w$]+),c\(([\w$]+),\{get jiggling\(\)\{return [\w$]+\.editing\},onOpenProjects:/g
  if (source.split(tile).length !== 3 || [...source.matchAll(dock)].length !== 1) {
    throw new Error('The SpringBoard icon and Dock templates could not be identified.')
  }
  const stableTile = '<div class=relative style="z-index:1;aspect-ratio:1"><img alt class="absolute inset-0 block h-full w-full object-contain"'
  const styles = 'const homeDockStyle=document.createElement("style");homeDockStyle.textContent=' +
    JSON.stringify('.device-fullscreen [data-zexeai-home-dock]{translate:0 calc(-26px - env(safe-area-inset-bottom))}') +
    ';document.head.append(homeDockStyle);\n'
  return styles + source
    .replaceAll(tile, stableTile)
    .replace(dock, (original, element) => element + '.setAttribute("data-zexeai-home-dock",""),' + original)
}

function initializeMirrorLanguage() {
  const preferenceKey = 'zexeai:preferred-language'
  const lockKey = 'zexeai:language-change-from-lock'
  const page = new URL(window.location.href)
  const english = document.documentElement.lang === 'en'
  let preference

  try { preference = localStorage.getItem(preferenceKey) } catch {}
  try {
    if (window === window.top && sessionStorage.getItem(lockKey) === '1') {
      sessionStorage.removeItem(lockKey)
      window[Symbol.for('zexeai.recentVisit')] = false
    }
  } catch {}

  if (page.pathname === '/') {
    const explicit = page.searchParams.get('lang')
    const linkedSection = page.searchParams.has('poll') || page.searchParams.has('cameraReturn') ||
      ['#projects', '#about', '#settings'].includes(page.hash)
    const browserLanguage = navigator.languages?.[0] || navigator.language || ''
    const preferred = preference === 'ru' || preference === 'en' ? preference :
      (/^ru(?:-|_|$)/i.test(browserLanguage) ? 'ru' : 'en')
    if (explicit === 'en' || (explicit !== 'ru' && !linkedSection && preferred === 'en')) {
      page.pathname = '/en/'
      page.searchParams.delete('lang')
      window.location.replace(page.href)
      return
    }
  }

  document.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const link = event.target.closest?.('a[hreflang]')
    const language = link?.hreflang
    if ((language !== 'ru' && language !== 'en') || link.origin !== location.origin) return
    try { localStorage.setItem(preferenceKey, language) } catch {}

    const picker = link.closest('.zexeai-language-picker')
    if (!picker) return
    if (language === (english ? 'en' : 'ru')) {
      event.preventDefault()
    } else if (picker.dataset.screen === 'lock') {
      try { sessionStorage.setItem(lockKey, '1') } catch {}
    }
  }, true)
}

function renderMirrorLanguagePicker(screen) {
  const selected = document.documentElement.lang === 'en' ? 'en' : 'ru'
  const picker = document.createElement('nav')
  picker.className = 'zexeai-language-picker'
  picker.dataset.screen = screen
  picker.setAttribute('aria-label', selected === 'en' ? 'Site language' : 'Язык сайта')

  for (const [language, label] of [['ru', 'Русский'], ['en', 'English']]) {
    const link = document.createElement('a')
    const target = new URL(location.href)
    target.pathname = language === 'en' ? '/en/' : '/'
    if (language === 'ru') target.searchParams.set('lang', 'ru')
    else target.searchParams.delete('lang')
    link.href = target.pathname + target.search + target.hash
    link.hreflang = language
    link.lang = language
    link.setAttribute('aria-label', label)
    if (language === selected) link.setAttribute('aria-current', 'true')
    link.textContent = language.toUpperCase()
    picker.append(link)
  }
  return picker
}

const mirrorLanguageStyle = `
.zexeai-language-picker {
  display: flex;
  width: max-content;
  border: 1px solid #fff5;
  border-radius: 7px;
  overflow: hidden;
  background: linear-gradient(#333c43e8, #141a20ed);
  box-shadow: 0 1px 3px #0008, inset 0 1px #ffffff23;
  font: 700 13px 'Helvetica Neue Local', 'Helvetica Neue', Helvetica, Arial, sans-serif;
}
.zexeai-language-picker[data-screen=lock] { margin: 0 auto 12px; }
.zexeai-language-picker[data-screen=home] {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
}
.zexeai-language-picker a {
  display: grid;
  place-items: center;
  min-width: 46px;
  min-height: 38px;
  color: #f1f3f5;
  text-decoration: none;
  text-shadow: 0 1px #000;
}
.zexeai-language-picker a + a { border-left: 1px solid #fff4; }
.zexeai-language-picker a[aria-current] {
  color: #151b23;
  text-shadow: 0 1px #fff9;
  background: linear-gradient(#edf1f5, #aebbc8);
}
.zexeai-language-picker a:focus-visible { outline: 2px solid #61c7f6; outline-offset: -3px; }
`

function installMirrorLanguageControls(source) {
  if (!source.includes('data-zexeai-home-dock') || source.includes('function renderMirrorLanguagePicker(')) return source
  const lockSlot = 'g(z,c(D,{get when(){return!1},get children(){var S=Yj();return p(()=>F(S,"href","/portfolio/")),S}}),null),'
  const homeSlot = 'g(Y,c(bj,{get page(){return e.page},count:Rl,get onSelect(){return e.onPageChange}})),'
  if (source.split(lockSlot).length !== 2 || source.split(homeSlot).length !== 2) {
    throw new Error('The language controls could not be placed on the lock screen and Home Screen.')
  }
  const style = 'const mirrorLanguageStyle=document.createElement("style");mirrorLanguageStyle.textContent=' +
    JSON.stringify(mirrorLanguageStyle) + ';document.head.append(mirrorLanguageStyle);\n'
  return renderMirrorLanguagePicker.toString() + '\n' + style + source
    .replace(lockSlot, 'g(z,renderMirrorLanguagePicker("lock"),null),')
    .replace(homeSlot, () => homeSlot +
      'g(Y,c(D,{get when(){return !$()&&!e.editing&&e.page===1},get children(){return renderMirrorLanguagePicker("home")}}),null),')
}

function installMirrorLanguageBootstrap(client) {
  const bootstrap = '<script id="zexeai-mirror-language">(' + initializeMirrorLanguage.toString() + ')();</script>'
  for (const file of readdirSync(client, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || !file.name.endsWith('.html')) continue
    const path = join(file.parentPath, file.name)
    const html = readFileSync(path, 'utf8')
    if (html.includes('id="zexeai-mirror-language"') ||
        !/(?:src="\/assets\/phone-[\w-]+\.js"|<a\b[^>]*\bhreflang=["'](?:ru|en)["'])/.test(html)) continue
    const charset = /<meta\s+charset=["'][^"']+["'][^>]*>/i
    if (!charset.test(html)) throw new Error('The language bootstrap could not be placed in ' + path)
    writeFileSync(path, html.replace(charset, tag => tag + '\n' + bootstrap))
  }
}

export function installSantaiMirrorUpdates(client) {
  const gallery = join(client, 'zexeai', 'gallery')
  for (const extension of ['mp4', 'jpg']) {
    const name = squareSantaiClip + '.' + extension
    copyFileSync(new URL('./' + name, import.meta.url), join(gallery, name))
  }
  transformPhoneModules(client, source => {
    const updated = startMusicDirectly(installTelegramWall(updateMirrorCopy(installCalendarAgenda(useSquareSantaiVideo(restoreHomeUnlock(source))))))
    return installMirrorLanguageControls(stabilizeHomeIcons(installPortfolioNavigation(updated)))
  })
  installMirrorLanguageBootstrap(client)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  installSantaiMirrorUpdates(resolve(process.argv[2]))
}
