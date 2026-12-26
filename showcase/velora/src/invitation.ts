import { tr, language } from './copy'

export function invitation(summary: () => string) {
  const dialog = document.querySelector<HTMLDialogElement>('#invitation')!
  const form = dialog.querySelector('form')!
  const date = form.querySelector<HTMLInputElement>('#date')!
  const time = form.querySelector<HTMLInputElement>('#time')!
  const pass = dialog.querySelector<HTMLElement>('#pass')!
  const invalid = dialog.querySelector<HTMLElement>('#invalid')!
  const download = dialog.querySelector<HTMLAnchorElement>('#save')!
  const stamp = (when: Date) =>
    when
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '')
  function edit() {
    form.hidden = false
    pass.hidden = invalid.hidden = true
    URL.revokeObjectURL(download.href)
    download.removeAttribute('href')
  }
  dialog.querySelector<HTMLButtonElement>('#revise')!.onclick = edit
  dialog.addEventListener('close', edit)
  document.querySelector<HTMLButtonElement>('#book')!.onclick = () => {
    const now = new Date()
    date.min = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-')
    dialog.showModal()
  }
  form.oninput = () => {
    invalid.hidden = true
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const when = new Date(date.value + 'T' + time.value)
    if (!Number.isFinite(+when) || +when <= Date.now()) {
      invalid.hidden = false
      return
    }
    const text = tr('invitation')
    const guest = form.querySelector<HTMLInputElement>('#guest')!.value.trim()
    pass.querySelector('h3')!.textContent = guest
    const local = when.toLocaleString(language === 'zh' ? 'zh-TW' : 'en', {
      dateStyle: 'long',
      timeStyle: 'short',
    })
    pass.querySelector('p')!.textContent = local + '\n' + summary()
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//VELORA//AERA Concept//EN',
      'BEGIN:VEVENT',
      'UID:' + crypto.randomUUID() + '@velora.invalid',
      'DTSTAMP:' + stamp(new Date()),
      'DTSTART:' + stamp(when),
      'DTEND:' + stamp(new Date(+when + 3600000)),
      'SUMMARY:[DEMO] ' + text,
      'DESCRIPTION:' + tr('demo'),
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n')
    download.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
    form.hidden = true
    pass.hidden = false
    download.focus()
  }
}
