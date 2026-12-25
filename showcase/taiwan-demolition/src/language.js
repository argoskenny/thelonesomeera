const labels = {
  cleanup: ['清除已拆除廢棄物', 'Clear demolition debris'],
  clearing: ['清除中…', 'Clearing…'],
  quality: ['低畫質', 'Low graphics'],
  game: ['台灣建築拆除模擬器', 'Taiwan Demolition Simulator'],
  company: ['永安拆除工程', 'YONG AN DEMOLITION'],
  first: ['台灣建築', 'TAIWAN'], second: ['拆除模擬器', 'DEMOLITION'], third: ['', 'SIMULATOR'],
  subtitle: ['Taiwan Demolition Simulator', 'Wanhua District · Taipei'],
  address: ['台北市・萬華區', 'Taipei, Taiwan'],
  free: ['自由拆除', 'Free play'], challenge: ['限時挑戰', 'Time trial'], help: ['操作說明', 'Controls'],
  home: ['回作者首頁', 'Author homepage'], lang: ['切換至英文', 'Switch to Traditional Chinese'],
  sound: ['關閉音效', 'Mute'], muted: ['開啟音效', 'Unmute'], full: ['全螢幕', 'Fullscreen'],
  pause: ['暫停施工', 'Pause'], resume: ['繼續施工', 'Resume'], restart: ['重新開工', 'Restart'],
  close: ['知道了', 'Got it'], menu: ['回主選單', 'Main menu'], look: ['轉動視角', 'Look around'],
  move: ['移動', 'Move'], swipe: ['在畫面上滑動', 'Swipe'], mouse: ['滑鼠移動或右鍵拖曳', 'Mouse or right drag'],
  walk: ['左側搖桿', 'Left stick'], attack: ['拆除', 'Strike'], fire: ['按住左鍵或空白鍵', 'Hold click or Space'],
  use: ['切換工具', 'Select tool'], select: ['點下方圖示', 'Tap a tool'],
  slow: ['慢動作', 'Slow motion'], view: ['視角', 'View'], front: ['第一人稱', 'First person'],
  follow: ['第三人稱', 'Third person'], hammer: ['大槌', 'Sledge'], drill: ['電動破碎鎚', 'Breaker'],
  excavator: ['怪手', 'Excavator'], ball: ['破壞球', 'Wrecker'],
  cost: ['拆除淨額', 'Net pay'], noise: ['鄰居抗議指數', 'Complaints'], demolition: ['廢棄大樓拆除', 'Derelict building demolition'],
  plan: ['工區平面圖，黃色為待拆建築，白色箭頭為目前位置','Site map. Yellow buildings remain. The white arrow marks your position.'],
  worksite: ['民安街工區','Min’an Street'], completed: ['已拆 # 棟','# down'], next: ['拆除目標','Target'],
  demo: ['拆除率', 'Demolished'], streak: ['連鎖', 'Chain'], best: ['最高連鎖', 'Best chain'],
  goal: ['限時 6 分鐘，拆除率達 90% 就過關。慢動作期間照常計時。', 'Demolish 90% in 6 minutes. Slow motion does not slow the clock.'],
  rules: ['民安街圍籬內有 9 棟相連的廢棄大樓。從警示燈旁的入口駛入，沿外圍拆掉一樓支柱，再往中心推進。連鎖拆除有獎金。機具能撞飛路障和盆栽。紅色準星代表鄰房或街道物件，誤拆要賠兩倍。', 'Nine adjoining buildings fill the fenced block on Min’an Street. Enter at a marked gate and knock out ground-floor columns from the perimeter inward. Chain breaks earn bonuses. Machines can ram barriers and pots. A red reticle marks neighbouring buildings and street objects. Damage costs double.'],
  tip: ['WASD 移動　·　右鍵拖曳瞄準　·　按住左鍵拆除　·　Esc 暫停', 'WASD move   ·   Right drag to aim   ·   Hold click to strike   ·   Esc pause'],
  touchTip: ['左手移動，右手滑動瞄準，按住拆除', 'Move on the left, swipe to aim and hold Strike'],
  hint: ['先從騎樓的柱子下手！', 'Start with the columns under the arcade!'],
  flank: ['繞到另一側，從外排往中間拆！', 'Circle the block and work your way inward!'],
  planter: ['盆栽', 'Potted plant'], cone: ['三角錐', 'Traffic cone'],
  fence: ['施工圍籬','Site fence'], fenceComplaint: ['圍籬拆了，工地誰顧啦！','Who’s guarding the site without a fence?'],
  barrier: ['施工路障', 'Barricade'], sign: ['招牌', 'Sign'], cover: ['孔蓋', 'Utility cover'],
  planterComplaint: ['阿姨養了十年的盆栽啊！', 'She grew that plant for ten years!'],
  coneComplaint: ['三角錐招你惹你了？', 'What did that cone ever do to you?'],
  barrierComplaint: ['「禁止通行」你有看到嗎？', 'Did you miss the road closed sign?'],
  roadSign: ['路牌', 'Street sign'],
  roadSignComplaint: ['路牌拆了，便當要送去哪裡啦？', 'How will the lunch delivery find us now?'],
  signComplaint: ['招牌拆了，人家怎麼做生意？', 'How will customers find the shop now?'],
  coverComplaint: ['孔蓋給我蓋回去啦！', 'Put that cover back!'],
  branch: ['樹枝', 'Branch'], stump: ['樹頭', 'Stump'], log: ['斷木', 'Log'],
  tree: ['行道樹', 'Tree'], pole: ['電線桿', 'Utility pole'],
  scooter: ['機車', 'Scooter'], wire: ['電線', 'Power line'],
  streetRisk: ['誤拆扣款', 'Penalty'],
  treeComplaint: ['叫你拆房子，你跑去伐木喔？', 'Since when are we lumberjacks?'],
  poleComplaint: ['電線桿也拆？台電要來找我了啦！', 'A whole pole? You can call the power company!'],
  wireComplaint: ['整條街都沒冷氣了啦！', 'You just cut the AC for the whole block!'],
  scooterComplaint: ['那台是我剛分期買的啦！', 'I still owe 24 payments on that scooter!'],
  caution: ['鄰房・誤拆扣款', 'Off site · Penalty'],
  fine: ['誤拆扣款', 'Penalties'], gross: ['破壞金額', 'Damage earned'],
  protest: ['鄰居抗議', 'Noise complaint'],
  boss: ['工頭', 'Boss'], furious: ['工頭暴怒', 'Boss is furious'],
  wrong: ['喂！這棟不是我們要拆的！', 'Hey! Wrong building!'],
  soup: ['人家還在煮麵，你給我拆廚房？', 'They’re still cooking in there!'],
  bill: ['里長在樓下！你自己去解釋！', 'Go explain that to the neighbours!'],
  gone: ['整棟都沒了！你連我的飯碗也拆了！', 'There goes the building. And my job!'],
  overtime: ['留下來清場', 'Stay on site'],
  debts: ['九棟完工，工頭拿著賠償單在等你。', 'All nine down. The boss has the repair bill.'],
  noiseHigh: ['隔壁阿姨已經打第三通電話了！', 'That’s the third call from next door!'],
  almost: ['鄰居問明天還能不能睡午覺。', 'The neighbours would like their naps back.'],
  column: ['承重柱', 'Column'], beam: ['樑', 'Beam'], wall: ['磚牆', 'Wall'], glass: ['玻璃', 'Glass'],
  slab: ['樓板', 'Slab'], metal: ['鐵件', 'Sheet metal'], prop: ['附屬物', 'Fixture'], rubble: ['瓦礫', 'Rubble'],
  closer: ['請靠近', 'Move closer'], aim: ['瞄準物件', 'Aim at an object'],
  loading: ['準備機具中…', 'Loading…'], error: ['無法啟動 3D 場景，請確認 WebGL 2 可用後重新整理。', 'Could not start the 3D scene. Check WebGL 2 and reload.'],
  done: ['廢棄大樓拆除完成！', 'Demolition complete!'], win: ['提前完工！', 'Contract complete!'],
  lost: ['下班時間到！', 'Time’s up!'], finish: ['九棟全拆，工地主任請喝涼的！', 'All nine down. Cold drinks on the boss!'],
  personal: ['個人最佳', 'Personal best'], left: ['剩餘時間', 'Time left'], sec: ['秒', 's'],
  tilt: ['右上角按鈕', 'Top right buttons'], button: ['按住拆除鍵', 'Hold Strike']
}
let en = (window.tleLanguage?.current ?? new URLSearchParams(location.search).get('lang') ??
  (/^zh/i.test(navigator.language) ? 'zh' : 'en')) === 'en'
export function t(key) { return labels[key][Number(en)] }
export function language(toggle = false) {
  if (toggle) {
    en = !en
    const choice = en ? 'en' : 'zh'
    if (window.tleLanguage) window.tleLanguage.save(choice)
    else {
      const url = new URL(location.href)
      url.searchParams.set('lang', choice)
      history.replaceState({}, '', url)
    }
  }
  document.documentElement.lang = en ? 'en' : 'zh-Hant'
  document.title = t('game') + ' | The Lonesome Era'
  document.getElementById('lang').textContent = en ? '繁中' : 'EN'
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t) })
  document.querySelectorAll('[data-label],nav button,#actions button').forEach(el => {
    const key = el.dataset.label || (el.id === 'perspective' ? 'view' : el.id)
    el.setAttribute('aria-label', t(key))
    el.title = t(key)
  })
}
