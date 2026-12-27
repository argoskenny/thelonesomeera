import { opponents } from './roster.js'
import { beatTimes } from './fight.js'
export let lang = window.tleLanguage?.current || initial()
function initial() {
  const query = new URL(location.href).searchParams.get('lang')
  const stored = document.cookie.match(/(?:^|; )tle-lang=(zh|en)/)?.[1]
  return ['zh', 'en'].includes(query) ? query : stored || (/^zh/i.test(navigator.language) ? 'zh' : 'en')
}
export const tr = (zh, en) => (lang === 'zh' ? zh : en)
export function language(next) {
  lang = next
  document.documentElement.lang = tr('zh-Hant', 'en')
  document.title = tr('紅包攻防戰：真的不用啦！', 'RED ENVELOPE SHOWDOWN')
  if (window.tleLanguage) window.tleLanguage.save(next)
  else {
    document.cookie = 'tle-lang=' + next + '; Max-Age=31536000; Path=/; SameSite=Lax'
    const url = new URL(location.href)
    url.searchParams.set('lang', next)
    history.replaceState(null, '', url)
  }
}
export const phases = () => tr(['客氣', '認真', '翻臉', '決戰'], ['Polite', 'Serious', 'Furious', 'Final'])
export const levels = () => opponents.map((o) => tr(...o.level))
export const grades = () => tr(['流暢', '標準', '電影'], ['Smooth', 'Standard', 'Cinematic'])
export const names = (level) => [tr('大舅', 'Uncle'), opponents[level][lang], tr('親戚', 'Family')]
export const moves = () => ({
  kid: tr('奧義・給小孩子的啦！', 'FOR THE KIDS!'),
  palm: tr('秘技・真的不用啦！', 'NO, REALLY!'),
  shake: tr('絕技・改天換你請！', 'YOU GET THE NEXT ONE!'),
  threat: tr('禁術・你這樣我下次不來了', 'I’M NEVER COMING BACK!'),
  family: tr('終極奧義・全家總動員', 'FAMILY PILE-ON!'),
})
export const results = () =>
  tr(['你居然把紅包帶回家了！', '紅包已成功送出！'], ['YOU TOOK IT HOME!', 'ENVELOPE DELIVERED!'])
export const verbs = () =>
  tr(
    ['塞紅包', '格擋', '閃避', '假動作', '特殊技', '必殺技'],
    ['Give', 'Guard', 'Dodge', 'Feint', 'Special', 'Ultimate'],
  )
export const short = () =>
  tr(['塞', '擋', '閃', '騙', '招', '絕'], ['Give', 'Block', 'Dash', 'Fake', 'Skill', 'Ult'])
export const guide = () => [
  [
    tr('移動', 'Move'),
    'WASD',
    tr('左搖桿', 'L stick'),
    tr('左側搖桿靠近對手，走到伸手可及的位置。', 'Use the left stick on touchscreens. Step within arm’s reach.'),
  ],
  [
    tr('塞紅包', 'Give'),
    tr('左鍵 / J', 'LMB / J'),
    'X / □',
    tr(
      '點一下快塞，按住 0.42 秒放開破防。空手出招可推開對方。',
      'Tap to give. Hold for 0.42s and release to break a guard. Push when empty-handed.',
    ),
  ],
  [
    tr('格擋', 'Guard'),
    tr('右鍵 / K', 'RMB / K'),
    'LT / L2',
    tr(
      '按住格擋。接觸前 0.14 秒內按下可完美推辭，直接塞回去。',
      'Hold to block. Press in the last 0.14s before contact to parry and return the envelope.',
    ),
  ],
  [
    tr('閃避', 'Dodge'),
    'Space',
    'A / ×',
    tr('往移動方向閃身，沒按方向就往後跳。', 'Dash in the direction of movement, or hop back from a standstill.'),
  ],
  [
    tr('假動作', 'Feint'),
    'Q',
    'B / ○',
    tr(
      '騙過附近正在防守或蓄力的對手，趁對方鬆手快塞。',
      'Trick a nearby guarding or charging rival into relaxing, then strike.',
    ),
  ],
  [
    tr('拔河', 'Tug'),
    tr('左鍵 / J', 'LMB / J'),
    'X / □',
    tr(
      '同時出手就拔河。光圈縮進金圈時按「塞」，五拍多中者勝。平手維持原持有人。',
      'Clash to start a tug. Press Give as each ring meets gold. Most hits in five beats wins. Ties keep possession.',
    ),
  ],
  [
    tr('特殊技', 'Special'),
    'E',
    'Y / △',
    tr(
      '拿紅包時塞小孩書包，空手連環推掌。朝對方＋E 偷握手塞紅包，背向＋E 讓對手尷尬僵住。冷卻 6.4 秒。',
      'Give via the kid’s bag, or rapid-push when empty. Move toward your rival + Special for a sneaky handshake, away + Special for an awkward freeze. 6.4s cooldown.',
    ),
  ],
  [
    tr('必殺技', 'Ultimate'),
    'R',
    'RB / R1',
    tr(
      '擋、反、閃累積禮貌值，集滿號召全家圍堵。看準時機閃避或完美推辭仍可破解。',
      'Blocks, parries and dodges earn courtesy. At 100 call in the family. A timed dodge or parry can still beat it.',
    ),
  ],
  [
    tr('暫停', 'Pause'),
    'Esc',
    'Menu',
    tr('體力會自動恢復，別一直按住格擋。', 'Take a breather to recover stamina. Don’t hold guard forever.'),
  ],
]
export const notices = () => ({
  parry: tr('完美推辭！', 'PERFECT PARRY!'),
  block: tr('客氣！', 'BLOCKED!'),
  evade: tr('借過一下！', 'EXCUSE ME!'),
  fooled: tr('放鬆警戒！', 'GUARD DOWN!'),
  awkward: tr('空氣突然安靜', 'AWKWARD SILENCE'),
  tired: tr('先喘口氣…', 'CATCH YOUR BREATH'),
  miss: tr('再靠近一點！', 'GET CLOSER!'),
  tugWin: tr('放手啦！', 'LET GO!'),
  sofa: tr('沙發有彈簧！', 'SOFA SPRINGS!'),
  table: tr('阿嬤的橘子！', 'THE TANGERINES!'),
  chair: tr('椅子是無辜的！', 'POOR STOOL!'),
  slipper: tr('拖鞋先走了！', 'SLIPPER LAUNCH!'),
  push: tr('推回去！', 'BACK OFF!'),
  broken: tr('破防！', 'GUARD BREAK!'),
  hit: tr('塞到了！', 'DELIVERED!'),
  take: tr('被塞了！', 'YOU GOT IT!'),
})
export function promptFor(tug) {
  const k = beatTimes.findIndex((v) => v >= tug.age - 0.155)
  const at = beatTimes[k]
  const scale = k < 0 ? 1 : 1 + Math.max(-0.1, (at - tug.age) * 3.7)
  return (
    '<strong>' +
    tr('紅包拔河', 'TUG OF WAR') +
    ' ' +
    tug.points.join(' – ') +
    '</strong><div class="track">' +
    beatTimes.map((v, j) => '<i class="' + (j === k ? 'on' : v < tug.age ? 'past' : '') + '"></i>').join('') +
    '</div><div class="beat"><i style="transform:scale(' +
    scale +
    ')"></i>' +
    tr('塞', 'GIVE') +
    '</div>'
  )
}
