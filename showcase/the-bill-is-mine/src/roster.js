import { atReader } from './game.js'

export const statuses = {
  paying: ['刷卡中', 'Paying'],
  flying: ['被撞飛', 'Flying'],
  down: ['倒地', 'Down'],
  hit: ['中招', 'Hit'],
  spin: ['迴旋', 'Spin'],
  dash: ['衝撞', 'Dash'],
  swipe: ['揮卡', 'Swipe'],
  reader: ['就位', 'At till'],
  moving: ['搶位', 'Moving'],
  ready: ['待命', 'Ready'],
}

export function statusOf(person, payer) {
  if (person === payer) return 'paying'
  if (person.stun) {
    if (!person.flight?.heavy) return 'hit'
    return person.flight.landed ? 'down' : 'flying'
  }
  if (person.spin) return 'spin'
  if (person.dash) return 'dash'
  if (person.swing) return 'swipe'
  if (atReader(person)) return 'reader'
  return person.speed > 0.4 ? 'moving' : 'ready'
}
