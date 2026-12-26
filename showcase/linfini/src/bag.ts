import './bag.css'

export const prices: Record<string, [number, number]> = {
  Noir: [125, 185],
  Rose: [120, 175],
  Azur: [115, 165],
  Ambre: [135, 195],
}

type Item = { name: string, ml: number, qty: number }
const key = 'linfini.bag.v1'

function unitPrice({ name, ml }: Pick<Item, 'name' | 'ml'>) {
  return prices[name]![ml === 50 ? 0 : 1]
}

function restore(): Item[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]')
    if (!Array.isArray(data)) return []
    return data.filter(item => item && typeof item.name === 'string'
      && Object.prototype.hasOwnProperty.call(prices, item.name)
      && (item.ml === 50 || item.ml === 100)
      && Number.isSafeInteger(item.qty) && item.qty > 0)
  } catch {
    return []
  }
}

export function createBag(
  onCount: (n: number) => void,
  onBrowse: () => void,
  onToggle: (open: boolean) => void,
) {
  const items = restore()
  const drawer = document.createElement('dialog')
  drawer.className = 'bag-drawer'
  drawer.setAttribute('data-lenis-prevent', '')
  drawer.setAttribute('aria-labelledby', 'bag-title')
  drawer.innerHTML = `
    <div class="bag-head">
      <h2 id="bag-title"></h2>
      <button data-act="close" autofocus>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M3 3l18 18M3 21L21 3" stroke="currentColor" />
        </svg>
      </button>
    </div>
    <div class="bag-body"></div>
    <div class="bag-foot" aria-live="polite"></div>`
  document.body.append(drawer)

  const title = drawer.querySelector('h2')!
  const close = drawer.querySelector('button')!
  const body = drawer.querySelector<HTMLElement>('.bag-body')!
  const foot = drawer.querySelector<HTMLElement>('.bag-foot')!
  let en = false
  let complete = false
  const t = (english: string, chinese: string) => en ? english : chinese
  const count = () => items.reduce((sum, item) => sum + item.qty, 0)
  const euros = (amount: number) => '€ ' + amount.toLocaleString(en ? 'en-IE' : 'zh-TW')

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(items))
    } catch { /* Keep the bag usable when browser storage is blocked. */ }
    onCount(count())
  }

  function render() {
    close.setAttribute('aria-label', t('Close bag', '關閉購物袋'))
    title.textContent = t('Shopping bag', '購物袋')
    const browse = t('Explore the collection', '探索香水系列')
    if (!items.length) {
      body.innerHTML = `<div class="bag-message" role="status">
        <p>${complete ? t('Thank you.', '謝謝你的選購。') : t('Your bag is empty.', '購物袋裡還沒有香水。')}</p>
        ${complete ? t('Demo complete. No payment was taken and no order was sent.', '已完成模擬結帳，沒有扣款或送出訂單。') : ''}
      </div>`
      foot.innerHTML = `<button class="bag-primary" data-act="browse">${browse}</button>`
      return
    }

    body.innerHTML = items.map(({ name, ml, qty }, i) => {
      const label = `${name} ${ml} ml`
      return `<div class="bag-line" data-line="${i}" role="group" aria-label="${label}">
        <h3>${name}</h3>
        <span>${euros(unitPrice({ name, ml }) * qty)}</span>
        <small>${t('Eau de parfum', '淡香精')} &nbsp; / &nbsp; ${ml} ml</small>
        <div class="bag-stepper">
          <button data-act="less" aria-label="${t('Decrease quantity', '減少數量')}">−</button>
          <span aria-live="polite">${qty}</span>
          <button data-act="more" aria-label="${t('Increase quantity', '增加數量')}">+</button>
        </div>
        <button class="bag-remove" data-act="remove">${t('Remove', '移除')}</button>
      </div>`
    }).join('')
    const total = items.reduce((sum, item) => sum + unitPrice(item) * item.qty, 0)
    foot.innerHTML = `
      <p>${t('Total', '合計')} <span>${euros(total)}</span></p>
      <button class="bag-primary" data-act="order">${t('Simulate checkout', '模擬結帳')}</button>
      <button class="bag-browse" data-act="browse">${t('Continue shopping', '繼續選購')}</button>`
  }

  function open() {
    complete = false
    render()
    drawer.returnValue = ''
    drawer.showModal()
    drawer.scrollTop = 0
    body.scrollTop = 0
    onToggle(true)
  }

  drawer.addEventListener('close', () => {
    onToggle(false)
    if (drawer.returnValue === 'browse') onBrowse()
  })
  drawer.addEventListener('click', event => {
    if (event.target === drawer && event.clientX < drawer.getBoundingClientRect().left) {
      drawer.close()
      return
    }
    const button = (event.target as Element).closest('button')
    if (!button) return
    const action = button.dataset.act
    if (action === 'close' || action === 'browse') {
      drawer.close(action)
      return
    }
    if (action === 'order') {
      complete = true
      items.length = 0
      save()
      render()
      foot.querySelector('button')?.focus()
      return
    }
    const i = Number(button.closest<HTMLElement>('[data-line]')?.dataset.line)
    const item = items[i]
    if (!item) return
    item.qty += action === 'more' ? 1 : -1
    if (!item.qty || action === 'remove') items.splice(i, 1)
    save()
    render()
    const next = Math.min(i, items.length - 1)
    const control = body.querySelector<HTMLElement>(`[data-line="${next}"] [data-act="${action}"]`)
    const focusTarget = control ?? foot.querySelector('button')
    focusTarget?.focus()
  })

  onCount(count())
  return {
    open,
    add(name: string, ml: number, price: number) {
      if (!Object.prototype.hasOwnProperty.call(prices, name) || (ml !== 50 && ml !== 100)
        || price !== unitPrice({ name, ml })) throw new Error('Invalid fragrance selection')
      const i = items.findIndex(item => item.name === name && item.ml === ml)
      const qty = i < 0 ? 1 : items.splice(i, 1)[0]!.qty + 1
      items.unshift({ name, ml, qty })
      save()
      open()
    },
    language(english: boolean) {
      en = english
      if (drawer.open) render()
    },
  }
}
