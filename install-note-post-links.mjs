import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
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

function buildMailFolders(original, english) {
  const copy = (russian, translated) => english ? translated : russian
  const link = (slug, name) => ({ href: (english ? '/en' : '') + '/projects/' + slug + '/', label: copy('Открыть ', 'Open ') + name })
  const mail = (sender, subject, question, answer, project) => ({
    sender: copy(...sender), subject: copy(...subject), question: copy(...question),
    answer: copy(...answer), link: project && link(...project)
  })
  const bots = { pulpnews_bot: 'pulp', again_app: 'again', secretsantai_bot: 'santai' }
  const projectId = thread => {
    const href = thread.link?.href ?? ''
    const project = href.match(/\/projects\/(pulp|again|santai)\b/)?.[1]
    const bot = href.match(/^https:\/\/t\.me\/([\w]+)(?:[?#]|$)/i)?.[1]
    return project ?? bots[bot?.toLowerCase()]
  }
  const projectThreads = slug => original.filter(thread => projectId(thread) === slug)
  const folders = [
    {
      name: copy('Общие вопросы', 'General questions'), back: copy('Общие', 'General'),
      threads: [...original.filter(thread => !projectId(thread)),
        mail(['Кира', 'Kira'],
          ['Почему сайт выглядит как старый айфон?', 'Why does the site look like an old iPhone?'],
          ['Увидела иконки «Заметок» и «Почты» и зависла. Ты специально сделала сайт как телефон?', 'I got distracted by the Notes and Mail icons. Did you design the site to work like a phone on purpose?'],
          ['Да, мне хотелось, чтобы проекты можно было открывать как приложения. А ещё я скучала по объёмным иконкам и по тому, как ощущались старые телефоны.', 'Yes, I wanted people to open the projects like apps. I also missed the raised icons and the look and feel of old phones.'])]
    },
    {
      name: 'PULP', back: 'PULP',
      threads: [
        mail(['Маша', 'Masha'],
          ['Что печатает шредер?', 'What does the shredder print?'],
          ['Привет! Я отправила газету в шредер и получила чек. Что на нём и почему ты решила сделать именно чек?', 'Hi! I fed the newspaper into the shredder and got a receipt. What is on it, and why did you make it a receipt?'],
          ['Привет, Маша! Чек остаётся на память о том, что ты отправила в шредер. Мне хотелось, чтобы у этого действия был ощутимый результат. Поэтому в демо можно самой взять газету и увидеть, как из машинки появляется чек.', 'Hi Masha! The receipt is a keepsake for what you put through the shredder. I wanted that action to have a tangible result, so you can pick up the newspaper yourself and watch the receipt come out.'], ['pulp', 'PULP']),
        ...projectThreads('pulp')
      ]
    },
    {
      name: 'agAIn', back: 'agAIn',
      threads: [
        ...projectThreads('again'),
        mail(['Саша', 'Sasha'],
          ['Можно попробовать без своего канала?', 'Can I try it without using my own channel?'],
          ['Хочу посмотреть, как работает восстановление фото, но свой канал пока подключать не готов. Есть где попробовать?', "I'd like to see how photo recovery works, but I'm not ready to connect my own channel. Is there somewhere I can try it?"],
          ['Да, для этого я сделала демо на постах zexeAI. Там можно собрать резерв и пройти восстановление фотографии прямо на сайте, без подключения своего канала.', 'Yes, I built a demo using zexeAI posts. You can make a backup and step through photo recovery on the site without connecting your own channel.'], ['again', 'agAIn'])
      ]
    },
    {
      name: 'santAI', back: 'santAI',
      threads: [
        ...projectThreads('santai'),
        mail(['Лена', 'Lena'],
          ['Как спросить про подарок и не раскрыться?', 'How do I ask about a gift without giving myself away?'],
          ['Мне выпал человек, которого я плохо знаю. Можно спросить, что ему нравится, чтобы он не узнал, кто его Санта?', "I drew someone I barely know. Can I ask what they like without them finding out who's their Santa?"],
          ['Да, можно написать получателю через анонимный чат. Я добавила его именно для таких случаев. Можно уточнить вкусы или размер и всё равно сохранить сюрприз.', 'Yes, you can message your recipient through the anonymous chat. I added it for exactly this situation, so you can ask about tastes or sizes and still keep the surprise.'], ['santai', 'santAI'])
      ]
    }
  ]
  const heading = name => {
    const label = document.createElement('p')
    label.className = 'mail-thread-section-label mail-thread-inbox-label'
    label.textContent = name
    return label
  }
  const list = open => {
    const pane = document.createElement('div')
    for (const folder of folders) {
      const row = document.createElement('button')
      row.type = 'button'
      row.className = 'flex w-full items-center bg-white text-left'
      Object.assign(row.style, {
        minHeight: '46px', padding: '0 14px', gap: '10px',
        borderBottom: '1px solid #c6cdd5', fontSize: '17px', fontWeight: '700'
      })
      const icon = document.createElement('img')
      icon.src = folder === folders[0] ? '/mail-icons/inmbox.png' : '/mail-icons/mailbox.png'
      icon.alt = ''
      icon.width = 22
      const title = document.createElement('span')
      title.textContent = folder.name
      const chevron = document.createElement('span')
      chevron.textContent = '›'
      chevron.setAttribute('aria-hidden', 'true')
      Object.assign(chevron.style, { marginLeft: 'auto', color: '#6e7a8b', fontSize: '23px' })
      row.append(icon, title, chevron)
      row.addEventListener('click', () => open(folder))
      pane.append(row)
    }
    return pane
  }
  return { title: copy('Папки', 'Mailboxes'), of: copy('из', 'of'), heading, list }
}

function linkMailFolders(source) {
  if (!source.includes('title:"Welcome to Mail"') || source.includes('buildMailFolders')) return source
  const welcome = source.indexOf('title:"Welcome to Mail"')
  const setup = source.lastIndexOf('class="mail-threads', welcome)
  const end = source.indexOf('statusBarHeight:24,titleBarHeight:60,directionsBarHeight:', welcome)
  if (setup < 0 || end < 0) throw new Error('The compiled Mail app could not be identified.')
  let mail = source.slice(setup, end)

  function replace(pattern, replacement) {
    if (!pattern.test(mail)) throw new Error('The compiled Mail app no longer matches ' + pattern)
    mail = mail.replace(pattern, replacement)
  }

  replace(/Примеры переписки о проектах/, 'Общие вопросы')
  mail = mail.replace('Sample correspondence about the projects', 'General questions')
  replace(
    /(\b([\w$]+)\(new Set\),)([\w$]+)=\(\)=>([\w$]+)\.threads\.findIndex/,
    (_, start, signal, index, props) => start +
      'mailFolders=(' + buildMailFolders.toString() + ')(' + props + '.threads,document.documentElement.lang==="en"),' +
      '[mailFolder,setMailFolder]=' + signal + '(),mailThreads=()=>mailFolder()?.threads??[],' + index + '=()=>' + props + '.threads.findIndex'
  )
  const app = mail.indexOf('mailThreads=()=>')
  mail = mail.slice(0, app) + mail.slice(app).replace(/\b[\w$]+\.threads\b/g, 'mailThreads()')

  replace(
    /(},get children\(\)\{return\[c\([\w$]+,\{)get title\(\)\{return [^\n]+?\},get back\(\)\{return [^\n]+?\},get stepping\(\)\{return ([\w$]+)\(\)!==void 0\},onBack:\(\)=>([\w$]+)\(void 0\),get onUp/,
    (_, start, selected, select) => start +
      'get title(){return ' + selected + '()?String(mailThreads().indexOf(' + selected + '())+1)+" "+mailFolders.of+" "+mailThreads().length:(mailFolder()?.name??mailFolders.title)},' +
      'get back(){return ' + selected + '()?mailFolder()?.back:mailFolder()?mailFolders.title:void 0},get stepping(){return ' + selected + '()!==void 0},' +
      'onBack:()=>' + selected + '()?' + select + '(void 0):setMailFolder(void 0),get onUp'
  )
  replace(
    /(keyed:!0,get fallback\(\)\{return c\([\w$]+,\{class:"h-full w-full",get children\(\)\{)return\[[^\n]+?,(c\([\w$]+,\{get each\(\)\{return mailThreads\(\)\},children:[^\n]+?\}\)\])(\}\}\)\},children:)/,
    (_, start, rows, rest) => start + 'return mailFolder()?[mailFolders.heading(mailFolder().name),' +
      rows + ':mailFolders.list(setMailFolder)' + rest
  )
  return source.slice(0, setup) + mail + source.slice(end)
}

function buildPortfolioAppGuide(findApp, english, iconUrl) {
  const copy = (ru, en) => english ? en : ru
  const projectSpecs = [
    ['santai', [
      'Я сделала santAI для друзей, которые говорят на разных языках. В демо можно открыть тайный чат и попробовать перевести анонимный вопрос.',
      'I made santAI for friends who speak different languages. In the demo, open the Secret Santa chat and try translating an anonymous question.'
    ]],
    ['again', [
      'Я сделала agAIn после того, как случайно удалила пост. В демо можно создать резерв канала и восстановить удалённую фотографию.',
      'I made agAIn after accidentally deleting a post. In the demo, back up a channel and recover a deleted photo.'
    ]],
    ['pulp', [
      'Я придумала PULP, чтобы из новости можно было сделать что-то своё. В демо можно отправить газету в шредер и получить чек.',
      'I made PULP so you can turn the news into something of your own. In the demo, feed a newspaper into the shredder and get a receipt.'
    ]]
  ]
  const projectEntries = projectSpecs.flatMap(([slug, text]) => {
    const bundle = 'com.nos4.zexeai.' + slug
    const app = findApp(bundle)
    return app ? [{
      id: 'guide-project-' + slug, title: app.displayName, icon: app.icon, text: copy(...text),
      actions: [{ bundle, label: copy('Открыть демо', 'Open demo') }]
    }] : []
  })
  const projects = {
    id: 'guide-projects', title: copy('Проекты', 'Projects'), icon: 'Folder',
    text: copy(
      'В этой папке я собрала santAI, agAIn и PULP. Выбери проект, чтобы попробовать его прямо на сайте.',
      'I put santAI, agAIn, and PULP in this folder. Pick a project to try it right here on the site.'
    ),
    actions: projectEntries.map(project => ({ bundle: project.actions[0].bundle, label: project.title }))
  }
  const specs = [
    ['zexeai.videos', ['Видео', 'Videos'], ['Смотреть видео', 'Watch videos'], [
      'Здесь я собрала ролики о своих проектах. Можно посмотреть, как устроены тайный Санта, восстановление постов и шредер в PULP.',
      'I collected short videos about my projects here. See how Secret Santa, post recovery, and the PULP shredder work.'
    ]],
    ['zexeai.about', ['Обо мне', 'About'], ['Открыть профиль', 'Open profile'], [
      'Я Анастасия. Здесь рассказываю, как придумываю, рисую и собираю свои проекты. Отсюда можно открыть демо или написать мне.',
      'I’m Anastasia. Here’s how I come up with, design, and build my projects. You can try a demo or get in touch from my profile.'
    ]],
    ['mobilenotes', ['Заметки', 'Notes'], ['Открыть «Заметки»', 'Open Notes'], [
      'Посты из моего Telegram-канала автоматически появляются здесь. Открой любую заметку из канала и нажми на конверт, чтобы прочитать оригинал.',
      'Posts from my Telegram channel appear here automatically. Open a note from the channel and tap the envelope to read the original.'
    ]],
    ['mobileslideshow', ['Фото', 'Photos'], ['Открыть альбомы', 'Open albums'], [
      'Здесь есть альбомы santAI, agAIn и PULP. Я собрала в них кадры из проектов, чтобы можно было рассмотреть детали.',
      'Browse my santAI, agAIn, and PULP albums for a closer look at the projects.'
    ]],
    ['mobilecal', ['Календарь', 'Calendar'], ['Открыть календарь', 'Open calendar'], [
      'Сюда я добавляю даты запусков, конкурсов и других событий. Их можно смотреть по дням или одним списком во «Всех анонсах».',
      'I keep track of launches, contests, and other events here. Browse by day or see everything under All announcements.'
    ]],
    ['mobilemail', ['Mail', 'Mail'], ['Открыть «Почту»', 'Open Mail'], [
      'В почте можно почитать примеры переписки со мной. Общие вопросы лежат отдельно, а у PULP, agAIn и santAI есть свои папки с письмами.',
      'Read sample exchanges with me. There’s a folder for general questions and one each for PULP, agAIn, and santAI.'
    ]],
    ['mobilesafari', ['Safari', 'Safari'], ['Открыть Safari', 'Open Safari'], [
      'В Safari открывается моя гостевая книга. Там можно оставить отзыв о сайте или о проекте и почитать, что написали другие.',
      'Safari opens my guestbook. Leave a review about the site or a project and read what other visitors wrote.'
    ]],
    ['voicememos', ['Voice Memos', 'Voice Memos'], ['Открыть диктофон', 'Open Voice Memos'], [
      'Здесь можно записать голосовой отзыв. В списке записей можно послушать опубликованные отзывы.',
      'Record a voice review here. Open the recordings list to listen to published reviews.'
    ]],
    ['zexeai.telegram', ['Telegram', 'Telegram'], ['Открыть Telegram', 'Open Telegram'], [
      'Здесь собраны ссылки на мой канал и проекты в Telegram. В канале я показываю, над чем работаю, и делюсь новыми версиями.',
      'Find my channel and Telegram projects here. In the channel I share what I’m working on and post updates.'
    ]],
    ['zexeai.messages', ['Сообщения', 'Messages'], ['Открыть «Сообщения»', 'Open Messages'], [
      'Если у тебя есть идея для проекта или ты заметила ошибку на сайте, напиши мне через «Сообщения».',
      'Send me a message if you have an idea for a project or spot a bug on the site.'
    ]],
    ['mobilemusicplayer', ['Музыка', 'Music'], ['Открыть музыку', 'Open Music'], [
      'Это плеер в стиле старого iPod. Здесь можно включить музыку, пока гуляешь по сайту.',
      'This is a player styled like an old iPod. Put on some music while you look around the site.'
    ]]
  ]
  const apps = specs.flatMap(([slug, title, action, text]) => {
    const bundle = 'com.nos4.' + slug
    const app = findApp(bundle)
    return app ? [{
      id: 'guide-' + slug, title: copy(...title), icon: app.icon, text: copy(...text),
      actions: [{ bundle, label: copy(...action) }]
    }] : []
  })
  const entries = [projects, ...projectEntries, ...apps]
  const byId = new Map(entries.map(app => [app.id, app]))
  const headers = {
    usage: copy('Основные настройки', 'Basic Settings'),
    display: copy('Дисплей и звук', 'Display & Sound'),
    apps: copy('Путеводитель по приложениям', 'App Guide')
  }

  function sections(original, isRoot, accessory) {
    if (!isRoot) return original
    const existing = original.map(section => ({ ...section, header: headers[section.id] ?? section.header }))
    const rows = entries.map(({ id, title, icon }) => ({ id, title, icon, accessory, destination: id }))
    return existing.map(section => section.id === 'apps'
      ? { ...section, rows }
      : section)
  }

  function render(id, open, makeButton) {
    const app = byId.get(id)
    const outer = document.createElement('div')
    Object.assign(outer.style, { padding: '16px 10px', fontFamily: 'Helvetica Neue Local, Helvetica, Arial, sans-serif' })
    const card = document.createElement('section')
    Object.assign(card.style, {
      border: '1px solid #a5abb4', borderRadius: '10px', background: '#fff',
      padding: '14px', boxShadow: '0 1px 0 #ffffffa0'
    })
    const icon = document.createElement('img')
    icon.src = iconUrl(app.icon)
    icon.alt = ''
    icon.width = 46
    icon.height = 46
    icon.draggable = false
    const text = document.createElement('p')
    text.textContent = app.text
    Object.assign(text.style, { fontSize: '15px', lineHeight: '1.45', color: '#263040', marginTop: '10px' })
    card.append(icon, text)
    const actions = document.createElement('div')
    Object.assign(actions.style, { display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '12px' })
    for (const action of app.actions) actions.append(makeButton(action.label, () => open(action.bundle)))
    outer.append(card, actions)
    return outer
  }
  return { byId, sections, render }
}

function linkSettingsAppGuide(source) {
  if (!source.includes('title:"Airplane Mode"')) return source
  if (source.includes('buildPortfolioAppGuide')) {
    const guide = /\(function buildPortfolioAppGuide\([\w$, ]*\)\s*\{[\s\S]*?\}\)\(([\w$]+)\.findPortfolioApp,/
    if (!guide.test(source)) throw new Error('The installed Settings app guide could not be updated.')
    return source.replace(guide, (_, props) => '(' + buildPortfolioAppGuide.toString() + ')(' + props + '.findPortfolioApp,')
  }
  const catalog = source.match(/"apps",\[\{id:"general",title:"General",icon:"Settings_General",accessory:([\w$]+)\.chevron,destination:[\w$]+\.general\},\{id:"mail",title:"Mail, Contacts, Calendars"/)
  const preference = source.match(/([\w$]+)="com\.nos4\.preferences"/)
  const springboard = preference && source.slice(preference.index, preference.index + 16000)
  const call = springboard?.match(/===([\w$]+)\},get children\(\)\{return [\w$]+\(([\w$]+),\{get width\(\)\{return [\w$]+\.stageWidth\},get height\(\)\{return [\w$]+\(\)\}\}\)/g)
    ?.find(match => match.startsWith('===' + preference[1] + '}'))
  const component = call?.match(/return [\w$]+\(([\w$]+),\{get width/)[1]
  const launch = springboard?.match(/onLaunch:([\w$]+),onFolderLaunch:/)?.[1]
  const lookup = springboard?.match(/=>\{const [\w$]+=([\w$]+)\([\w$]+\);[\w$]+&&\(/)?.[1]
  const nativeButton = source.match(/[\w$]+\(([\w$]+),\{(?:get title\(\)\{return [\w$]+\("Далее","Next"\)\}|title:"Далее"),tone:"blue",onClick:\(\)=>[\w$]+\(!0\)\}/)?.[1]
  const asset = source.indexOf('.startsWith("homescreen-icons/")')
  const iconUrl = [...source.slice(Math.max(0, asset - 165), asset).matchAll(/([\w$]+)=[\w$]+=>\{const /g)].at(-1)?.[1]
  const declaration = [...source.matchAll(/,([\w$]+)=([\w$]+)=>\{const\[([\w$]+),[\w$]+\]=[\w$]+\(([\w$]+)\.root\),/g)]
    .find(match => match[1] === component)
  if (!catalog || !call || !launch || !lookup || !nativeButton || !iconUrl || !declaration) {
    throw new Error('The compiled Settings app could not be identified.')
  }
  const [, , props, view, pages] = declaration
  const end = source.indexOf('outerInsetX:6,topSpacing:2,panelGap:10', declaration.index)
  if (end < 0) throw new Error('The compiled Settings app boundary is missing.')
  let settings = source.slice(declaration.index, end)
  const route = settings.match(
    /([\w$]+)=([\w$]+)=>([\w$]+)\(([\w$]+),\{get fallback\(\)\{return \3\(([\w$]+),\{get sections\(\)\{var ([\w$]+);return\(\(\6=([\w$]+)\(\2\)\)==null\?void 0:\6\.sections\)\?\?\[\]\},onOpen:([\w$]+)\}\)\}/
  )
  if (!route) throw new Error('The compiled Settings navigation is missing.')
  const [, pageFor, id, create, pageSwitch, list, lookupPage, open] = route.filter((_, index) => index !== 6)
  const listDefinition = [...source.slice(0, declaration.index).matchAll(/([\w$]+)=[\w$]+=>[\w$]+\(([\w$]+),\{class:"h-full w-full",get children\(\)\{var [\w$]+=[\w$]+\(\);return [\w$]+\([\w$]+,[\w$]+\([\w$]+,\{get each\(\)\{return [\w$]+\.sections\}/g)]
    .find(match => match[1] === list)
  const scroll = listDefinition?.[2]
  const title = settings.match(/get title\(\)\{return ([\w$]+)\(([\w$]+)\(\)\)\},get back\(\)\{/)
  if (!scroll || !title || title[2] !== view) throw new Error('The native Settings layout is missing.')

  settings = settings.replace(route[0],
    pageFor + '=' + id + '=>appGuide.byId.has(' + id + ')?' + create + '(' + scroll +
    ',{class:"h-full w-full",get children(){return appGuide.render(' + id + ',' + props + '.openPortfolioApp,' +
    '(title,onClick)=>' + create + '(' + nativeButton + ',{title,tone:"blue",onClick}))}}):' +
    create + '(' + pageSwitch + ',{get fallback(){return ' + create + '(' + list +
    ',{get sections(){return appGuide.sections(' + lookupPage + '(' + id + ')?.sections??[],' +
    id + '===' + pages + '.root,' + catalog[1] + '.chevron)},onOpen:' + open + '})}')
  settings = settings.replace(title[0],
    'get title(){return appGuide.byId.get(' + view + '())?.title??' + title[1] + '(' + view + '())},get back(){')
  settings = settings.replace('=>{const[', '=>{const appGuide=(' + buildPortfolioAppGuide.toString() +
    ')(' + props + '.findPortfolioApp,document.documentElement.lang==="en",' + iconUrl + ');const[')

  const callPrefix = call.slice(0, call.indexOf('{get width'))
  const wiring = 'findPortfolioApp:' + lookup + ',openPortfolioApp:bundle=>{const app=' + lookup +
    '(bundle);if(app)' + launch + '(app,false)},'
  const linked = springboard.replace(callPrefix + '{get width', callPrefix + '{' + wiring + 'get width')
  return source.slice(0, declaration.index) + settings + source.slice(end, preference.index) +
    linked + source.slice(preference.index + springboard.length)
}

const lockNotices = [
  {
    destination: 'about', bundle: 'com.nos4.zexeai.about', icon: 'Contacts', title: ['zexeAI', 'zexeAI'],
    message: ['Обо мне и моих проектах.', 'About me and my projects.'], minutesAgo: 0
  },
  {
    destination: 'santai', bundle: 'com.nos4.zexeai.santai', icon: 'ZexeSantAI', title: ['santAI', 'santAI'],
    message: ['Загляни в анонимный чат.', 'Open the anonymous chat.'], minutesAgo: 3
  },
  {
    destination: 'pulp', bundle: 'com.nos4.zexeai.pulp', icon: 'ZexePulp', title: ['PULP', 'PULP'],
    message: ['Пропусти газету через шредер и забери чек.', 'Shred a newspaper and collect your receipt.'], minutesAgo: 11
  },
  {
    destination: 'again', bundle: 'com.nos4.zexeai.again', icon: 'ZexeAgAIn', title: ['agAIn', 'agAIn'],
    message: ['Создай копию канала и восстанови удалённый пост.', 'Back up a channel and restore a deleted post.'], minutesAgo: 14
  },
  {
    destination: 'settings-guide', bundle: 'com.nos4.preferences', icon: 'Settings', title: ['Настройки', 'Settings'],
    message: ['Загляни в настройки, чтобы узнать, как устроен сайт.', 'Open Settings to see how the site works.'], minutesAgo: 17
  }
]

function renderLockNotices(notices, onOpen, isLeaving, effect, iconUrl) {
  const english = document.documentElement.lang === 'en'
  const list = document.createElement('ul')
  list.setAttribute('aria-label', english ? 'Notifications' : 'Уведомления')
  Object.assign(list.style, { margin: '0', padding: '0', listStyle: 'none', flex: '0 1 auto', overflowY: 'auto' })
  const openedAt = Date.now()
  const format = new Intl.DateTimeFormat(english ? 'en-US' : 'ru-RU', { hour: 'numeric', minute: '2-digit', hour12: false })
  for (const notice of notices) {
    const item = document.createElement('li')
    const row = document.createElement('button')
    row.type = 'button'
    Object.assign(row.style, {
      display: 'grid', gridTemplateColumns: '40px minmax(0, 1fr) auto', alignItems: 'center',
      columnGap: '11px', width: '100%', minHeight: '60px', padding: '9px 10px 9px 11px',
      borderBottom: '1px solid rgba(171, 200, 202, .22)', background: 'rgba(13, 31, 34, .76)',
      color: '#fff', textAlign: 'left', textShadow: '0 -1px 1px #000a',
      fontFamily: 'Helvetica Neue Local, Helvetica, Arial, sans-serif'
    })
    const icon = document.createElement('img')
    icon.src = iconUrl(notice.icon)
    icon.alt = ''
    icon.draggable = false
    icon.width = icon.height = 40
    icon.style.borderRadius = '8px'
    const text = document.createElement('span')
    Object.assign(text.style, { display: 'grid', gap: '2px', fontSize: '16px', lineHeight: '1.18' })
    const title = document.createElement('strong')
    title.textContent = notice.title[Number(english)]
    title.style.fontSize = '19px'
    const message = document.createElement('span')
    message.textContent = notice.message[Number(english)]
    text.append(title, message)
    const time = document.createElement('time')
    const shownAt = new Date(openedAt - notice.minutesAgo * 60_000)
    time.dateTime = shownAt.toISOString()
    time.textContent = format.format(shownAt)
    Object.assign(time.style, { alignSelf: 'start', fontSize: '13px', opacity: '.82', fontWeight: '600' })
    row.append(icon, text, time)
    row.addEventListener('click', () => { if (!isLeaving()) onOpen(notice.destination) })
    effect(() => { row.disabled = isLeaving() })
    item.append(row)
    list.append(item)
  }
  return list
}

function installLockNoticeOrder(source) {
  if (!source.includes('com.nos4.preferences')) return source
  const settingsBundle = source.match(/([\w$]+)="com\.nos4\.preferences"/)?.[1]
  const lockView = source.match(/return [\w$]+\(([\w$]+),\{get outSlides\(\)\{return ([\w$]+)\(\)\},get animation\(\)\{return [\w$]+\(\)\},onUnlock:([\w$]+)\}\)/)
  if (!settingsBundle || !lockView) throw new Error('The simulated lock screen could not be identified.')
  const [, lockComponent, outSlides, unlock] = lockView
  const handlerStart = source.lastIndexOf(',' + unlock + '=', lockView.index)
  if (handlerStart < 0) throw new Error('The simulated unlock handler is missing.')
  const handler = source.slice(handlerStart, lockView.index)
  const nativeList = [...source.matchAll(/=\[(?:\{destination:"[\w-]+",icon:"[\w]+",title:[^{}]+\}(?:,|(?=\])))+\]/g)]
    .find(match => match[0].includes('Загляни в анонимный чат.'))
  const nativeCopy = nativeList?.[0].match(/message:([\w$]+)\("Загляни в анонимный чат\.",/)?.[1]
  if (nativeList && nativeCopy) {
    const route = handler.match(/([\w$]+)==="about"\?([\w$]+)\(([\w$]+)\):[\w$]+\.find\(/)
    if (!route) throw new Error('The notification destination resolver is missing.')
    const localized = values => values[0] === values[1] ? JSON.stringify(values[0])
      : nativeCopy + '(' + values.map(value => JSON.stringify(value)).join(',') + ')'
    const list = lockNotices.map(({ destination, icon, title, message, minutesAgo }) =>
      '{destination:' + JSON.stringify(destination) + ',icon:' + JSON.stringify(icon) + ',title:' + localized(title) +
      ',message:' + localized(message) + ',minutesAgo:' + minutesAgo + '}').join(',')
    const wired = handler.includes('==="settings-guide"') ? handler
      : handler.replace(route[0], route[1] + '==="settings-guide"?' + route[2] + '(' + settingsBundle + '):' + route[0])
    return source.slice(0, nativeList.index) + '=[' + list + ']' +
      source.slice(nativeList.index + nativeList[0].length, handlerStart) + wired + source.slice(lockView.index)
  }

  // Build the same list on the hosted copy's older lock screen.
  const beforeHandler = source.slice(Math.max(0, handlerStart - 4500), handlerStart)
  const lookup = beforeHandler.match(/=>\{const [\w$]+=([\w$]+)\([\w$]+\);[\w$]+&&\(/)?.[1]
  const launch = source.slice(lockView.index, lockView.index + 800).match(/onLaunch:([\w$]+),onFolderLaunch:/)?.[1]
  const handoff = handler.match(/([\w$]+)\([\w$]+\.appLaunchHandoff,\(\)=>\{/)
  const lockStart = source.lastIndexOf(lockComponent + '=', handlerStart)
  const lockEnd = source.indexOf(';var ', lockStart)
  const lock = source.slice(lockStart, lockEnd)
  const props = lock.match(/^[\w$]+=([\w$]+)=>\{/)?.[1]
  const sound = lock.match(/([\w$]+\([\w$]+\.unlock,[\w$]+\.unlockSoundVolume\)),[\w$]+\.onUnlock\(\);return/)?.[1]
  const placement = lock.match(/,([\w$]+)=([\w$]+)\.nextSibling,[\w$]+=\1\.nextSibling;return /)
  const presentList = lock.match(/\(function render(?:SettingsNotice|LockNotices)\([^)]*\)\s*\{[\s\S]*?\}\)\((?:\{[^{}]+\}|\[(?:\{[^{}]+\},?)+\]),(?:\(\)|noticeDestination)=>\{[^{}]+\},\(\)=>[\w$]+\.outSlides!==0,[\w$,]+\)/)
  const layout = lock.match(/,([\w$]+)\([\w$]+=>\{var [\w$]+=([\w$]+)\([\w$]+\(\)\),[\w$]+=\x60\$\{[\w$]+\/[\w$]+\.lockGradientDivisor/)
  if (!lookup || !launch || !handoff || lockStart < 0 || lockEnd < 0 || !props || !sound || !(placement || presentList) || !layout) {
    throw new Error('The hosted lock screen layout could not be identified.')
  }
  const [, effect, iconUrl] = layout
  const render = '(' + renderLockNotices.toString() + ')(' + JSON.stringify(lockNotices) +
    ',noticeDestination=>{' + sound + ',' + props + '.onUnlock(noticeDestination)},()=>' +
    props + '.outSlides!==0,' + effect + ',' + iconUrl + ')'
  const updatedLock = presentList ? lock.replace(presentList[0], () => render)
    : lock.replace(placement[0], () => placement[0].replace(';return ', ';' + placement[1] + '.before(' + render + ');return '))
  const bundles = JSON.stringify(Object.fromEntries(lockNotices.map(notice => [notice.destination, notice.bundle])))
  const resolver = 'const noticeApp=' + lookup + '((' + bundles + ')[noticeDestination]);'
  const open = 'noticeApp&&' + launch + '(noticeApp,!1,noticeDestination==="santai"?"santa-thread":void 0),'
  const wired = handler.includes('const noticeApp=') ? handler.replace(/const noticeApp=[\w$]+\(\(\{[^{}]+\}\)\[noticeDestination\]\);/, () => resolver)
    : handler.includes('const settingsApp=') ? handler
      .replace(/const settingsApp=noticeDestination==="settings-guide"\?[\w$]+\([\w$]+\):void 0;/, () => resolver)
      .replace(/settingsApp&&[\w$]+\(settingsApp,!1\),/, () => open)
    : handler
      .replace('=()=>{', '=noticeDestination=>{if(' + outSlides + '()!==0)return;' + resolver)
      .replace(handoff[0], () => open + handoff[0])
  if (!wired.includes(resolver) || !wired.includes(open)) throw new Error('The hosted notification destinations could not be added.')
  return source.slice(0, lockStart) + updatedLock +
    source.slice(lockEnd, handlerStart) + wired + source.slice(lockView.index)
}

function migrateHomeGrid(pages, defaultPages, projectIds) {
  const oldGrid = ['zexeai.videos', 'zexeai.about', 'mobilenotes', 'mobileslideshow', 'mobilecal',
    'mobilemail', 'mobilesafari', 'voicememos'].map(id => 'com.nos4.' + id)
  const [first, second] = pages
  const [projectFolder, ...oldEntries] = first
  const camera = 'com.nos4.mobilecamera'
  const oldIcons = oldEntries.filter(icon => icon.kind !== 'app' || icon.bundleId !== camera)
  if (!second.length && projectFolder?.kind === 'folder' && projectFolder.bundleIds.length === projectIds.length &&
    projectIds.every(id => projectFolder.bundleIds.includes(id)) && oldIcons.length === oldGrid.length &&
    oldIcons.every((icon, index) => icon.kind === 'app' && icon.bundleId === oldGrid[index])) {
    return defaultPages()
  }
  const [defaultHome] = defaultPages()
  if (!second.length && first[2]?.bundleId === camera && defaultHome.at(-1)?.bundleId === camera &&
    first.length === defaultHome.length && first.filter((icon, index) => index !== 2)
      .every((icon, index) => icon.kind === 'app' && icon.bundleId === defaultHome[index].bundleId)) {
    return defaultPages()
  }

  const pinned = new Set([...projectIds, 'com.nos4.zexeai.about', 'com.nos4.mobilesafari', 'com.nos4.preferences'])
  let changed = false
  const updated = pages.map(page => page.flatMap(icon => {
    if (icon.kind === 'app') {
      if (!pinned.has(icon.bundleId)) return [icon]
      changed = true
      return []
    }
    const bundleIds = icon.bundleIds.filter(id => !pinned.has(id))
    if (bundleIds.length === icon.bundleIds.length) return [icon]
    changed = true
    if (!bundleIds.length) return []
    if (bundleIds.length === 1) return [{ kind: 'app', bundleId: bundleIds[0] }]
    return [{ ...icon, bundleIds }]
  }))
  return changed ? updated : pages
}

function installHomeDockLayout(source) {
  if (!source.includes('folderPreviewPaddingTopFactor') || source.includes('function migrateHomeGrid(')) return source
  const registry = source.match(/(?<home>[\w$]+)=\[(?<videos>[\w$]+),(?<about>[\w$]+),(?<notes>[\w$]+\("mobilenotes",[\w$]+\("Заметки","Notes"\),"Notes","Productivity"\)),(?<media>[\w$]+\("mobileslideshow",[\w$]+\("Фото","Photos"\),"Photos","Photography"\)(?:,[\w$]+\("mobilecamera",[\w$]+\("Камера","Camera"\),"Camera","Photography"\))?),(?<calendar>[\w$]+\("mobilecal",[\w$]+\("Календарь","Calendar"\),"Calendar","Productivity"\)),(?<mail>[\w$]+),(?<safari>[\w$]+),(?<voice>[\w$]+)\],(?<second>[\w$]+)=\[\],(?<dock>[\w$]+)=\[(?<telegram>[\w$]+),(?<messages>[\w$]+),(?<music>[\w$]+),(?<settings>[\w$]+)\],(?<search>[\w$]+)=\[\.\.\.\k<home>,\.\.\.(?<projects>[\w$]+),\.\.\.\k<dock>,\.\.\.\k<second>\]/)
  const folderTile = source.match(/([\w$]+)=([\w$]+)=>\{const\[[\w$]+,[\w$]+\]=[\w$]+\(!1\);return [\w$]+\(\(\)=>\{const [\w$]+=\[[\w$]+\("FolderSwitcherBG"\)\]/)
  const defaultGrid = source.match(/([\w$]+)=([\w$]+)\("Проекты",[\w$]+\),([\w$]+)=\(\)=>\[\[\1,\.\.\./)
  const restore = source.match(/const ([\w$]+)=([\w$]+)\(o\);return\(([\w$]+\|\|[\w$]+)\)&&([\w$]+)\.setObject\(([\w$]+),\1\),\1\}/)
  if (!registry || !folderTile || !defaultGrid || !restore) throw new Error('The home screen icon registry could not be identified.')

  const { home, videos, about, notes, media, calendar, mail, safari, voice, second, dock,
    telegram, messages, music, settings, search, projects } = registry.groups
  const [, folderComponent] = folderTile
  const [, projectFolder, , defaultPages] = defaultGrid
  const [, restoredPages, addInstalled, previousMigration, defaults, stateKey] = restore
  const replace = (pattern, update) => {
    if (typeof pattern === 'string' ? !source.includes(pattern) : !pattern.test(source)) {
      throw new Error('Missing home screen layout anchor: ' + pattern)
    }
    source = source.replace(pattern, update)
  }

  const folderName = '(/^\\/en(?:\\/|$)/.test(location.pathname)?"Projects":"Проекты")'
  const folderIcon = '{kind:"project-folder",icon:"Folder"}'
  // The Camera installer extends the Photos record when it runs after this one.
  const mediaEntries = 'zexeaiHomeMedia'
  replace(registry[0], () =>
    `${mediaEntries}=[${media}],` +
    `${home}=[${[videos, `${mediaEntries}[0]`, notes, calendar, mail, messages, voice, music, telegram, `...${mediaEntries}.slice(1)`].join(',')}],${second}=[],` +
    `${dock}=[${folderIcon},${about},${safari},${settings}],${search}=[...${home},...${projects},...${dock}.slice(1),...${second}]`)
  replace(defaultGrid[0], value => value.replace(`[[${projectFolder},...`, '[[...'))
  replace(`[...${home},...${projects},...${second}]`, `[...${home},...${second}]`)
  replace(restore[0], () => `const grid=(${migrateHomeGrid.toString()})(o,${defaultPages},${projectFolder}.bundleIds),` +
    `${restoredPages}=${addInstalled}(grid);return(${previousMigration}||grid!==o)&&${defaults}.setObject(${stateKey},${restoredPages}),${restoredPages}}`)

  replace(/([\w$]+)\(([\w$]+),"click",e\.onOpen,!0\),(?=\2\.addEventListener\("pointerleave")/,
    (_, listener, button) => `${listener}(${button},"click",event=>e.onOpen(event.currentTarget.getBoundingClientRect()),!0),`)
  replace(/g\(u,c\(([\w$]+),\{app:s,showShadow:!1,get onLaunch\(\)\{return e\.onLaunch\}\}\)\)/,
    value => `s.kind==="project-folder"?g(u,c(${folderComponent},{name:${folderName},bundleIds:${projectFolder}.bundleIds,onOpen:e.onOpenProjects})):${value}`)
  replace(/get jiggling\(\)\{return e\.editing\},onLaunch:/,
    () => 'get jiggling(){return e.editing},onOpenProjects:rect=>{if(!e.editing)k(-1,0,rect)},onLaunch:')

  // Use the existing folder panel and launcher. The dock folder opens above the dock.
  replace(/const ([\w$]+)=o\(\);if\(!\1\)return;const ([\w$]+)=\([\w$]+=([\w$]+)\(\)\[\1\.page\]\)/,
    (value, open) => value.replace('return;const', 'return;if(' + open + '.page===-1)return ' + projectFolder + ';const'))
  replace(/k=\(([\w$]+),([\w$]+),([\w$]+)\)=>\{const ([\w$]+)=v\.getBoundingClientRect\(\),([\w$]+)=\4\.width\/[\w$]+,([\w$]+)=\(\3\.bottom-\4\.top\)\/\5\+_\.folderStripGap/,
    (value, page, index, tile, stage, scale, top) => value.replace(`,${top}=`,
      `,${top}=${page}===-1?Math.max(lt.statusBarHeight,(${tile}.top-${stage}.top)/${scale}-_.folderStripHeight-_.folderStripGap):`))
  replace(/get notchCx\(\)\{return ([\w$]+)\(\)\.notchCx\},get editing\(\)\{return e\.editing\},get interactive\(\)\{return m\(\)>0\},get onLaunch\(\)\{return e\.onFolderLaunch\},get onBeginEditing\(\)\{return e\.onBeginEditing\}/,
    (value, open) => `get fromDock(){return ${open}().page===-1},` + value
      .replace('return e.editing', 'return !this.fromDock&&e.editing')
      .replace('return e.onBeginEditing', 'return this.fromDock?()=>{}:e.onBeginEditing'))
  replace(/p\(([\w$]+)=>r\(([\w$]+),"top",`\$\{([\w$]+)\(\)\.stripTop\}px`\)\),\2\}\)\(\),\(\(\)=>\{var ([\w$]+)=([\w$]+)\(\),/,
    (value, effectArg, panel, open, wallpaper, template) => value.replace(`r(${panel},"top",`,
      `(r(${panel},"z-index",${open}().page===-1?"6":"1"),r(${panel},"top",`).replace('px`)),', 'px`))),'))
  replace(/return ([\w$]+)\.addEventListener\("transitionend",([\w$]+)=>\{\2\.propertyName!=="transform"\|\|d\(\)\|\|a\(void 0\)\}\),r\(\1,"transition",b\)/,
    (value, wallpaper) => `return r(${wallpaper},"visibility",o()?.page===-1?"hidden":"visible"),` + value.slice(7))
  replace(/=\x60translateY\(\$\{m\(\)\}px\)\x60,([\w$]+)=\x60\$\{_\.pageIndicatorBottom\}px\x60/,
    value => value.replace('m()', 'o()?.page===-1?0:m()'))
  replace(/([\w$]+)=([\w$]+)\(e\.notchCx\),([\w$]+)=\x60M0 \$\{([\w$]+)\+\.5\} L\$\{e\.notchCx-([\w$]+)\} [^\x60]+\$\{([\w$]+)\} \$\{\4\+\.5\}\x60/,
    (value, clip, defaultClip, stroke, notch, halfBase, width) => {
      const height = '_.folderStripHeight'
      const bottom = `${height}-${notch}`
      return `${clip}=e.fromDock?` +
        '`polygon(0 0, ${' + width + '}px 0, ${' + width + '}px ${' + bottom + '}px, ${e.notchCx+' + halfBase + '}px ${' + bottom + '}px, ${e.notchCx}px ${' + height + '}px, ${e.notchCx-' + halfBase + '}px ${' + bottom + '}px, 0 ${' + bottom + '}px)`' +
        `:${defaultClip}(e.notchCx),${stroke}=e.fromDock?` +
        '`M0 ${' + bottom + '+.5} L${e.notchCx-' + halfBase + '} ${' + bottom + '+.5} L${e.notchCx} ${' + height + '-.5} L${e.notchCx+' + halfBase + '} ${' + bottom + '+.5} L${' + width + '} ${' + bottom + '+.5}`:' + value.slice(value.indexOf('`'))
    })
  replace(/([\w$]+)\(([\w$]+),"y1",([\w$]+)-\.5\),\1\(\2,"x2",([\w$]+)\),\1\(\2,"y2",\3-\.5\)/,
    (_, attr, line, height, width) => `${attr}(${line},"y1",e.fromDock?.5:${height}-.5),` +
      `${attr}(${line},"x2",${width}),${attr}(${line},"y2",e.fromDock?.5:${height}-.5)`)
  replace(/g\(([\w$]+),\(\)=>e\.name\)(?=;var [\w$]+=a;return typeof)/,
    (value, title) => `r(${title}.parentElement,"padding-bottom",e.fromDock?\x60\${_.folderNotchHeight}px\x60:"0px"),${value}`)
  replace(/=\x60\$\{_\.folderTitleTopSpacer\}px\x60/, () => '=`${e.fromDock?0:_.folderTitleTopSpacer}px`')
  replace(/g\(([\w$]+),c\([\w$]+,\{get page\(\)\{return e\.page\},count:[\w$]+,get onSelect\(\)\{return e\.onPageChange\}\}\)\)/,
    (value, dots) => `p(()=>r(${dots},"visibility",o()?.page===-1?"hidden":"visible")),${value}`)
  return source
}

function createZexeaiBackButton(onBack, { folder = false, top } = {}) {
  const english = document.documentElement.lang === 'en'
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.zexeaiBack = folder ? 'folder' : 'app'
  const label = document.createElement('span')
  label.textContent = english ? 'Back' : 'Назад'
  button.setAttribute('aria-label', folder
    ? (english ? 'Back to the home screen from Projects' : 'Назад на главный экран из проектов')
    : (english ? 'Go back' : 'Вернуться назад'))
  button.title = english ? 'Back' : 'Назад'
  const chevron = document.createElement('span')
  chevron.setAttribute('aria-hidden', 'true')
  chevron.style.cssText = 'width:7px;height:7px;border:solid currentColor;border-width:0 0 2px 2px;transform:rotate(45deg)'
  button.append(chevron, label)
  button.addEventListener('click', onBack)
  styleZexeaiBackButton(button, folder ? 'folder' : 'system', top)
  return button
}

function styleZexeaiBackButton(button, theme, top) {
  const themes = {
    system: { fill: 'url(/image-assets/button2.png)', height: 34, top: 37, arrowArtwork: true },
    music: { fill: 'url(/image-assets/button-wp4.png)', height: 33, top: 39, arrowArtwork: true },
    messages: { fill: 'linear-gradient(#9aafca 0%,#7a93b3 50%,#617fa5 51%,#526f97)', edge: '#526b8a', top: 38 },
    photos: { fill: 'transparent', edge: '#454545', photoArtwork: true, top: 38 },
    video: { fill: 'linear-gradient(#4c4c4c,#383838 49%,#282828 50%,#202020)', edge: '#555', top: 40 },
    notes: { fill: 'linear-gradient(#6a4c3d,#493126)', edge: '#3f2b22', color: '#fff2d9', top: 38 },
    safari: { fill: 'transparent', edge: 'transparent', color: '#25374b', shadow: '0 1px #fff7', height: 21, top: 27 },
    recorder: { fill: 'linear-gradient(#2d2929,#1b1818)', edge: '#514847', color: '#e4d7d2', top: 33 },
    folder: { fill: 'linear-gradient(#53545a,#3c3c43)', edge: '#76767b', height: 27, top: 4 },
  }
  const paint = themes[theme] ?? themes.system
  const display = button.style.display || 'inline-flex'
  button.dataset.zexeaiBackStyle = theme
  button.style.cssText = [
    `display:${display};align-items:center;justify-content:center;gap:5px;box-sizing:border-box`,
    'white-space:nowrap;cursor:pointer;touch-action:manipulation;pointer-events:auto',
    `font:700 14px/1 'Helvetica Neue Local',Helvetica,Arial,sans-serif;color:${paint.color ?? '#fff'}`,
    `background:${paint.fill};background-repeat:no-repeat;background-size:100% 100%`,
    `border:1px solid ${paint.edge ?? 'transparent'};border-radius:5px;text-shadow:${paint.shadow ?? '0 1px #0008'}`,
    `position:absolute;z-index:12;left:7px;top:${top ?? paint.top}px;height:${paint.height ?? 31}px`,
    `min-width:${paint.arrowArtwork || paint.photoArtwork ? 77 : 73}px;padding:0 7px 0 ${paint.arrowArtwork ? 12 : 8}px`,
    paint.photoArtwork ? 'border-width:0 12px;border-image:url(/photos-icons/uinavigationbarblacktranslucentback.png) 0 17 fill stretch' : '',
  ].join(';')
  button.firstElementChild.style.display = paint.arrowArtwork || paint.photoArtwork ? 'none' : 'inline-block'
}

function zexeaiBackTheme(layer, bundleId) {
  const themes = {
    'com.nos4.zexeai.videos': 'video',
    'com.nos4.mobileslideshow': 'photos',
    'com.nos4.mobilenotes': 'notes',
    'com.nos4.mobilesafari': 'safari',
    'com.nos4.mobilemusicplayer': 'music',
    'com.nos4.zexeai.messages': 'messages',
  }
  if (bundleId !== 'com.nos4.voicememos') return themes[bundleId] ?? 'system'

  // The recorder and its recordings list use different toolbar palettes.
  const region = layer.getBoundingClientRect()
  const screenScale = region.width / (layer.offsetWidth || region.width)
  const view = layer.ownerDocument.defaultView
  let header = layer.ownerDocument.elementFromPoint(region.left + region.width * .34, region.top + 33 * screenScale)
  while (header && header !== layer) {
    if (view.getComputedStyle(header).backgroundImage.includes('rgb(180, 191, 205)')) return 'system'
    header = header.parentElement
  }
  return 'recorder'
}

function hasZexeaiBackControl(container, { camera = false } = {}) {
  const enclosingWindow = container.ownerDocument.defaultView
  const region = container.getBoundingClientRect()
  const scale = region.width / (container.offsetWidth || region.width)
  const backLabel = /^(?:[←‹❮]\s*)?(?:(?:назад|домой|вернуться|back|home)(?:\s|$)|(?:к (?:альбому|видео|записям)|альбомы|albums|папки|mailboxes|playlists|сообщения|messages|voice memos)$)/iu
  const backArtwork = /\/(?:button2|button-wp4|back-button(?:-wp2?)?|back-wp-3|navigation-item-back|notesback|button-back-ipod2?|uinavigationbar(?:defaultback|blacktranslucentback|backarrow))\.png/i
  for (const control of container.querySelectorAll('button, a[href], [role="button"]')) {
    if (control.matches('[data-zexeai-back], :disabled') || control.closest('[hidden], [aria-hidden="true"]')) continue
    const box = control.getBoundingClientRect()
    if (!box.width || !box.height || box.top < region.top - 3 * scale || box.top > region.top + 100 * scale) continue
    const isCameraExit = camera && control.matches('#close')
    if (!isCameraExit && (box.left < region.left - 3 * scale || box.left > region.left + region.width * .42)) continue
    const label = (control.getAttribute('aria-label') || control.getAttribute('title') || control.textContent).trim()
    const dismissesDialog = /^(?:отмена|cancel)$/iu.test(label) && control.closest('dialog, [role="dialog"]')
    const hasBackArtwork = backArtwork.test(control.getAttribute('style') ?? '') ||
      Array.from(control.querySelectorAll('img[src], [style*="url("]'))
      .some(asset => backArtwork.test((asset.getAttribute('src') ?? '') + (asset.getAttribute('style') ?? '')))
    if (!isCameraExit && !dismissesDialog && !backLabel.test(label) && !hasBackArtwork) continue
    if (!enclosingWindow || enclosingWindow.getComputedStyle(control).visibility === 'hidden') continue
    const atCenter = container.ownerDocument.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      .find(element => !element.closest('[data-zexeai-back]'))
    if (atCenter && control.contains(atCenter)) return true
  }
  return false
}

function containZexeaiAppFocus(layer, dispose) {
  // The compiled template is still detached when this runs and has an inert owner document.
  const doc = document
  const view = doc.defaultView
  const previousFocus = doc.activeElement
  const selector = 'a[href],button,input:not([type="hidden"]),select,textarea,iframe,summary,[tabindex],[contenteditable="true"]'
  layer.tabIndex = -1

  function focusStops() {
    const modal = [...layer.querySelectorAll('dialog[open],[role="dialog"][aria-modal="true"]')]
      .find(element => element.getClientRects().length && !element.closest('[hidden],[inert],[aria-hidden="true"]'))
    const scope = modal ?? layer
    const stage = layer.getBoundingClientRect()
    return [...scope.querySelectorAll(selector)].filter(element => {
      if (element.tabIndex < 0 || element.matches(':disabled,[data-zexeai-focus-guard]') ||
        element.closest('[hidden],[inert],[aria-hidden="true"]')) return false
      const rect = element.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0 || rect.left < stage.left - 1 || rect.right > stage.right + 1) return false
      for (let part = element; part && part !== layer; part = part.parentElement) {
        const style = view.getComputedStyle(part)
        if (style.visibility === 'hidden' || style.opacity === '0') return false
      }
      return true
    })
  }

  function focusFirst() {
    const target = focusStops()[0] ?? layer
    target.focus({ preventScroll: true })
  }

  // Tab can leave an embedded page without dispatching a key event in this document.
  const guard = doc.createElement('span')
  guard.tabIndex = 0
  guard.dataset.zexeaiFocusGuard = ''
  guard.style.cssText = 'position:absolute;inset:0 auto auto 0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'
  guard.addEventListener('focus', focusFirst)
  layer.append(guard)

  function moveFocus(event) {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey || !layer.isConnected) return
    if (event.defaultPrevented) return
    const stops = focusStops()
    const index = stops.indexOf(doc.activeElement)
    const step = event.shiftKey ? -1 : 1
    const next = index < 0 ? (event.shiftKey ? stops.length - 1 : 0) : (index + step + stops.length) % stops.length
    const target = stops[next] ?? layer
    event.preventDefault()
    target.focus()
  }

  function keepFocusInApp() {
    if (layer.isConnected && (doc.activeElement === doc.body ||
      (layer.contains(doc.activeElement) && !doc.activeElement.getClientRects().length))) {
      layer.focus({ preventScroll: true })
    }
  }

  function exitFromEmbeddedPage(event) {
    if (layer.isConnected && !layer.contains(event.target) && event.target !== doc.body &&
      !event.target.closest?.('[aria-label="Home"],[aria-label="Lock"],[aria-label="Ringer"],[aria-label^="Volume"]')) {
      focusFirst()
    }
  }

  doc.addEventListener('keydown', moveFocus, true)
  doc.addEventListener('focusin', exitFromEmbeddedPage)
  let background
  let previousInert
  const activate = requestAnimationFrame(() => {
    if (!layer.isConnected) return
    background = layer.previousElementSibling
    if (background) {
      previousInert = background.inert
      background.inert = true
    }
    if (!layer.contains(doc.activeElement)) layer.focus({ preventScroll: true })
  })

  dispose(() => {
    cancelAnimationFrame(activate)
    doc.removeEventListener('keydown', moveFocus, true)
    doc.removeEventListener('focusin', exitFromEmbeddedPage)
    guard.remove()
    if (background) background.inert = previousInert
    queueMicrotask(() => {
      if (previousFocus?.isConnected && (!doc.activeElement || doc.activeElement === doc.body || layer.contains(doc.activeElement))) {
        previousFocus.focus({ preventScroll: true })
      }
    })
  })
  return keepFocusInApp
}

function mountZexeaiAppBack(layer, onBack, dispose, activeApp, effect) {
  const fallback = createZexeaiBackButton(onBack)
  fallback.style.display = 'none'
  layer.append(fallback)
  const keepFocusInApp = containZexeaiAppFocus(layer, dispose)
  const hasProjectBack = app => ['santai', 'again', 'pulp'].includes(app.project?.slug) ||
    app.bundleId === 'com.nos4.zexeai.pulp'
  let scheduled = 0
  let frameRoot
  const frameChanges = new MutationObserver(schedule)

  function update() {
    scheduled = 0
    const app = activeApp()
    if (hasProjectBack(app)) {
      fallback.style.display = 'none'
      frameChanges.disconnect()
      frameRoot = undefined
      keepFocusInApp()
      return
    }
    const frame = layer.querySelector('iframe[src^="/camera/"]')
    const root = frame?.contentDocument?.body
    if (frameRoot !== root) {
      frameChanges.disconnect()
      if (root) frameChanges.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] })
      frameRoot = root
    }
    const camera = frame?.getAttribute('src')?.startsWith('/camera/')
    const hasBack = hasZexeaiBackControl(layer) || Boolean(root && hasZexeaiBackControl(root, { camera }))
    const nextDisplay = hasBack || (frame && !root) ? 'none' : 'inline-flex'
    if (nextDisplay !== 'none') {
      const theme = zexeaiBackTheme(layer, app.bundleId)
      if (fallback.dataset.zexeaiBackStyle !== theme) styleZexeaiBackButton(fallback, theme)
    }
    if (fallback.style.display !== nextDisplay) fallback.style.display = nextDisplay
    keepFocusInApp()
  }

  function schedule() {
    if (!scheduled) scheduled = requestAnimationFrame(update)
  }

  const changes = new MutationObserver(records => {
    if (records.some(record => record.target !== fallback)) schedule()
  })
  changes.observe(layer, {
    childList: true, subtree: true, attributes: true,
    attributeFilter: ['aria-hidden', 'aria-label', 'class', 'hidden', 'style'],
  })
  layer.addEventListener('load', schedule, true)
  layer.addEventListener('transitionend', schedule)
  dispose(() => {
    changes.disconnect()
    frameChanges.disconnect()
    cancelAnimationFrame(scheduled)
    layer.removeEventListener('load', schedule, true)
    layer.removeEventListener('transitionend', schedule)
  })
  effect(() => {
    // These demos supply their own Back control, including while the iframe loads.
    if (hasProjectBack(activeApp())) fallback.style.display = 'none'
    schedule()
  })
}

function installAppBackButtons(source) {
  if (!source.includes('springboard_recents')) return source
  const physicalHome = source.match(/return ([\w$]+)\([\w$]+\.addObserver\([\w$]+,\(\)=>\{var [\w$]+;if\([\w$]+\(\)\)\{([\w$]+)\(!1\);return\}if\([\w$]+\(\)\)\{[\w$]+\(\);return\}if\(o\(\)\)\{([\w$]+)\(\);return\}/)
  if (!physicalHome) throw new Error('Could not identify SpringBoard home navigation.')
  const [, cleanup, dismissKeyboard, home] = physicalHome
  const helpers = [createZexeaiBackButton, styleZexeaiBackButton, zexeaiBackTheme, hasZexeaiBackControl,
    containZexeaiAppFocus, mountZexeaiAppBack]
    .map(fn => fn.toString()).join('\n') + '\n'
  const activeApp = source.match(/onFolderLaunch:[^;\n]{0,240}?get when\(\)\{return o\(\)\},children:([\w$]+)=>\(\(\)=>\{var ([\w$]+)=[\w$]+\(\);return g\(\2,c\(/)?.[1]
  if (!activeApp) throw new Error('Could not identify the active app for the navigation header.')
  const start = source.indexOf('function createZexeaiBackButton(')
  const mounted = source.indexOf('function mountZexeaiAppBack(', start)
  const end = mounted < 0 ? -1 : source.indexOf('\n}\n', mounted)
  const folderButton = close => `createZexeaiBackButton(${close},{folder:true,top:o().stripTop+(o().page===-1?4:_.folderNotchHeight+4)})`
  const placeFolderTitle = value => value.replace('`${_.folderTitleLeading}px`', '"91px"')
  const mountedButton = layer => `mountZexeaiAppBack(${layer},()=>{${dismissKeyboard}(!1);` +
    'if(typeof backToSource==="function"){backToSource();return}' +
    'if(typeof returnToZexeaiGuide==="function"&&returnToZexeaiGuide())return;' +
    `${home}()},${cleanup},${activeApp},p)`
  if (start >= 0 && end >= 0) {
    const installedCall = /mountZexeaiAppBack\(([\w$]+),\(\)=>\{[\w$]+\(!1\);[^\n]{1,235}?\}(?:,[\w$]+(?:,(?:\(\)=>)?[\w$]+\(\)\.bundleId|,[\w$]+,[\w$]+)?)?\)/
    const folderCall = /createZexeaiBackButton\(([\w$]+),\{folder:true(?:,top:o\(\)\.stripTop\+\(o\(\)\.page===-1\?4:_\.folderNotchHeight\+4\))?\}\)/
    if (!installedCall.test(source) || !folderCall.test(source)) throw new Error('Could not update the installed app back controls.')
    return placeFolderTitle(source.slice(0, start) + helpers + source.slice(end + 3))
      .replace(installedCall, (_, layer) => mountedButton(layer))
      .replace(folderCall, (_, close) => folderButton(close))
  }
  const appLayer = source.match(/\]\}\}\)\),p\(([\w$]+)=>\{var [\w$]+=\x60scale\(\$\{k\(\)\}\)\x60,[\s\S]{0,170}?r\(([\w$]+),"transform"/)
  const projectFolder = source.match(/get when\(\)\{return \$\(\)\},get children\(\)\{return\[\(\(\)=>\{var [\w$]+=[\w$]+\(\);return [\w$]+\.\$\$click=\(\)=>\{m\(\)===_\.folderOffsetMax&&([\w$]+)\(\)\}/)
  const folderLaunch = source.match(/homeAction:([\w$]+),onBeginEditing:[^{}]+,onLaunch:[\w$]+,onFolderLaunch:([\w$]+)=>[\w$]+\(\2,!1\)/)
  if (!appLayer || !projectFolder || !folderLaunch) {
    throw new Error('Could not identify the app and project folder navigation.')
  }
  const [, , layer] = appLayer
  const [, closeFolder] = projectFolder
  const [, homeAction, project] = folderLaunch
  return placeFolderTitle(helpers + source)
    .replace(appLayer[0], value => value.replace(')),p(', `)),${mountedButton(layer)},p(`))
    .replace(projectFolder[0], value => value.replace('return[',
      `return[${folderButton(closeFolder)},`))
    .replace(folderLaunch[0], value => value.replace(`onFolderLaunch:${project}=>`,
      `onFolderLaunch:${project}=>(${homeAction}.current?.(),`) + ')')
}

function renameGuestbookHomeLink(client) {
  for (const route of ['guestbook', 'guestbook/mirror', 'en/guestbook', 'en/guestbook/mirror']) {
    const path = join(client, route, 'index.html')
    if (!existsSync(path)) continue
    const original = readFileSync(path, 'utf8')
    const updated = original.replace(/(<a href="\/(?:en\/)?" target="_top">)(эксперименты|experiments)(<\/a>)/g,
      (_, opening, label, closing) => opening + (label === 'эксперименты' ? 'На главную' : 'Home') + closing)
    if (updated !== original) writeFileSync(path, updated)
  }
}

function makeSafariAddressReadOnly(source) {
  if (!source.includes('name:"AddressViewReload"') || source.includes('data-safari-address-display')) return source
  const template = source.match(/([\w$]+)=[\w$]+\(\x60[^\x60]+(<input autocapitalize=off autocomplete=off style="flex:1;min-width:0;[^"]+">)\x60\)/)
  const component = template && [...source.matchAll(
    /([\w$]+)=([\w$]+)=>\(\(\)=>\{var ([\w$]+)=([\w$]+)\(\),([\w$]+)=\3\.firstChild;return \5\.\$\$keydown=/g
  )].find(match => match[4] === template[1])
  if (!component) throw new Error('The simulated Safari address field could not be identified.')
  const [, , props, wrapper, , display] = component
  const end = source.indexOf('})(),', component.index) + '})()'.length
  if (end < component.index) throw new Error('The Safari address component boundary is missing.')
  const field = source.slice(component.index, end)
  const editing = field.match(/;return [\s\S]+?(?=[\w$]+\([\w$]+,[\w$]+\([\w$]+,\{get when\(\)\{return [\w$]+\.showReload\},)/)
  const placeholder = field.match(/[\w$]+!==[\w$]+\.h&&[\w$]+\([\w$]+,"placeholder",[\w$]+\.h=[\w$]+\),/)
  const value = ',p(()=>'+ display + '.value=' + props + '.value),' + wrapper + '})()'
  if (!editing || !placeholder || !field.includes(value) || !field.includes('name:"AddressViewReload"')) {
    throw new Error('The Safari address editing controls could not be identified.')
  }
  const passiveField = field
    .replace(editing[0], ';return ')
    .replace(placeholder[0], '')
    .replace(value, () => ',p(()=>{' + display + '.textContent=' + props + '.value||' + props + '.placeholder;' +
      'if(' + props + '.field==="url")' + display + '.title=' + props + '.value}),' + wrapper + '})()')
  const label = template[2].replace('<input autocapitalize=off autocomplete=off',
    '<span data-safari-address-display').replace('border:none;outline:none;background:transparent;',
    'overflow:hidden;white-space:nowrap;text-overflow:ellipsis;').replace(/>$/, '></span>')
  const patched = source.slice(0, component.index) + passiveField + source.slice(end)
  return patched.replace(template[2], () => label)
}

function transformPhoneModules(client, transform, { updateRoutes = true } = {}) {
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
  const renamed = new Map([...changed].map(name => {
    let stem = name.slice(0, -3)
    if (stem.length + suffix.length > 240) {
      // Keep repeated patches within filesystem limits and retain a distinct name per input.
      const inputHash = createHash('sha256').update(name).digest('hex').slice(0, 12)
      stem = stem.replace(/(?:-[0-9a-f]{12})+$/, '').slice(0, 160) + '-' + inputHash
    }
    return [name, stem + suffix]
  }))
  for (const [name, output] of renamed) {
    const linked = modules.get(name).updated.replace(reference, (original, prefix, file) =>
      renamed.has(file) ? '"' + prefix + renamed.get(file) + '"' : original
    )
    writeFileSync(join(assets, output), linked)
  }
  if (!updateRoutes) return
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

export function installNotePostLinks(client) {
  // Keep the previously published graph available to browsers with cached HTML.
  transformPhoneModules(client, linkNotesToolbar, { updateRoutes: false })
  transformPhoneModules(client, source => linkNotesSync(linkNotesToolbar(source)))
  transformPhoneModules(client, linkMailFolders)
  transformPhoneModules(client, linkSettingsAppGuide)
  transformPhoneModules(client, installLockNoticeOrder)
  transformPhoneModules(client, makeSafariAddressReadOnly)
  transformPhoneModules(client, installHomeDockLayout)
  transformPhoneModules(client, installAppBackButtons)
  renameGuestbookHomeLink(client)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  installNotePostLinks(resolve(process.argv[2] ?? 'dist/client'))
}
