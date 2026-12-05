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
const mirrorVideoViews = 'https://zexeai-video-views.stsxyx.workers.dev/api/video-views'

const controlsStyle = `
.portfolio-videos-player [data-video-cover]::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  background: #000 var(--video-cover) center / contain no-repeat;
  pointer-events: none;
}
.portfolio-videos-player [data-video-cover] > button { z-index: 2; }
.portfolio-videos-scrubber { z-index: 3; }
.portfolio-videos-scrubber > button { width: 44px; }
.portfolio-videos-scrubber input[type=range] {
  height: 38px;
  margin: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  cursor: pointer;
}
.portfolio-videos-scrubber input::-webkit-slider-runnable-track {
  height: 7px;
  border: 1px solid #111;
  border-radius: 4px;
  background: linear-gradient(to right, #d52426 var(--video-progress, 0%), #444 var(--video-progress, 0%));
  box-shadow: inset 0 1px 1px #090909, 0 1px 0 #555;
}
.portfolio-videos-scrubber input::-webkit-slider-thumb { margin-top: -5px; }
.portfolio-videos-scrubber input::-moz-range-track {
  height: 5px;
  border: 1px solid #111;
  border-radius: 4px;
  background: linear-gradient(to right, #d52426 var(--video-progress, 0%), #444 var(--video-progress, 0%));
  box-shadow: inset 0 1px 1px #090909, 0 1px 0 #555;
}
.portfolio-videos-fullscreen {
  width: 16px;
  height: 16px;
  border: 0;
  mask: none;
  background:
    linear-gradient(currentColor, currentColor) top left / 6px 2px,
    linear-gradient(currentColor, currentColor) top left / 2px 6px,
    linear-gradient(currentColor, currentColor) top right / 6px 2px,
    linear-gradient(currentColor, currentColor) top right / 2px 6px,
    linear-gradient(currentColor, currentColor) bottom left / 6px 2px,
    linear-gradient(currentColor, currentColor) bottom left / 2px 6px,
    linear-gradient(currentColor, currentColor) bottom right / 6px 2px,
    linear-gradient(currentColor, currentColor) bottom right / 2px 6px;
  background-repeat: no-repeat;
}
.portfolio-videos-player:fullscreen, .portfolio-videos-player[data-expanded] {
  width: 100%;
  height: 100%;
  aspect-ratio: auto;
  background: black;
}
.portfolio-videos-player[data-expanded] { position: fixed; inset: 0; z-index: 10; }
`

const photoToolbarStyle = `
.device-fullscreen [data-zexeai-photo-toolbar] { bottom: calc(32px + env(safe-area-inset-bottom, 0px)); }
[data-zexeai-photo-toolbar] .relative.flex.w-full {
  display: grid;
  grid-template-columns: 1fr .5fr 1fr 1fr 1.5fr;
  height: 100%;
}
[data-zexeai-photo-toolbar] button { align-self: stretch; }
`

function setPortfolioVideoCover(video, layer, poster) {
  if (!poster) return
  layer.style.setProperty('--video-cover', 'url(' + JSON.stringify(poster) + ')')
  layer.setAttribute('data-video-cover', '')
  function clearCover() {
    layer.removeAttribute('data-video-cover')
    video.removeEventListener('playing', clearCover)
    video.removeEventListener('seeking', clearCover)
  }
  video.addEventListener('playing', clearCover)
  video.addEventListener('seeking', clearCover)
}

function seekPortfolioVideo(video, position, updatePosition) {
  if (!video) return
  if (video.readyState) {
    pendingVideoSeeks.delete(video)
    video.currentTime = position
  } else {
    if (!pendingVideoSeeks.has(video)) {
      video.addEventListener('loadedmetadata', () => {
        const queued = pendingVideoSeeks.get(video)
        pendingVideoSeeks.delete(video)
        if (queued !== undefined) video.currentTime = queued
      }, { once: true })
    }
    pendingVideoSeeks.set(video, position)
  }
  updatePosition(position)
}

async function togglePortfolioVideoScreen(video, button) {
  const player = video?.closest('.portfolio-videos-player')
  if (!player) return
  if (document.fullscreenElement === player) {
    await document.exitFullscreen().catch(() => {})
    return
  }
  if (player.hasAttribute('data-expanded')) {
    player.removeAttribute('data-expanded')
    button.setAttribute('aria-pressed', 'false')
    return
  }
  if (document.fullscreenEnabled && player.requestFullscreen) {
    function updateFullscreenButton() {
      const expanded = document.fullscreenElement === player
      button.setAttribute('aria-pressed', String(expanded))
      if (!expanded) player.removeEventListener('fullscreenchange', updateFullscreenButton)
    }
    player.addEventListener('fullscreenchange', updateFullscreenButton)
    try {
      await player.requestFullscreen()
      updateFullscreenButton()
      return
    } catch {
      player.removeEventListener('fullscreenchange', updateFullscreenButton)
    }
  }
  if (typeof video.webkitEnterFullscreen === 'function') {
    try {
      video.webkitEnterFullscreen()
      return
    } catch {}
  }
  player.setAttribute('data-expanded', '')
  button.setAttribute('aria-pressed', 'true')
}

function updateVideoControls(source) {
  if (!source.includes('class=portfolio-videos-scrubber')) return source
  const fullscreen = /\(\)=>\{var ([\w$]+);if\(!([\w$]+)\)return;const ([\w$]+)=\2;if\(\3\.requestFullscreen\)\{[\s\S]*?\(\1=\3\.webkitEnterFullscreen\)==null\|\|\1\.call\(\3\)\}/g
  const poster = /([\w$]+)!==([\w$]+)\.t&&([\w$]+)\(([\w$]+),"poster",\2\.t=\1\),([\w$]+)!==\2\.a&&\3\(\4,"aria-label",\2\.a=\5\)/g
  const seek = /\.\$\$input=([\w$]+)=>\{!([\w$]+)\|\|!Number\.isFinite\(\2\.duration\)\|\|\(\2\.currentTime=\1\.currentTarget\.valueAsNumber,([\w$]+)\(\2\.currentTime\)\)\}/g
  const fullscreenMatches = [...source.matchAll(fullscreen)]
  const posterMatches = [...source.matchAll(poster)]
  const playerRender = source.slice(fullscreenMatches[0]?.index, posterMatches[0]?.index)
  const layer = playerRender.match(/var [\w$]+=[\w$]+\(\),([\w$]+)=[\w$]+\.firstChild;return \1\.\$\$click=[\w$]+,/)
  const embedded = playerRender.match(/([\w$]+)\.embeddedVideo&&[\w$]+\([\w$]+\.currentTarget\.currentTime\)/)
  if (fullscreenMatches.length !== 1 || posterMatches.length !== 1 || [...source.matchAll(seek)].length !== 1 || !layer || !embedded) {
    throw new Error('The embedded video controls could not be identified.')
  }
  const updated = source
    .replace(fullscreen, (_, ignored, video) => 'event=>togglePortfolioVideoScreen(' + video + ',event.currentTarget)')
    .replace(seek, (_, event, video, update) =>
      '.$$input=' + event + '=>seekPortfolioVideo(' + video + ',' + event + '.currentTarget.valueAsNumber,' + update + ')')
    .replace(poster, (original, url, previous, property, video, label) =>
      url + '!==' + previous + '.t&&(' + property + '(' + video + ',"poster",' + previous + '.t=' + url + '),' +
      embedded[1] + '.embeddedVideo&&setPortfolioVideoCover(' + video + ',' + layer[1] + ',' + url + ')),' +
      label + '!==' + previous + '.a&&' + property + '(' + video + ',"aria-label",' + previous + '.a=' + label + ')')
  const style = 'const videoControlsStyle=document.createElement("style");videoControlsStyle.textContent=' +
    JSON.stringify(controlsStyle) + ';document.head.append(videoControlsStyle);'
  return 'const pendingVideoSeeks=new WeakMap();\n' +
    [setPortfolioVideoCover, seekPortfolioVideo, togglePortfolioVideoScreen].map(helper => helper.toString()).join('\n') +
    '\n' + style + '\n' + updated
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

function connectMirrorVideoViews(source) {
  if (!source.includes('portfolio-videos-views')) return source
  const localEndpoint = '"/api/video-views"'
  if (source.split(localEndpoint).length !== 2) throw new Error('The video-view endpoint could not be identified.')
  return source.replace(localEndpoint, JSON.stringify(mirrorVideoViews))
}

function enableAlbumSwipe(layer, isPhoto, step) {
  if (!isPhoto) return
  layer.style.touchAction = 'pan-y pinch-zoom'
  let start
  let cancelTap = false
  layer.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return
    cancelTap = false
    if (event.pointerType === 'touch') {
      start = { id: event.pointerId, x: event.clientX, y: event.clientY }
    }
  })
  layer.addEventListener('pointercancel', event => {
    if (start?.id === event.pointerId) start = undefined
  })
  layer.addEventListener('pointerup', event => {
    if (start?.id !== event.pointerId) return
    const horizontal = event.clientX - start.x
    const vertical = event.clientY - start.y
    start = undefined
    if (Math.abs(horizontal) < 40 || Math.abs(horizontal) < Math.abs(vertical) * 1.4) return
    cancelTap = true
    step(horizontal < 0 ? 1 : -1)
  })
  layer.addEventListener('click', event => {
    if (!cancelTap) return
    cancelTap = false
    event.stopImmediatePropagation()
    event.preventDefault()
  }, true)
}

// Pages ships a prebuilt phone bundle. Match each Photos control once so a
// new bundle cannot silently drop any of these fixes.
function updatePhotoAlbums(source) {
  if (!source.includes('key:"Places",icon:"Places_Photos"')) return source
  const edits = [
    [
      /var ([\w$]+)=[\w$]+\(\),([\w$]+)=\1\.firstChild;return \2\.\$\$click=[\w$]+,[\w$]+\(\2,[\w$]+\([\w$]+,\{get when\(\)\{return ([\w$]+)\.asset\.mediaType==="video"\}/g,
      (original, _element, layer, props) => {
        const step = source.match(/icon:"UIButtonBarPreviousSlide",get enabled\(\)\{return [\w$]+\(\)>0\},onClick:\(\)=>([\w$]+)\(-1\)/)?.[1]
        if (!step) throw new Error('The album swipe target could not be identified.')
        return original.replace('return ' + layer + '.$$click=', 'return enableAlbumSwipe(' + layer +
          ',' + props + '.asset.mediaType==="image",' + step + '),' + layer + '.$$click=')
      },
    ],
    [
      /\{get when\(\)\{return!([\w$]+)\.embeddedVideo\},get children\(\)\{var ([\w$]+)=[\w$]+\(\),[\w$]+=\2\.firstChild,[\s\S]*?;return ([\w$]+)\([\w$]+,[\w$]+\([\w$]+,\{icon:"UIButtonBarAction",label:"Download"/g,
      (original, _props, toolbar, append) =>
        original.replace(';return ' + append + '(', ';return ' + toolbar + '.setAttribute("data-zexeai-photo-toolbar",""),' + append + '(')
          .replace('label:"Download"', 'get label(){return document.documentElement.lang==="en"?"Download photo":"Скачать фото"}'),
    ],
    [
      /[\w$]+\([\w$]+,[\w$]+\([\w$]+,\{get icon\(\)\{return [\w$]+\(\)\?"UIButtonBarPause":"UIButtonBarPlay"\},get enabled\(\)\{return [\w$]+\.asset\.mediaType==="video"\},get label\(\)\{return [^}]+\},onClick:[\w$]+\}\),[\w$]+\),/g,
      '',
    ],
    [
      /[\w$]+\([\w$]+,[\w$]+\([\w$]+,\{icon:"UIButtonBarTrash"\}\),null\),/g,
      '',
    ],
    [
      /icon:"UIButtonBar(Previous|Next)Slide",get enabled\(\)\{/g,
      (original, direction) => {
        const title = direction === 'Previous' ? ['Previous photo', 'Предыдущее фото'] : ['Next photo', 'Следующее фото']
        return 'icon:"UIButtonBar' + direction + 'Slide",get label(){return document.documentElement.lang==="en"?' +
          JSON.stringify(title[0]) + ':' + JSON.stringify(title[1]) + '},get enabled(){'
      },
      2,
    ],
    [
      /([\w$]+)\.\$\$click=\(\)=>\{var [\w$]+;([\w$]+)\.enabled!==!1&&[^}]+\},[\s\S]*?\.label,[\w$]+=\`\$\{\2\.enabled===!1\?[\w$]+:1\}\`;return /g,
      (original, button, props) => original.slice(0, -'return '.length) + button + '.disabled=' + props + '.enabled===!1;return ',
    ],
    [
      /,get showAction\(\)\{return [\w$]+\(\)===[\w$]+\}(?=,onBack:)/g,
      '',
    ],
    [
      /[\w$]+\([\w$]+,[\w$]+\([\w$]+,\{get when\(\)\{return [\w$]+\(\)!==[\w$]+\},get children\(\)\{var [\w$]+=[\w$]+\(\);return [\w$]+\([\w$]+,[\w$]+\([\w$]+,\{get selected\(\)\{return [\w$]+\(\)\},onSelect:[\w$]+\}\)\),[\w$]+\}\}\),[\w$]+\),/g,
      '',
    ],
    [
      /[\w$]+\(\)===[\w$]+\?"0":\`\$\{[\w$]+\.tabBarHeight\}px\`/g,
      '"0"',
    ],
  ]
  let updated = source
  for (const [pattern, replacement, expected = 1] of edits) {
    if ([...updated.matchAll(pattern)].length !== expected) {
      throw new Error('The photo album controls could not be located: ' + pattern)
    }
    updated = updated.replace(pattern, replacement)
  }
  const style = 'const photoToolbarStyle=document.createElement("style");photoToolbarStyle.textContent=' +
    JSON.stringify(photoToolbarStyle) + ';document.head.append(photoToolbarStyle);'
  return enableAlbumSwipe.toString() + '\n' + style + '\n' + updated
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
  transformPhoneModules(client, source =>
    updatePhotoAlbums(connectMirrorVideoViews(updateVideoControls(updateVideoCatalog(source)))))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  installVideoCovers(resolve(process.argv[2] ?? 'site'))
}
