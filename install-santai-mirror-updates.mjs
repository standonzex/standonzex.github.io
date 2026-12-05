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

function renderTelegramBackButton(createButton, onBack, pollIds, fill) {
  const button = createButton(() => {
    if (button.disabled) return
    button.disabled = true
    const url = new URL(window.location.href)
    if (['/', '/en', '/en/'].includes(url.pathname) && pollIds.includes(url.searchParams.get('poll'))) {
      url.searchParams.delete('poll')
      window.history.replaceState(window.history.state, '', url)
    }
    onBack()
  })
  button.classList.add('zexeai-telegram-back')
  button.style.setProperty('--zexeai-telegram-back-fill', fill)
  if (!document.getElementById('zexeai-telegram-back-style')) {
    const style = document.createElement('style')
    style.id = 'zexeai-telegram-back-style'
    style.textContent = `
      .zexeai-telegram-back {
        position: relative;
        isolation: isolate;
        min-width: 72px;
        min-height: 44px;
        gap: 7px;
        touch-action: manipulation;
        background: transparent !important;
        box-shadow: none !important;
      }
      .zexeai-telegram-back::before {
        content: '';
        position: absolute;
        inset: 6px 0;
        border-radius: inherit;
        background: var(--zexeai-telegram-back-fill);
        box-shadow: inset 0 .6px 1.6px #000b, 0 .8px 0 #ffffff47;
        z-index: -1;
        pointer-events: none;
      }
      .zexeai-telegram-back::after {
        content: '';
        order: -1;
        width: 7px;
        height: 7px;
        border-left: 2px solid white;
        border-bottom: 2px solid white;
        transform: rotate(45deg);
        pointer-events: none;
      }
      .zexeai-telegram-back:active::before { filter: brightness(.9); }
      .zexeai-telegram-back:focus-visible { outline: 2px solid #fff; outline-offset: -3px; }
    `
    document.head.append(style)
  }
  return button
}

function finishTelegramProfile(page, english) {
  page.querySelector('.tw-projects')?.remove()
  const status = page.querySelector('.tw-identity p')
  if (status) {
    status.textContent = (english
      ? ['I build Telegram bots.', 'I shred the news.', 'I love the old web.']
      : ['Делаю ботов для Telegram.', 'Пускаю новости в шредер.', 'Люблю старый интернет.']
    ).join('\n')
    Object.assign(status.style, { whiteSpace: 'pre-line', fontSize: '15px', lineHeight: '1.4' })
  }
  return page
}

function installTelegramWall(source) {
  if (source.includes('function renderTelegramPoll(') || !source.includes('title:"Telegram"')) return source
  const start = source.indexOf(',gV=()=>c(op,{title:"Telegram",')
  const end = source.indexOf(';te(["click"]);var hV=', start)
  const profile = 'c(gV,{})'
  const initialApp = 'Em=e=>{if(ep(e))return sh;'
  if (start < 0 || end < 0 || source.split(profile).length !== 2 || source.split(initialApp).length !== 2) {
    throw new Error('Could not identify the existing Telegram application.')
  }
  const pollIds = JSON.stringify(telegramPollConfig.map(poll => poll.id))
  const component = ',gV=props=>c(op,{title:"Telegram",get leading(){return renderTelegramBackButton(onClick=>c(pt,{title:N("Назад","Back"),tone:"blueGray",onClick}),props.onBack,' +
    pollIds + ',mn.buttonTone.blueGray)},get children(){return c(_e,{class:"telegram-profile zexe-wall h-full w-full",get children(){const page=((' +
    'createTelegramPoll)=>(' + renderTelegramPoll.toString() + ')(props,{asset:me,profile:Ki,profileName:rb,photos:uV,projects:[]},document.documentElement.lang==="en",' +
    JSON.stringify(telegramWallStyles) + ',' + JSON.stringify(telegramPollConfig) + '))(' + createTelegramPoll.toString() + ');return finishTelegramProfile(page,document.documentElement.lang==="en")}})}})'
  const helpers = [renderTelegramBackButton, finishTelegramProfile].map(String).join('\n')
  return (helpers + '\n' + source.slice(0, start) + component + source.slice(end))
    .replace(profile, () => 'c(gV,{onBack:se,onOpenProject:ve})')
    .replace(initialApp, () => initialApp + 'if((e==="/"||e==="/en/"||e==="/en")&&' +
      pollIds + '.includes(new URLSearchParams(window.location.search).get("poll")))return qy;')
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
      'g(Y,c(D,{get when(){return !$()&&!e.editing&&e.page>=1},get children(){return renderMirrorLanguagePicker("home")}}),null),')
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

function bindEarlyDemoBack(selector, message) {
  if (window.parent === window) return
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey || !event.target.closest?.(selector)) return
    event.preventDefault()
    window.parent.postMessage(message, window.location.origin)
  })
}

function installEarlyDemoBack(client) {
  const demos = [
    ['again/index.html', '.chat-header .back', 'zexeai:again:close'],
    ['pulp/ru.html', '.pulp-header .pulp-back', 'zexeai:pulp:close'],
    ['pulp/en.html', '.pulp-header .pulp-back', 'zexeai:pulp:close'],
  ]
  for (const [route, selector, message] of demos) {
    const path = join(client, 'zexeai', route)
    const html = readFileSync(path, 'utf8')
    const charset = /<meta\s+charset=["'][^"']+["'][^>]*>/i
    if (html.includes('id="zexeai-early-demo-back"')) continue
    if (!charset.test(html)) throw new Error('Could not install the demo Back handler in ' + route)
    const handler = '<script id="zexeai-early-demo-back">(' + bindEarlyDemoBack.toString() +
      ')(' + JSON.stringify(selector) + ',' + JSON.stringify(message) + ');</script>'
    writeFileSync(path, html.replace(charset, tag => tag + '\n' + handler))
  }
}

function versionEmbeddedDemoPages(source) {
  return source
    .replace('/zexeai/again/index.html?v=steady-backup${', '/zexeai/again/index.html?v=steady-backup-back${')
    .replace('/zexeai/pulp/${yb()?"en":"ru"}.html?v=review-actions`', '/zexeai/pulp/${yb()?"en":"ru"}.html?v=review-actions-back`')
}

const publishedNotesEnglish = {
  "zexeai-telegram-80": [
    [
      "⌘ у меня теперь есть сайт))\n\nсобрала santAI, agAIn и PULP в одном месте. можно открыть проекты, попробовать демо прямо в браузере и перейти к ботам.\n\nа выглядит всё как старый айфон. те самые объёмные иконки, кнопки, знакомые экраны. кажется, по этому каналу уже понятно, что со старой техникой у меня отдельная любовь)\n\nтеперь на вопрос «а что ты вообще делаешь?» можно просто скинуть одну ссылку. удобно, потому что проектов становится больше, а объяснять каждый в переписке — это уже отдельный проект))\n\n→ зайти и потыкать (https://zexeai.dpdns.org/)\n\nесли где-то непонятно, куда нажимать, или что-то сломалось — напишите мне (https://t.me/zexeAI?direct).\n\ndocument.title = \"zexeAI\";\n\nhttps://t.me/zexeAI/80",
      "⌘ I have a website now :))\n\nI put santAI, agAIn and PULP in one place. You can open the projects, try the demos right in your browser and go straight to the bots.\n\nIt all looks like an old iPhone. Those glossy icons, buttons and familiar screens are back. If you've been following this channel, you probably already know I have a soft spot for old tech :)\n\nNow when someone asks, “So what do you actually make?”, I can send one link. Handy, because the list keeps growing and explaining every project in a chat is practically a project of its own :))\n\n→ Open the site and have a look (https://zexeai.dpdns.org/)\n\nIf you're not sure where to tap or something breaks, drop me a message (https://t.me/zexeAI?direct).\n\ndocument.title = \"zexeAI\";\n\nhttps://t.me/zexeAI/80"
    ],
    [
      "⌘ у меня теперь есть сайт))\n\nсобрала santAI, agAIn и PULP в одном месте. можно открыть проекты, попробовать демо прямо в браузере и перейти к ботам.\n\nа выглядит всё как старый айфон. те самые объёмные иконки, кнопки, знакомые экраны. кажется, по этому каналу уже понятно, что со старой техникой у меня отдельная любовь)\nтеперь на вопрос «а что ты вообще делаешь?» можно просто скинуть одну ссылку. удобно, потому что проектов становится больше, а объяснять каждый в переписке — это уже отдельный проект))\n\n→ зайти и потыкать\n\nесли где-то непонятно, куда нажимать, или что-то сломалось — напишите мне.\ndocument.title = \"zexeAI\";\n\nhttps://t.me/zexeAI/80",
      "⌘ I have a website now :))\n\nI put santAI, agAIn and PULP in one place. You can open the projects, try the demos right in your browser and go straight to the bots.\n\nIt all looks like an old iPhone. Those glossy icons, buttons and familiar screens are back. If you've been following this channel, you probably already know I have a soft spot for old tech :)\n\nNow when someone asks, “So what do you actually make?”, I can send one link. Handy, because the list keeps growing and explaining every project in a chat is practically a project of its own :))\n\n→ Open the site and have a look (https://zexeai.dpdns.org/)\n\nIf you're not sure where to tap or something breaks, drop me a message (https://t.me/zexeAI?direct).\n\ndocument.title = \"zexeAI\";\n\nhttps://t.me/zexeAI/80"
    ]
  ],
  "zexeai-telegram-79": [
    [
      "❄︎ санта теперь полиглот))\n\nперевела santAI ещё на 16 языков. вместе с русским и английским теперь их 18. немного увлеклась, да)\n\nиспанский, португальский, французский, немецкий, украинский и ещё куча других. можно собрать друзей в одну игру, а приложение каждый откроет на удобном ему языке.\n\nты заполняешь анкету на русском, друг разбирается с кнопками на французском. игра у вас общая, язык интерфейса каждый выбирает себе.\n\nесли давно хотели позвать в тайного санту свою международную компанию — вот повод написать в общий чат))\n\nесли заметите странную формулировку в переводе — пришлите мне (https://t.me/zexeAI?direct), поправлю.\n\n→ собрать своих в santAI (https://t.me/SECRETsantai_bot)\n\nawait loadLanguage(lang);\n\nhttps://t.me/zexeAI/79",
      "❄︎ Santa speaks 18 languages\n\nI translated santAI into 16 more languages. With Russian and English, that makes 18. I got a little carried away, yes :)\n\nThere's Spanish, Portuguese, French, German, Ukrainian and plenty more. You can bring your friends into one game, and everyone can open the app in the language they're comfortable with.\n\nYou fill out your profile in Russian, your friend finds their way around the buttons in French. You're in the same game, and each of you chooses your own interface language.\n\nIf you've been meaning to invite your international friends to Secret Santa, here's your excuse to message the group chat :))\n\nIf any of the translations sound odd, send them to me (https://t.me/zexeAI?direct) and I'll fix them.\n\n→ Get your group together in santAI (https://t.me/SECRETsantai_bot)\n\nawait loadLanguage(lang);\n\nhttps://t.me/zexeAI/79"
    ]
  ],
  "zexeai-telegram-78": [
    [
      "❄︎ Санта теперь ходит с вами\n\nдобавила в santAI маленького пиксельного Санту. открываешь анкету, переходишь в сообщения — он перебегает следом и находит, где присесть)\n\nсидит на краю карточки, болтает ногами, иногда подмигивает. теперь у него свой маршрут по приложению))\n\nзайти к Санте → https://t.me/SECRETsantai_bot\n\nsanta.move_to(page); santa.sit()\n\nhttps://t.me/zexeAI/78",
      "❄︎ Santa follows you around\n\nI added a little pixel Santa to santAI. Open your profile or head to Messages and he'll run after you and find somewhere to sit :)\n\nHe perches on the edge of the card, swings his legs and sometimes winks. Now he's got his own route through the app :))\n\nGo see Santa → https://t.me/SECRETsantai_bot\n\nsanta.move_to(page); santa.sit()\n\nhttps://t.me/zexeAI/78"
    ],
    [
      "❄︎ Санта теперь ходит с вами\n\nдобавила в santAI маленького пиксельного Санту. открываешь анкету, переходишь в сообщения — он перебегает следом и находит, где присесть)\n\nсидит на краю карточки, болтает ногами, иногда подмигивает. теперь у него свой маршрут по приложению))\nзайти к Санте →\nsanta.move_to(page); santa.sit()\n\nhttps://t.me/zexeAI/78",
      "❄︎ Santa follows you around\n\nI added a little pixel Santa to santAI. Open your profile or head to Messages and he'll run after you and find somewhere to sit :)\n\nHe perches on the edge of the card, swings his legs and sometimes winks. Now he's got his own route through the app :))\n\nGo see Santa → https://t.me/SECRETsantai_bot\n\nsanta.move_to(page); santa.sit()\n\nhttps://t.me/zexeAI/78"
    ]
  ],
  "zexeai-telegram-76": [
    [
      "⌘ ну всё, подаюсь на конкурсы)\n\nотправила agAIn, santAI и PULP на Code & Create Award. для PULP ещё подала заявки на инди-показы Lone Wulf и Players Beacon.\n\nа в каталогах у нас уже девять опубликованных карточек))\n\nTechTools: agAIn (https://techtools.cz/tools/launchpad/?tool=15478) · santAI (https://techtools.cz/tools/launchpad/?tool=15471) · PULP (https://techtools.cz/tools/launchpad/?tool=15479)\n\nTeleSeeker: agAIn (https://teleseeker.com/b/again_app) · santAI (https://teleseeker.com/b/secretsantai_bot) · PULP (https://teleseeker.com/b/pulpnews_bot)\n\nTelegramDir: agAIn (https://telegramdir.com/bot/agAIn_app) · santAI (https://telegramdir.com/bot/SECRETsantai_bot) · PULP (https://telegramdir.com/bot/PULPnews_bot)\n\nв IndexAll все три заявки пока на модерации. для santAI ещё запланирован запуск на LaunchSquare.\n\nнепривычно открывать чужой сайт и видеть там свои значки. сама же отправляла, а всё равно: о, это моё))\n\nтеперь жду ответы по конкурсам. буду показывать, что из этого получится.\n\nstatus = \"заявки отправлены\"\nwaiting_for_results = True\n\nhttps://t.me/zexeAI/76",
      "⌘ I'm entering some contests :)\n\nI submitted agAIn, santAI and PULP to the Code & Create Award. I also applied to the Lone Wulf and Players Beacon indie showcases with PULP.\n\nAnd we've already got nine listings live in directories :))\n\nTechTools: agAIn (https://techtools.cz/tools/launchpad/?tool=15478) · santAI (https://techtools.cz/tools/launchpad/?tool=15471) · PULP (https://techtools.cz/tools/launchpad/?tool=15479)\n\nTeleSeeker: agAIn (https://teleseeker.com/b/again_app) · santAI (https://teleseeker.com/b/secretsantai_bot) · PULP (https://teleseeker.com/b/pulpnews_bot)\n\nTelegramDir: agAIn (https://telegramdir.com/bot/agAIn_app) · santAI (https://telegramdir.com/bot/SECRETsantai_bot) · PULP (https://telegramdir.com/bot/PULPnews_bot)\n\nAll three submissions are still under review at IndexAll. There's also a LaunchSquare release scheduled for santAI.\n\nIt feels strange to open someone else's site and see my own icons there. I submitted them myself and still think, “Oh, that's mine!” :))\n\nNow I'm waiting to hear back from the contests. I'll show you how it goes.\n\nstatus = \"applications submitted\"\nwaiting_for_results = True\n\nhttps://t.me/zexeAI/76"
    ]
  ],
  "zexeai-telegram-74": [
    [
      "❄︎ спросить и не спалиться\n\nмы с друзьями в Таиланде думаем сыграть в тайного санту. и я уже представляю этот очень незаметный вопрос в личку: «слушай, а какой размер футболки ты носишь?»))\n\nтак что добавила в santAI (https://t.me/SECRETsantai_bot) анонимные сообщения. можно всё уточнить у своего получателя — он увидит вопрос от тайного санты и сможет ответить. вместо моего имени — «твой санта».\n\nещё у нас часть друзей говорит по-русски, часть по-английски. поэтому вопросы и ответы переводятся. я пишу на своём языке, друг получает на своём.\n\nсоздать игру → https://t.me/SECRETsantai_bot\n\nsender = \"тайный санта\"\ntranslate_message(text, \"en\")\n\nhttps://t.me/zexeAI/74",
      "❄︎ Ask without giving it away\n\nMy friends and I in Thailand are thinking about doing Secret Santa. I can already picture this totally inconspicuous DM: “Hey, what size T-shirt do you wear?” :))\n\nSo I added anonymous messages to santAI (https://t.me/SECRETsantai_bot). Ask your recipient whatever you need to know and they'll see a question from their Secret Santa, with the option to reply. My name shows up as “Your Santa”.\n\nSome of our friends speak Russian and some speak English, so questions and replies are translated. I write in my language and my friend gets it in theirs.\n\nCreate a game → https://t.me/SECRETsantai_bot\n\nsender = \"secret santa\"\ntranslate_message(text, \"en\")\n\nhttps://t.me/zexeAI/74"
    ]
  ],
  "zexeai-telegram-73": [
    [
      "⌘ santAI / открыто\n\nобещала поделиться ссылкой 1 декабря — вот она)\n\n→ открыть santAI (https://t.me/SECRETsantai_bot)\n\nзовите своих и играйте. если что-то неудобно или не работает — напишите мне (https://t.me/zexeAI?direct), разберёмся)\n\nhttps://t.me/zexeAI/73",
      "⌘ santAI / open\n\nI promised to share the link on December 1, so here it is :)\n\n→ Open santAI (https://t.me/SECRETsantai_bot)\n\nInvite your people and play. If anything feels awkward or doesn't work, message me (https://t.me/zexeAI?direct) and we'll figure it out :)\n\nhttps://t.me/zexeAI/73"
    ]
  ],
  "zexeai-telegram-72": [
    [
      "❄︎ тайный санта, хо-хо-хо\n\nсделала santAI — Тайного Санту в телеге. можно собрать друзей, семью или коллег и устроить обмен подарками.\n\nкаждый готовит подарок одному человеку из компании. кому именно — определит бот после жеребьёвки. а кто готовит подарок тебе, пока остаётся секретом)\n\nсоздаёте игру, договариваетесь о бюджете и дате, зовёте своих по ссылке. каждый может написать, что хочет получить, добавить виш-лист или сразу предупредить, что дарить не надо.\n\nсвоему получателю можно написать анонимно. если про друга знаешь все сплетни, а размер футболки не знаешь — будет где уточнить) бот передаст вопрос без твоего имени, а ответ придёт обратно.\n\nможно играть и с друзьями, которые сейчас в других городах или странах. в игре есть обычные и цифровые подарки — выбираете, какой формат подходит вашей компании.\n\n1 декабря поделюсь ссылкой. пока можно написать своим: «ну что, в Тайного Санту играем?»\n\nrng = secrets.SystemRandom()\nrng.shuffle(ids)\n\nhttps://t.me/zexeAI/72",
      "❄︎ Secret Santa, ho ho ho\n\nI made santAI, a Secret Santa game in Telegram. Get your friends, family or coworkers together and do a gift exchange.\n\nEveryone prepares a gift for one person in the group. The bot assigns your recipient in the draw. Who's getting a gift for you stays a secret for now :)\n\nCreate a game, agree on a budget and date, and invite your group with a link. Everyone can say what they'd like, add a wishlist, or make it clear up front what not to get them.\n\nYou can message your recipient anonymously. Maybe you know all the gossip about your friend but have no idea what size T-shirt they wear. Now there's somewhere to ask :)\nThe bot passes on your question without your name and sends their reply back to you.\n\nYou can also play with friends who live in other cities or countries. The game supports physical and digital gifts, so choose whichever suits the group.\n\nI'll share the link on December 1. For now, you can message your people: “So, are we doing Secret Santa?”\n\nrng = secrets.SystemRandom()\nrng.shuffle(ids)\n\nhttps://t.me/zexeAI/72"
    ]
  ],
  "zexeai-telegram-69": [
    [
      "⌘ новости обновляются каждый день\n\nесли вдруг вам показалось, что в мире стало слишком спокойно, не переживайте. завтра обязательно произойдёт что-нибудь ещё)\n\nв PULP (https://t.me/PULPnews_bot) новости обновляются ежедневно, так что материал для шредера вряд ли когда-нибудь закончится.\n\nи ещё одна приятная мелочь: все новости моментально переводятся на три языка:\n\n→ русский\n→ українська\n→ english\n\nможно читать новости на удобном языке, выбирать самые интересные и превращать их в произведения сомнительной художественной ценности.\n\nв общем, пока мир производит новости, я обеспечиваю вас материалом для творчества)\n\nhttps://t.me/zexeAI/69",
      "⌘ Fresh news every day\n\nIf it suddenly feels like the world has gone too quiet, don't worry. Something else is bound to happen tomorrow :)\n\nThe news in PULP (https://t.me/PULPnews_bot) updates daily, so the shredder is unlikely to run out of material.\n\nOne more nice little thing. All the stories are translated into three languages right away:\n\n→ Russian\n→ Ukrainian\n→ English\n\nYou can read the news in a language you're comfortable with, pick the most interesting pieces and turn them into works of questionable artistic value.\n\nAs long as the world keeps making news, I'll keep you supplied with something to make art from :)\n\nhttps://t.me/zexeAI/69"
    ]
  ],
  "zexeai-telegram-68": [
    [
      "⌘ новости — в шредер\n\nя сделала PULP. — игру, в которой можно почитать новости, охуеть и отправить их в шредер. думаю, уже на этом моменте мы друг друга понимаем)\n\nновости там настоящие. выбираешь из подборки или приносишь свою ссылку. а дальше начинается самое приятное: пропускаешь лист через шредер, размачиваешь бумагу и замешиваешь из неё массу для лепки.\n\nиз того, что только что бесило, можно слепить что угодно. потом обжечь, раскрасить и поставить на свою полку. хоть вазочку, хоть какую-то непонятную хрень, которая тебе нравится.\n\nа если сохранять это произведение не хочется — можно отнести его в тир и расстрелять. да, я предусмотрела оба настроения)\n\nуже можно попробовать тестовую версию. интересно, что у вас получится и доживёт ли оно до полки.\n\n→ открыть PULP (https://t.me/PULPnews_bot).\n\nimport { shotBrushes } from './shot';\n\nhttps://t.me/zexeAI/68",
      "⌘ Send the news to the shredder\n\nI made PULP., a game where you can read the news, go “what the fuck?”, and shove it into a shredder. I think we understand each other already :)\n\nThe news stories are real. Pick one from the selection or bring your own link. Then comes the fun part. Run the sheet through the shredder, soak the paper, and mix it into pulp you can sculpt with.\n\nTurn whatever just pissed you off into anything you want. Fire it, paint it and put it on your shelf. A little vase, some weird thing you like, whatever.\n\nAnd if you don't feel like keeping your masterpiece, take it to the shooting range and blast it. Yes, I planned for both moods :)\n\nThe test version is ready to try. I'm curious what you'll make and whether it survives long enough to reach the shelf.\n\n→ Open PULP (https://t.me/PULPnews_bot).\n\nimport { shotBrushes } from './shot';\n\nhttps://t.me/zexeAI/68"
    ]
  ],
  "zexeai-telegram-65": [
    [
      "⌘ отправила свою работу команде Telegram\n\nувидела у Дурова объявление Designers × AI (https://t.me/designers/266): можно предложить свою функцию для телеграма, приложив работающий код и видео. и решила зайти со своим любимым — «блин, я не то удалила».\n\nвы уже видели agAIn. он сохраняет публикации и помогает выложить удалённое заново. но мне хотелось пойти дальше: вернуть сам пост на его старое место, с первоначальной датой. особенно если это кружок, который записала прямо в телеге и нигде больше не сохранила.\n\nпоэтому я сделала прототип восстановления через «недавние действия»:\n\n→ находишь удалённую публикацию\n→ нажимаешь «восстановить»\n→ она возвращается туда, где была.\n\nдаже если посту несколько лет. в моей версии на восстановление есть 48 часов с момента удаления, а не публикации.\n\nсобрала рабочий прототип для iPhone и Mac, подготовила код и видео. всё это уже отправила команде Telegram.\n\nна видео показываю свою реализацию. чтобы такая кнопка появилась в настоящих каналах, потребуется поддержка на стороне Telegram — это пока моя заявка на функцию.\n\nвообще я просто хотела вернуть случайно удалённый кружок. теперь вот отправляю исходники команде дурова. немного увлеклась.\n\ntry await transport.restore(request)\n\nhttps://t.me/zexeAI/65",
      "⌘ I sent my work to Telegram\n\nI saw Durov's Designers × AI announcement (https://t.me/designers/266). You could propose a Telegram feature with working code and a video. I decided to go with my old favorite: “Damn, I deleted the wrong thing.”\n\nYou've already seen agAIn. It saves posts and lets you republish something that got deleted. I wanted to go further and bring the very same post back to its old spot with the original date. Especially if it's a video message I recorded straight into Telegram without saving it anywhere else.\n\nSo I prototyped recovery through Recent Actions:\n\n→ Find the deleted post\n→ Tap Restore\n→ It goes back where it was.\n\nEven if the post is years old. In my version, you have 48 hours from when it was deleted to restore it, regardless of when it was published.\n\nI built a working prototype for iPhone and Mac, put together the code and video, and sent everything to the Telegram team.\n\nThe video shows my implementation. For that button to work in real channels, Telegram would need to support it on their side. For now, it's my feature proposal.\n\nI just wanted to recover a video message I'd deleted by accident. Now I'm sending source code to Durov's team. I got a little carried away.\n\ntry await transport.restore(request)\n\nhttps://t.me/zexeAI/65"
    ]
  ],
  "zexeai-telegram-64": [
    [
      "⌘ agAIn — можно пользоваться\n\nвсё, выпускаю бота, который появился из-за моего «блиiиiн, я не то удалила».\n\nagAIn делает резервную копию канала и помогает вернуть удалённые публикации: кружки, фото, видео, тексты и голосовые.\n\nподключаете канал — новые посты сохраняются автоматически. если что-то случайно удалили, находите сохранённую публикацию в боте и возвращаете её в канал.\n\nзапустить agAIn  (https://t.me/agAIn_app)→\n\nначать лучше до удаления: то, что бот не успел сохранить, он не вернёт. восстановленная публикация появится как новый пост.\n\nкак это работает, уже показала на видео:\nвернуть удалённое (https://t.me/zexeAI/60) · резервная копия канала (https://t.me/zexeAI/62)\n\nзаходите, пробуйте. если что-то непонятно или работает не так — пишите мне.\n\nhttps://t.me/zexeAI/64",
      "⌘ agAIn is live\n\nI'm releasing the bot that started with me saying, “Daaamn, I deleted the wrong thing.”\n\nagAIn backs up your channel and helps you recover deleted posts, including video messages, photos, videos, text and voice notes.\n\nConnect your channel and new posts are saved automatically. If you accidentally delete something, find the saved post in the bot and bring it back to your channel.\n\nLaunch agAIn (https://t.me/agAIn_app) →\n\nIt's best to set it up before you delete anything. The bot can only recover posts it saved, and each one is restored as a new post.\n\nI've already shown how it works on video:\nRecover a deleted post (https://t.me/zexeAI/60) · Back up a channel (https://t.me/zexeAI/62)\n\nGive it a try. If anything's unclear or doesn't work the way you expect, message me.\n\nhttps://t.me/zexeAI/64"
    ]
  ],
  "zexeai-telegram-62": [
    [
      "⌘ у канала теперь есть запасная копия\n\nв прошлом видео я показала, как agAIn возвращает удалённые публикации. теперь — откуда он вообще их берёт.\n\nв боте можно создать резервную копию канала. публикации сохраняются в отдельный закрытый канал: тексты, фотографии с подписями, видео, кружки и голосовые.\n\nэто можно открыть и посмотреть прямо в Telegram. без скачивания какой-то папки, в которой потом лежат «видео_финал», «видео_финал2» и ещё 300 файлов без контекста.\n\nновые посты дальше сохраняются автоматически. не нужно после каждой публикации вспоминать, что её бы ещё куда-нибудь скопировать.\n\nя добавила это, чтобы случайное удаление не превращалось в поиски по галерее и попытки заново собрать пост по памяти. если публикация успела сохраниться, agAIn сможет вернуть её в канал.\n\nна видео показываю, как создать такую копию. пусть лучше лежит и не пригодится, чем однажды очень понадобится, а её нет.\n\nhttps://t.me/zexeAI/62",
      "⌘ The channel has a backup\n\nIn the last video I showed how agAIn recovers deleted posts. Here's where it gets them from.\n\nYou can back up a channel in the bot. It saves posts in a separate private channel, including text, photos with captions, videos, video messages and voice notes.\n\nYou can open and browse the backup right in Telegram. There's no folder to download with “video_final”, “video_final2” and 300 other files with no context.\n\nNew posts are saved automatically. You don't have to remember to copy them somewhere every time you publish.\n\nI added this so accidentally deleting a post doesn't mean digging through the camera roll and trying to piece it together from memory. If the post was backed up, agAIn can bring it back to your channel.\n\nThe video shows how to create the backup. I'd rather have it sit there unused than desperately need it one day and find it isn't there.\n\nhttps://t.me/zexeAI/62"
    ]
  ],
  "zexeai-telegram-61": [
    [
      "⌘ agAIn / скоро\n\nанонс — время анонса\n19 ноября · 00:00 МСК\n\nнажми на отсчёт, чтобы поставить напоминание.\n\nhttps://t.me/zexeAI/61",
      "⌘ agAIn / coming soon\n\nAnnouncement time\nNovember 19 · 12:00 a.m. Moscow time\n\nTap the countdown to set a reminder.\n\nhttps://t.me/zexeAI/61"
    ]
  ],
  "zexeai-telegram-60": [
    [
      "⌘ agAIn — вернуть удалённое\n\nменя бесит, что случайно удалить кружок из канала можно за секунду. а вернуть его обратно — уже нет.\n\nв «недавних действиях» его ещё можно посмотреть, но кнопки «восстановить в канал» там нет. ну спасибо, хоть попрощаться дали.\n\nпоэтому я начала делать agAIn — бота, который поможет вернуть удалённое без перезаписи кружков и поисков файлов по всей галерее.\n\nтеперь это работает: находишь публикацию в боте, смотришь её, нажимаешь «восстановить» — и она снова в канале. на видео показываю весь процесс.\n\nтак можно вернуть кружки, фото, видео, текст и голосовые.\n\nесть одно условие: бот должен сохранить публикацию до удаления. она появится как новый пост — с новой датой, без прежних просмотров и реакций.\n\nпро создание резервной копии канала покажу отдельно, в следующем видео.\n\nhttps://t.me/zexeAI/60",
      "⌘ agAIn / recover a deleted post\n\nIt drives me mad that you can delete a video message from a channel by accident in a second, and bringing it back is a whole other story.\n\nYou can still see it in Recent Actions, but there's no “Restore to channel” button. Well, thanks for letting me say goodbye, I guess.\n\nThat's why I started making agAIn, a bot that helps recover deleted posts without recording video messages again or digging through your entire camera roll.\n\nIt's working now. Find the post in the bot, check it and tap Restore. It's back in the channel. The video shows the whole process.\n\nYou can recover video messages, photos, videos, text and voice notes this way.\n\nThere's one condition. The bot has to save the post before it's deleted. It comes back as a new post, with a new date and no previous views or reactions.\n\nI'll show how to back up a channel separately in the next video.\n\nhttps://t.me/zexeAI/60"
    ]
  ],
  "zexeai-telegram-56": [
    [
      "⌘ красивый цвет хочу. жить в салоне не хочу\n\nсохраняешь фото, узнаёшь цену, записываешься. а потом выясняется, что поддерживать этот цвет — ещё один пункт в расписании. так, а вот это в планы не входило.\n\nя бы до записи спросила, что будет после первого визита:\n\n→ как будет выглядеть цвет, когда отрастут корни?\n→ как часто его придётся обновлять и сколько это стоит?\n→ какой уход нужен дома — и что из этого у меня уже есть?\n\nесли ты готова приходить раз в несколько месяцев, скажи об этом сразу. вместе с пожеланием «хочу вот такой оттенок». это тоже часть запроса.\n\nа мастер может показать варианты и объяснить разницу: где понадобятся более частые визиты, а где можно сделать перерыв подольше. так человеку проще выбрать под свою жизнь.\n\nи попроси фото похожего окрашивания спустя время, если у мастера они есть. интересно же, как с этим ходить между визитами.\n\nкрасивый цвет — да. неожиданная вторая аренда за его поддержание — хотелось бы обсудить заранее.\n\nannual_cost = first_visit + sum(followups)\n\nhttps://t.me/zexeAI/56",
      "⌘ Great color, fewer salon trips\n\nYou save a photo, get a quote, book an appointment. Then you find out keeping that color is one more thing on your calendar. That wasn't part of the plan.\n\nBefore booking, I'd ask what happens after the first visit:\n\n→ What will the color look like when the roots grow out?\n→ How often does it need refreshing and how much does that cost?\n→ What care does it need at home, and what do I already have?\n\nIf you can only come in every few months, say so up front along with “I'd like this shade.” That's part of the brief too.\n\nYour colorist can show you some options and explain the difference. Some need more visits, others can go longer between appointments. That makes it easier to choose something that fits your life.\n\nAsk for a photo of a similar color a while after the appointment, if your colorist has one. It's worth seeing what it'll look like between visits.\n\nGreat color, yes. A surprise second rent payment to keep it looking good? I'd like to talk about that in advance.\n\nannual_cost = first_visit + sum(followups)\n\nhttps://t.me/zexeAI/56"
    ]
  ],
  "zexeai-telegram-54": [
    [
      "Видеокружок\n\nhttps://t.me/zexeAI/54",
      "Video message\n\nhttps://t.me/zexeAI/54"
    ],
    [
      "Публикация в Telegram\n\nhttps://t.me/zexeAI/54",
      "Telegram post\n\nhttps://t.me/zexeAI/54"
    ]
  ],
  "zexeai-telegram-50": [
    [
      "⌘ откуда у hAIr эти цвета\n\nдля дизайна hAIr я взяла за основу японскую книгу Санзо Вада «A Dictionary of Color Combinations». она как раз на картинке.\n\nмне нравится смотреть, как цвета меняются рядом друг с другом. отдельно оттенок может вообще не цеплять, а потом добавляешь к нему второй — всё, нравится, беру.\n\nвот, например, тёплый оранжевый и глубокий синий. из таких сочетаний и собираю цветовую основу приложения.\n\nдальше уже примеряю их к макетам: что оставить фоном, чем выделить кнопку, как различать направления «волосы» и «брови».\n\nхочется, чтобы цвет помогал ориентироваться: открыл экран, увидел нужный блок, понял, куда нажать. и чтобы на всё это было приятно смотреть, конечно.\n\n:root {\n  --accent: #f99d1b;\n  --ink: #12354e;\n}\n\nhttps://t.me/zexeAI/50",
      "⌘ Where hAIr gets its colors\n\nI based hAIr's design on the Japanese book A Dictionary of Color Combinations by Sanzo Wada. That's the book in the picture.\n\nI like seeing how colors change next to each other. A shade might do nothing for me on its own, and then I put another one beside it and think, “Yes, I'm using that.”\n\nWarm orange and deep blue, for example. Pairings like these are the basis for the app's palette.\n\nThen I try them in the layouts. Which should be the background? What should I use to make a button stand out? How do I tell the Hair and Brows sections apart?\n\nI'd like color to help you find your way. Open a screen, spot the section you need, and know where to tap. It should be nice to look at, of course.\n\n:root {\n  --accent: #f99d1b;\n  --ink: #12354e;\n}\n\nhttps://t.me/zexeAI/50"
    ]
  ],
  "zexeai-telegram-47": [
    [
      "⌘ «я красилась в коричневый»\n\n— какой краской?\n— не помню.\n— а оттенок?\n— коричневый.\n— номер оттенка?\n— у него был номер?\n\nзнакомая ситуация?\n\nлюди могут годами красить волосы, менять бренды, смешивать оттенки, а потом не помнить даже название последней краски.\n\nиногда помнят цвет коробки, девушку на упаковке и в каком магазине покупали. но не то, что было внутри.\n\nи это проблема не только для мастера. история окрашиваний напрямую влияет на то, что можно сделать с волосами дальше.\n\n«я один раз красилась в тёмный» и «я два года красилась в тёмный каждый месяц» — две совершенно разные истории, даже если сейчас волосы выглядят одинаково.\n\nпоэтому маленькая привычка: фотографируйте краску, сохраняйте номер оттенка и дату окрашивания. если красились в салоне — попросите мастера записать формулу.\n\nпамять может подвести. пигмент в волосах — остаться.\n\nи нет, «коробка вроде была золотая» — это не название оттенка.\n\nassert None is not False\n\nhttps://t.me/zexeAI/47",
      "⌘ “I dyed it brown”\n\n“Which dye?”\n“I don't remember.”\n“What shade?”\n“Brown.”\n“What was the shade number?”\n“It had a number?”\n\nSound familiar?\n\nPeople can spend years coloring their hair, changing brands and mixing shades, only to forget the name of the last dye they used.\n\nSometimes they remember the color of the box, the woman on the packaging and which shop they bought it from, but not what was inside.\n\nThat's a problem for more than just the colorist. Your color history affects what you can do with your hair next.\n\n“I dyed it dark once” and “I dyed it dark every month for two years” are completely different histories, even if the hair looks the same now.\n\nHere's a small habit to try. Take a picture of the dye and save the shade number and date. If you go to a salon, ask your colorist to write down the formula.\n\nYour memory can fail you. The pigment can stay right there in your hair.\n\nAnd no, “I think the box was gold” isn't a shade name.\n\nassert None is not False\n\nhttps://t.me/zexeAI/47"
    ]
  ],
  "zexeai-telegram-46": [
    [
      "⌘ одна краска. два разных результата.\n\nподруга покрасилась в идеальный холодный коричневый. ты узнала бренд, купила тот же оттенок, повторила всё по инструкции.\n\nу неё — красивый холодный цвет. у тебя — рыжина, пятна или вообще почти ничего не изменилось.\n\nвопрос: что пошло не так?\n\nдело не обязательно в краске. просто у вас разные волосы. и речь не только о натуральном цвете.\n\nнапример, у подруги до окрашивания был осветлённый блонд, а у тебя — несколько слоёв тёмной краски за последние два года.\n\nодин и тот же краситель на такой базе может дать совершенно разный результат.\n\nволосы не обнуляются после каждого окрашивания. старый искусственный пигмент может оставаться в длине, осветлённые участки иначе воспринимают цвет, а пористые концы иногда окрашиваются интенсивнее остальных волос.\n\nпоэтому знать номер краски недостаточно. важно понимать, на какие волосы её собираются наносить.\n\nи именно поэтому мастер спрашивает, чем ты красилась раньше, даже если это было год назад.\n\nформулу можно повторить. чужую историю волос — нет.\n\nresult = analyse(case, theory)\n\nhttps://t.me/zexeAI/46",
      "⌘ Same dye, different results\n\nYour friend dyes her hair the perfect cool brown. You find out the brand, buy the same shade and follow the instructions exactly.\n\nShe gets a lovely cool color. Yours turns brassy, goes patchy, or barely changes at all.\n\nSo what went wrong?\n\nIt doesn't have to be the dye. You have different hair, and it's about more than your natural color.\n\nSay your friend started with lightened blonde hair, while yours has a few layers of dark dye from the last two years.\n\nThe same dye can give completely different results on those starting colors.\n\nYour hair doesn't reset after every color treatment. Old artificial pigment can stay in the lengths, lightened areas can take color differently, and porous ends can sometimes absorb more color than the rest of the hair.\n\nSo the dye number by itself isn't enough. It matters what hair you're putting it on.\n\nThat's why your colorist asks what you've used before, even if it was a year ago.\n\nYou can copy a formula. You can't copy someone else's hair history.\n\nresult = analyse(case, theory)\n\nhttps://t.me/zexeAI/46"
    ]
  ],
  "zexeai-telegram-42": [
    [
      "⌘ а вот и hAIr\n\nпоказываю, как будет выглядеть приложение на телефоне, планшете и компьютере. мне уже хочется нажать «начать» и всё потыкать.\n\nна входе выбираешь, зачем пришла. хочешь разобраться в окрашивании с нуля — идёшь в обучение. уже работаешь с волосами — выбираешь режим мастера.\n\nу новичка дальше будут объяснения и примеры, у мастера — работа с формулами и история клиентов. чтобы каждый мог заниматься своей задачей.\n\nна картинке пока макеты стартового экрана. hAIr ещё в разработке, а это первый взгляд на то, как всё будет выглядеть.\n\n<meta name=\"viewport\"\n  content=\"width=device-width,\n  initial-scale=1, viewport-fit=cover\">\n\nhttps://t.me/zexeAI/42",
      "⌘ Here comes hAIr\n\nHere's how the app will look on a phone, tablet and computer. I already want to press Start and tap on everything.\n\nFirst you choose what you're here for. Want to learn about color from scratch? Pick the learning mode. Already working with hair? Pick the professional mode.\n\nBeginners get explanations and examples. Professionals get tools for formulas and client histories. Each can get on with what they came to do.\n\nThese are mockups of the opening screen. hAIr is still in development, and this is a first look at how it'll all feel.\n\n<meta name=\"viewport\"\n  content=\"width=device-width,\n  initial-scale=1, viewport-fit=cover\">\n\nhttps://t.me/zexeAI/42"
    ]
  ],
  "zexeai-telegram-36": [
    [
      "⌘ navigation.exe\n\nпосты и проекты — чтобы не искать по всему каналу.\n\n○ ну что, привет (https://t.me/zexeAI/5)\n→ zexeai.dpdns.org (https://zexeai.dpdns.org/)\n\n────────────\n01 / hAIr🫥\n\nпро окрашивание: для новичков и мастеров.\n\nпро приложение\n→ что я делаю и для кого (https://t.me/zexeAI/6)\n→ как выглядит hAIr (https://t.me/zexeAI/42)\n→ откуда эти цвета (https://t.me/zexeAI/50)\n\nперед окрашиванием\n→ как объяснить «хочу как на фото (https://t.me/zexeAI/23)\n→ одна краска, разный результат (https://t.me/zexeAI/46)\n→ если не помнишь, чем красилась (https://t.me/zexeAI/47)\n→ визиты, уход и расходы (https://t.me/zexeAI/56)\n\n────────────\n02 / agAIn ↗ открыть бота (https://t.me/agAIn_app)\n\nрезервные копии каналов и возврат удалённых постов.\nуже можно пользоваться.\n\n□ знакомство и запуск (https://t.me/zexeAI/64)\n□ как вернуть удалённый пост (https://t.me/zexeAI/60)\n□ как сделать резервную копию (https://t.me/zexeAI/62)\n\n────────────\n03 / PULP. ↗ открыть игру (https://t.me/PULPnews_bot)\n\nигра, в которой новости становятся материалом для лепки.\nможно попробовать тестовую версию.\n\n△ новости — в шредер (https://t.me/zexeAI/68)\n△ обновление и три языка (https://t.me/zexeAI/69)\n\n────────────\n04 / santAI ↗ открыть игру (https://t.me/SECRETsantai_bot)\n\nтайный санта для своих — обмен подарками в Telegram.\n\n❄︎ тайный санта, хо-хо-хо (https://t.me/zexeAI/72)\n❄︎ запуск — можно играть (https://t.me/zexeAI/73)\n❄︎ спросить и не спалиться (https://t.me/zexeAI/74)\n❄︎ санта теперь ходит с вами (https://t.me/zexeAI/78)\n❄︎ санта теперь полиглот — 18 языков (https://t.me/zexeAI/79)\n\n────────────\nещё в канале:\n\n○ моя работа для конкурса Telegram (https://t.me/zexeAI/65)\n○ подаюсь на конкурсы — где уже есть проекты (https://t.me/zexeAI/76)\n○ у меня теперь есть сайт (https://t.me/zexeAI/80)\n\n────────────\nвопросы, идеи или что-то не работает?  \n\n➤ написать мне (https://t.me/zexeAI?direct)\n\n# entry point\n\nhttps://t.me/zexeAI/36",
      "⌘ navigation.exe\n\nPosts and projects, so you don't have to look through the entire channel.\n\n○ Well, hello (https://t.me/zexeAI/5)\n→ zexeai.dpdns.org (https://zexeai.dpdns.org/)\n\n────────────\n01 / hAIr🫥\n\nHair color for beginners and professionals.\n\nAbout the app\n→ What I'm making and who it's for (https://t.me/zexeAI/6)\n→ What hAIr looks like (https://t.me/zexeAI/42)\n→ Where the colors come from (https://t.me/zexeAI/50)\n\nBefore coloring\n→ How to explain “I want it like this photo” (https://t.me/zexeAI/23)\n→ Same dye, different results (https://t.me/zexeAI/46)\n→ When you don't remember which dye you used (https://t.me/zexeAI/47)\n→ Appointments, maintenance and cost (https://t.me/zexeAI/56)\n\n────────────\n02 / agAIn ↗ Open the bot (https://t.me/agAIn_app)\n\nChannel backups and recovery for deleted posts.\nAvailable now.\n\n□ Introduction and launch (https://t.me/zexeAI/64)\n□ How to recover a deleted post (https://t.me/zexeAI/60)\n□ How to create a backup (https://t.me/zexeAI/62)\n\n────────────\n03 / PULP. ↗ Open the game (https://t.me/PULPnews_bot)\n\nA game where news becomes something to sculpt with.\nYou can try the test version now.\n\n△ Send the news to the shredder (https://t.me/zexeAI/68)\n△ Update and three languages (https://t.me/zexeAI/69)\n\n────────────\n04 / santAI ↗ Open the game (https://t.me/SECRETsantai_bot)\n\nSecret Santa for your group, a gift exchange in Telegram.\n\n❄︎ Secret Santa, ho ho ho (https://t.me/zexeAI/72)\n❄︎ Launch day (https://t.me/zexeAI/73)\n❄︎ Ask without giving it away (https://t.me/zexeAI/74)\n❄︎ Santa follows you around (https://t.me/zexeAI/78)\n❄︎ Santa speaks 18 languages (https://t.me/zexeAI/79)\n\n────────────\nAlso on the channel:\n\n○ My entry for the Telegram contest (https://t.me/zexeAI/65)\n○ Contest applications and where the projects are listed (https://t.me/zexeAI/76)\n○ I have a website now (https://t.me/zexeAI/80)\n\n────────────\nQuestions, ideas, or something not working?\n\n➤ Message me (https://t.me/zexeAI?direct)\n\n# entry point\n\nhttps://t.me/zexeAI/36"
    ]
  ],
  "zexeai-telegram-23": [
    [
      "⌘ мне как на фотке\n\nсохраняешь фотку, показываешь мастеру: «мне вот так». ну всё, вроде объяснила.\n\nтолько тебе могли понравиться светлые пряди у лица, а мастер увидел запрос на светлый цвет по всей длине. смотрите на одну картинку, представляете разное.\n\nпоэтому к фотке очень помогает одна фраза: «вот здесь мне нравится...»\n\n→ оттенок, но темнее, чем на фото.\n→ светлые пряди у лица, а остальное хочу оставить тёмным.\n→ мягкий переход между цветами, без резкой границы.\n\nи сразу понятнее, что именно хочется повторить. можно даже обвести нужное место на фото. да, прямо пальцем в редакторе, никакой красивой презентации не надо.\n\nесли ты мастер, попробуй спросить: «а что здесь нравится больше всего?» особенно когда человек принёс пять фотографий и на всех будто разный цвет. возможно, общее там всё-таки есть — просто он пока не знает, как это назвать.\n\nещё полезно показать, что точно не нравится. фраза «вот такой яркий рыжий не хочу» иногда объясняет пожелание лучше, чем десять раз сказать «ну, натуральный».\n\nв hAIr я хочу учить в том числе этому: замечать разницу между оттенками, понимать, что тебе нравится, и постепенно находить для этого слова. с такого тоже начинается умение разбираться в цвете.\n\ntarget = (\n    case.target_level,\n    case.target_tone,\n    case.technique,\n)\n\nhttps://t.me/zexeAI/23",
      "⌘ I want it like the photo\n\nYou save a picture and tell your colorist, “I want this.” That feels like you've explained it.\n\nMaybe you liked the lighter strands around the face and the colorist heard “lighter from roots to ends.” You're looking at the same picture and imagining two different things.\n\nOne phrase helps a lot: “What I like here is…”\n\n→ The shade, but I'd like it darker than the picture.\n→ The lighter strands around the face. I'd keep the rest dark.\n→ The soft transition between the colors, without a harsh line.\n\nThat makes it much clearer what you actually want to recreate. You can even circle the part you mean. Just use your finger in the photo editor. No fancy presentation required.\n\nIf you're a colorist, try asking “What do you like most about this?” Especially when someone brings you five photos that seem to show five different colors. They might all have something in common that the client can't quite name yet.\n\nIt helps to show what you definitely don't like, too. Saying “I don't want copper this bright” can be more useful than saying “natural” ten times.\n\nI want hAIr to teach people this as well. Notice the differences between shades, work out what you like, and find the words for it over time. That's another way to start understanding color.\n\ntarget = (\n    case.target_level,\n    case.target_tone,\n    case.technique,\n)\n\nhttps://t.me/zexeAI/23"
    ]
  ],
  "zexeai-telegram-6": [
    [
      "⌘ короче, я делаю hAIr\n\nсмотришь на тюбик краски: 7/16. ну окей, а что я вообще сейчас выбрала? что значат эти цифры и какой цвет получится на моих волосах?\n\nя хочу, чтобы в этом можно было разобраться с нуля. поэтому делаю hAIr — с обучением для новичков и отдельным рабочим режимом для мастеров.\n\nв приложении будет два режима.\n\n→ для себя — учиться с нуля.\nчто такое уровень глубины тона, медный оттенок и цветовой нюанс. как читать обозначения на краске у разных брендов и от чего вообще зависит результат окрашивания.\n\nхочу выстроить это как курс внутри приложения: от понятной базы к более сложным разборам. чтобы постепенно начать самой понимать, что выбираешь и почему. даже если сейчас всё начинается с «этот цвет красивый, хочу».\n\n→ для мастера — работать с клиентами.\nбыстрее рассчитывать формулу окрашивания, сохранять историю клиента и видеть, что делали в прошлый раз. потому что искать нужную запись между «а на субботу можно?» и «я подъехала» — так себе удовольствие.\n\nпока hAIr в разработке. а здесь буду разбирать обычные вопросы про окрашивание — пригодится и тем, кто только начинает, и тем, кто уже работает с волосами.\n\nfrom beauty_calculator.hair_diagnosis.case import Case\n\nhttps://t.me/zexeAI/6",
      "⌘ So, I'm making hAIr\n\nYou look at a tube of hair dye and it says 7/16. Okay, but what did you actually pick? What do those numbers mean, and what color will it give you?\n\nI'd like people to be able to figure that out from scratch. So I'm making hAIr, with lessons for beginners and a separate set of tools for professionals.\n\nThere will be two modes in the app.\n\n→ For yourself, to start learning.\nWhat a color level is, what copper and tonal nuances are, how to read dye labels across brands, and what affects the result.\n\nI want to build it as a course inside the app, going from an understandable foundation to more involved examples. Over time, you'll know what you're choosing and why. Even if all you've got right now is “that's a pretty color, I want it.”\n\n→ For colorists, to work with clients.\nWork out color formulas faster, save client histories, and see what you did last time. Because searching for one note between “Do you have time on Saturday?” and “I'm here!” isn't especially fun.\n\nhAIr is still in development. In the meantime I'll go through common hair color questions here, for anyone who's just getting started or already works with hair.\n\nfrom beauty_calculator.hair_diagnosis.case import Case\n\nhttps://t.me/zexeAI/6"
    ]
  ],
  "zexeai-telegram-5": [
    [
      "⌘ ну что, привет\n\nя делаю приложения с ии и показываю их здесь. с видео, примерами и ссылками, чтобы можно было всё потыкать.\n\nмне хочется, чтобы после поста было понятно, зачем тебе вообще это приложение. потому что «смотрите, я сделала» — прекрасно, конечно. а пользоваться им для чего?\n\nпоэтому здесь будут и мои проекты, и полезные разборы по их темам. то, что пригодится, даже если ничего скачивать и запускать ты сегодня не собиралась.\n\nможно пробовать, задавать вопросы и писать, если что-то неудобно. особенно последнее — из этого иногда вырастает следующая идея.\n\nвопросы, идеи или «вот тут неудобно» — пишите мне сюда (https://t.me/zexeAI?direct). это личные сообщения каналу.\n\nпроекты и ссылки — в закрепе (https://t.me/zexeAI/36).\n\nif __name__ == \"__main__\":\n    main()\n\nhttps://t.me/zexeAI/5",
      "⌘ Well, hello\n\nI make apps with AI and show them here, with videos, examples and links so you can actually try things out.\n\nI want you to know what an app is for after reading a post. “Look what I made” is great and all, but what would you actually use it for?\n\nSo there will be projects here, along with useful posts about the things they cover. Stuff you can use even if you weren't planning to download or launch an app today.\n\nYou can try things, ask questions and tell me when something's hard to use. Especially that last one. Sometimes it turns into the next idea.\n\nQuestions, ideas, or “this part is awkward”? Message me here (https://t.me/zexeAI?direct), in the channel's direct messages.\n\nProjects and links are in the pinned post (https://t.me/zexeAI/36).\n\nif __name__ == \"__main__\":\n    main()\n\nhttps://t.me/zexeAI/5"
    ]
  ]
}
const publishedReviewsEnglish = {
  "e35e99a07b8dfd5fc911625e139da811": {
    "message": [
      "оч крутой дизайн+механика, хочется здесь остаться и все потыкать, посмотреть!^_^",
      "Really cool design and mechanics. I want to stick around and tap on everything to see what happens! ^_^"
    ]
  },
  "933c41f59202bf364504d561eb2c7787": {
    "message": [
      "Теперь я хочу себе 4й айфон.. как будто окунаюсь в другой мир, круто!!",
      "Now I want an iPhone 4… It feels like stepping into another world. So cool!!"
    ]
  }
}

function createPublicTranslationCache(kind, onUpdate, selectedReview = () => null) {
  const ready = new Map()
  const waiting = new Map()
  const unavailable = new Map()
  let running = false
  let timer
  let failures = 0

  function schedule(delay) {
    if (timer || running || !waiting.size || document.hidden) return
    timer = setTimeout(refresh, delay)
  }

  async function refresh() {
    timer = undefined
    if (running || document.hidden || !waiting.size) return
    running = true
    const work = [...waiting].slice(0, 12)
    const url = new URL(kind, 'https://zexeai-english-translations.stsxyx.workers.dev/')
    url.searchParams.set('items', work.map(([id]) => id).join(','))
    const selected = selectedReview()
    if (selected) url.searchParams.set('review', selected)
    let updated = false
    try {
      const response = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(8000) })
      if (!response.ok) throw new Error('Translations are temporarily unavailable')
      const { translations, pending } = await response.json()
      failures = pending ? failures + 1 : 0
      for (const [id, original] of work) {
        if (waiting.get(id) !== original) continue
        const entry = translations[id]
        if (entry?.[0] === original && typeof entry[1] === 'string') {
          waiting.delete(id)
          ready.set(id, entry)
          updated = true
        } else if (!pending || entry) {
          waiting.delete(id)
          unavailable.set(id, { original, until: Date.now() + 5 * 60_000 })
        }
      }
    } catch {
      failures++
    } finally {
      running = false
      if (updated) onUpdate()
      schedule(failures ? Math.min(60_000, failures * 2500) : 150)
    }
  }

  document.addEventListener('visibilitychange', () => schedule(150))
  return (id, original) => {
    if (typeof original !== 'string' || !/\p{L}/u.test(original)) return
    const entry = ready.get(id)
    if (entry?.[0] === original) return entry
    const missing = unavailable.get(id)
    if (missing?.original === original && missing.until > Date.now()) return
    waiting.set(id, original)
    schedule(150)
  }
}

function createEnglishNoteReader(createSignal, translations) {
  const [version, setVersion] = createSignal(0)
  const live = createPublicTranslationCache('notes', () => setVersion(count => count + 1))
  return note => {
    if (!/^zexeai-telegram-[1-9]\d{0,10}$/.test(note.id)) return note
    version()
    const entry = translations[note.id]?.find(([original]) => original === note.content) ??
      live(note.id, note.content)
    return entry && entry[1] !== note.content
      ? { ...note, content: entry[1], originalText: note.content }
      : note
  }
}

function bindPublicNoteOriginal(button, getNote, effect) {
  const heading = button.parentElement?.parentElement?.firstElementChild
  if (!heading?.lastElementChild) return
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.className = 'note-language-toggle'
  toggle.textContent = 'Show original'
  heading.insertBefore(toggle, heading.lastElementChild)
  effect(() => {
    toggle.hidden = !getNote()?.originalText
  })
  toggle.addEventListener('click', () => {
    const original = getNote()?.originalText
    if (!original) return
    const dialog = document.createElement('dialog')
    const title = document.createElement('h2')
    const body = document.createElement('div')
    const close = document.createElement('button')
    dialog.className = 'note-original-dialog'
    dialog.setAttribute('aria-label', 'Original post')
    title.textContent = 'Original post'
    body.className = 'note-original-text'
    body.textContent = original
    body.tabIndex = 0
    close.type = 'button'
    close.textContent = 'Close'
    close.addEventListener('click', () => dialog.close())
    dialog.addEventListener('close', () => dialog.remove(), { once: true })
    dialog.append(title, body, close)
    document.body.append(dialog)
    dialog.showModal()
  })
}

const noteTranslationStyle = `
.note-language-toggle {
  min-height: 32px;
  padding: 0 7px;
  color: #634510;
  font: 600 11px Helvetica, sans-serif;
  text-decoration: underline;
  white-space: nowrap;
  touch-action: manipulation;
}
.note-language-toggle[hidden] { display: none; }
.note-original-dialog {
  max-width: min(90vw, 420px);
  width: 100%;
  max-height: 80dvh;
  margin: auto;
  padding: 16px;
  border: 1px solid #aa813a;
  border-radius: 8px;
  background: #fff5cb;
  color: #302412;
  font: 15px/1.5 Helvetica, sans-serif;
}
.note-original-dialog[open] { display: flex; flex-direction: column; gap: 10px; }
.note-original-dialog::backdrop { background: #24170788; }
.note-original-dialog h2 { font-size: 17px; font-weight: bold; }
.note-original-text { overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
.note-original-dialog button { align-self: end; min-height: 36px; padding: 0 10px; text-decoration: underline; }
`

function installEnglishNotes(source) {
  if (!source.includes('"notes.telegram-import.v1"') || source.includes('function createPublicTranslationCache(')) return source
  const localization = /(const\[[\w$]+,[\w$]+\]=([\w$]+)\([\w$]+\),)([\w$]+)=([\w$]+)=>\{(if\(![\w$]+\)return \4;const ([\w$]+)=[\w$]+\.find\(([\w$]+)=>\7\.id===\4\.id&&\7\.ru===\4\.content\);return \6\?\{\.\.\.\4,content:\6\.en\}:)\4\}/g
  const binding = 'function bindTelegramNotePostLink(button, getNote, effect) {'
  if ([...source.matchAll(localization)].length !== 1) throw new Error('Could not identify the Notes content localization.')
  if (source.split(binding).length !== 2) throw new Error('Could not identify the Notes original control.')
  const updated = source.replace(localization, (_, store, signal, name, note, localize) =>
    store + 'readPublishedNote=createEnglishNoteReader(' + signal + ',publishedNotesEnglish),' +
    name + '=' + note + '=>{' + localize + 'readPublishedNote(' + note + ')}')
    .replace(binding, binding + '\n  bindPublicNoteOriginal(button, getNote, effect)')
  return [createPublicTranslationCache, createEnglishNoteReader, bindPublicNoteOriginal].map(String).join('\n') +
    '\nconst publishedNotesEnglish=' + JSON.stringify(publishedNotesEnglish) +
    ';\nconst noteTranslationCSS=document.createElement("style");noteTranslationCSS.textContent=' +
    JSON.stringify(noteTranslationStyle) + ';document.head.append(noteTranslationCSS);\n' + updated
}

function renderReviewTranslation(text, review, field, translations, originals, live) {
  const manual = translations[review.id]?.[field]
  const entry = manual?.[0] === review[field] ? manual : live(review.id + '.' + field, review[field])
  if (!entry || entry[0] === entry[1]) return
  const key = review.id + ':' + field
  const toggle = document.createElement('button')
  toggle.className = 'review-language-toggle'
  toggle.type = 'button'

  function show() {
    const original = originals.has(key)
    text.textContent = entry[original ? 0 : 1]
    if (!original) text.lang = 'en'
    else if (/\p{Script=Cyrillic}/u.test(entry[0])) text.lang = 'ru'
    else text.setAttribute('lang', '')
    toggle.textContent = original ? 'Show English translation' : 'Translated · Show original'
  }

  toggle.addEventListener('click', () => {
    if (originals.has(key)) originals.delete(key)
    else originals.add(key)
    show()
  })
  text.after(toggle)
  show()
}

const guestbookTranslationStyle = `
.review-language-toggle {
  min-block-size: 32px;
  margin-block-start: .16rem;
  padding: .22rem 0;
  background: none;
  border: 0;
  color: #493074;
  font: inherit;
  font-size: .76rem;
  text-decoration: underline;
  cursor: pointer;
  touch-action: manipulation;
}
.review-language-toggle:focus-visible { outline: 1px solid #493074; outline-offset: 2px; }
`

function installEnglishGuestbook(client) {
  const scriptPath = join(client, 'guestbook', 'live.js')
  const source = readFileSync(scriptPath, 'utf8')
  if (source.includes('function renderReviewTranslation(')) return
  const message = 'item.append(icon, header, message)'
  const reply = 'reply.append(author, renderDate(review.replyAt), content)'
  if (source.split(message).length !== 2 || source.split(reply).length !== 2) {
    throw new Error('Could not identify the guestbook review and reply.')
  }
  const state = "let lastFeed = ''"
  const signature = 'const signature = JSON.stringify(reviews)'
  if (source.split(state).length !== 2 || source.split(signature).length !== 2) {
    throw new Error('Could not identify the guestbook refresh state.')
  }
  const prefix = createPublicTranslationCache.toString() + '\n' + renderReviewTranslation.toString() + '\nconst publishedReviewsEnglish=' +
    JSON.stringify(publishedReviewsEnglish) + ';\nconst originals = new Set();\n'
  writeFileSync(scriptPath, prefix + source
    .replace(state, state + '\nlet currentReviews = []\nlet translationRevision = 0\n' +
      'const liveTranslations = english && createPublicTranslationCache("reviews", () => { translationRevision++; render(currentReviews) }, () => selectedId)')
    .replace(signature, 'currentReviews = reviews\n  const signature = JSON.stringify([reviews, translationRevision])')
    .replace(message, message + '\n      if (english) renderReviewTranslation(message, review, "message", publishedReviewsEnglish, originals, liveTranslations)')
    .replace(reply, reply + '\n        if (english) renderReviewTranslation(content, review, "reply", publishedReviewsEnglish, originals, liveTranslations)'))

  const stylePath = join(client, 'guestbook', 'purple', 'purple.css')
  writeFileSync(stylePath, readFileSync(stylePath, 'utf8') + guestbookTranslationStyle)
  const pagePath = join(client, 'en', 'guestbook', 'index.html')
  const page = readFileSync(pagePath, 'utf8')
  const version = createHash('sha256').update(prefix + guestbookTranslationStyle).digest('hex').slice(0, 12)
  writeFileSync(pagePath, page.replace(/(\/guestbook\/(?:live\.js|purple\/purple\.css))"/g, '$1?v=' + version + '"'))
}

export function installSantaiMirrorUpdates(client) {
  const gallery = join(client, 'zexeai', 'gallery')
  for (const extension of ['mp4', 'jpg']) {
    const name = squareSantaiClip + '.' + extension
    copyFileSync(new URL('./' + name, import.meta.url), join(gallery, name))
  }
  transformPhoneModules(client, source => {
    const updated = startMusicDirectly(installTelegramWall(updateMirrorCopy(installCalendarAgenda(useSquareSantaiVideo(restoreHomeUnlock(source))))))
    const navigation = installPortfolioNavigation(versionEmbeddedDemoPages(updated))
    return installEnglishNotes(installMirrorLanguageControls(stabilizeHomeIcons(navigation)))
  })
  installMirrorLanguageBootstrap(client)
  installEarlyDemoBack(client)
  installEnglishGuestbook(client)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  installSantaiMirrorUpdates(resolve(process.argv[2]))
}
