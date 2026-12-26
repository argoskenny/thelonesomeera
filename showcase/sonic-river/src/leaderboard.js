import { courses, guest, riderName } from './ranking.js'
import { clockCentis } from './text.js'

const $ = id => document.getElementById(id)
const field = $('riderName')
const board = $('board')
const tabs = board.querySelectorAll('[data-board]')
const endpoint = '/showcase/sonic-river/leaderboard'
const session = new Map()

export function saved(key) {
  try { return localStorage.getItem(key) ?? session.get(key) } catch { return session.get(key) }
}
export function save(key, value) {
  session.set(key, value)
  try { localStorage.setItem(key, value) } catch { /* Private browsing */ }
}

export function setupLeaderboard(text, stage, changeProfile) {
  let selected, standings, race, requestId = 0
  const dialog = $('nameDialog')
  let name = riderName(saved('sonic-river-name') || '')
  const suffix = () => name === guest ? '' : ':' + name.toLowerCase()
  function rider() {
    const key = 'sonic-river-id' + suffix()
    let id = saved(key)
    if (!id) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('')
      save(key, id)
    }
    return { name, id }
  }
  function openName() {
    field.value = name === guest ? '' : name
    $('skipName').textContent = text(name === guest ? 'skipName' : 'useGuest')
    dialog.showModal()
    if (matchMedia('(pointer:fine)').matches) {
      field.focus()
      field.select()
    }
  }
  function commitName(value) {
    name = riderName(value)
    save('sonic-river-name', name === guest ? '' : name)
    changeProfile()
    dialog.close()
  }
  $('editName').onclick = openName
  $('cancelName').onclick = () => dialog.close()
  $('skipName').onclick = () => commitName('')
  $('nameForm').onsubmit = event => {
    event.preventDefault()
    commitName(field.value)
  }

  async function request(profile, body) {
    const headers = { 'X-Rider': profile.id }
    if (body) headers['Content-Type'] = 'application/json'
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 12000)
    try {
      const response = await fetch(endpoint, {
        method: body ? 'POST' : 'GET', headers, cache: 'no-store',
        body: body && JSON.stringify(body), signal: controller.signal
      })
      if (!response.ok) throw new Error('Leaderboard ' + response.status)
      return await response.json()
    } finally { clearTimeout(timeout) }
  }

  function renderBoard() {
    const total = selected === 'total'
    const list = $('leaders')
    list.replaceChildren()
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.board === selected))
    $('boardRule').textContent = text(total ? 'totalRule' : 'stageRule')
    $('reloadScores').hidden = standings !== null
    const message = $('boardMessage')
    if (!standings) {
      message.textContent = text(standings === null ? 'boardError' : 'fetching')
      return
    }
    const rows = standings[selected]
    const completed = courses.filter(key => standings[key].some(row => row.mine)).length
    message.textContent = total ? text('completed') + '  ' + completed + ' / 3' : ''
    if (!rows.length) message.textContent += (total ? ' · ' : '') + text('empty')
    for (const row of rows) {
      const item = document.createElement('li')
      item.classList.toggle('mine', row.mine)
      const rank = document.createElement('b')
      rank.textContent = String(row.rank).padStart(2, '0')
      const label = document.createElement('bdi')
      label.textContent = row.name === guest ? text('guest') : row.name
      item.append(rank, label)
      if (row.mine) {
        const badge = document.createElement('small')
        badge.textContent = text('me')
        item.append(badge)
      }
      const time = document.createElement('strong')
      time.textContent = clockCentis(row.time)
      item.append(time)
      list.append(item)
    }
  }

  async function show() {
    const id = ++requestId
    standings = undefined
    renderBoard()
    if (!board.open) board.showModal()
    board.scrollTop = 0
    const data = await request(rider()).catch(() => null)
    if (requestId === id) {
      standings = data
      renderBoard()
    }
  }
  $('scores').onclick = $('resultScores').onclick = () => {
    selected = stage()
    show()
  }
  $('closeScores').onclick = () => board.close()
  $('reloadScores').onclick = show
  for (const tab of tabs) tab.onclick = () => {
    selected = tab.dataset.board
    renderBoard()
  }

  async function submit() {
    const entry = race
    $('resend').hidden = true
    if (!entry.trace) {
      $('posted').textContent = text('tooLong')
      return
    }
    $('posted').textContent = text('sending')
    const data = await request(entry, { stage: entry.stage, name: entry.name, trace: entry.trace }).catch(() => null)
    if (race !== entry) return
    const mine = data?.[entry.stage]?.find(row => row.mine)
    $('posted').textContent = mine ? text('verified') + '  #' + mine.rank : text('unsent')
    $('resend').hidden = !!mine
    if (mine && board.open) {
      ++requestId
      standings = data
      renderBoard()
    }
  }
  $('resend').onclick = submit
  return {
    suffix, openName,
    displayName: () => name === guest ? text('guest') : name,
    begin() { race = { ...rider(), stage: stage() } },
    finish(trace) {
      race.trace = trace
      submit()
    }
  }
}
