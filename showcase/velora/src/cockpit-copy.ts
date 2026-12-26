import type { Pair } from './copy'

export const hues = ['#ff691d', '#79dfff', '#e8c1ff']
export const profiles = ['TOUR', 'SPORT', 'TRACK']

type Guide = {
  name: Pair
  title: Pair
  intro: Pair
  control: Pair
  options: Pair[]
  notes: Pair[]
}

export const guides: Guide[] = [
  {
    name: ['Steering wheel', '方向盤'],
    title: ['Steering wheel', '多功能方向盤'],
    intro: [
      'The flat upper rim keeps the speed readout in view. A copper marker shows straight ahead. Behind the grips, the − and + paddles adjust how much energy the motors recover when you lift off.',
      '平頂輪圈讓出儀表視線，正上方的銅橘色刻線標示回正位置。雙手握住打孔皮革時，指尖就能碰到後方的 −／＋ 撥片，調整鬆開加速踏板時的動能回收強度。',
    ],
    control: ['Drive mode · thumb dial', '駕駛模式 · 右側旋鈕'],
    options: [
      ['Tour', '巡航'],
      ['Sport', '運動'],
      ['Track', '賽道'],
    ],
    notes: [
      [
        'Tour smooths the first part of pedal travel for fine control in traffic.',
        '巡航模式讓踏板前段的動力輸出更平緩，方便低速跟車。',
      ],
      [
        'Sport brings torque in earlier as you press the pedal on corner exit.',
        '運動模式讓扭力更早湧現，出彎時輕踩踏板就有明顯反應。',
      ],
      [
        'Track gives the pedal its most direct response. Lime markings identify the mode at a glance.',
        '賽道模式的踏板反應最直接，右側旋鈕和儀表以亮黃綠色標示。',
      ],
    ],
  },
  {
    name: ['Instruments', '儀表板'],
    title: ['Digital cluster', '數位儀表板'],
    intro: [
      'Speed stays in the centre as you switch pages. The letter above it shows the selected gear. The arc separates energy recovery on the left from motor output on the right.',
      '切換資訊頁時，車速始終留在正中央，上方字母顯示目前檔位。沿著圓弧往左讀是回收功率，往右則是馬達輸出。下緣的模式名稱與方向盤旋鈕同步。',
    ],
    control: ['Tap the display to switch', '點按儀表切換頁面'],
    options: [
      ['Power', '動力輸出'],
      ['Energy', '能量回收'],
    ],
    notes: [
      [
        'Battery charge is on the left. At rest in Park, the motor delivers 0 kW.',
        '左側顯示剩餘電量，右側顯示即時功率。車輛停在 P 檔，馬達輸出為 0 kW。',
      ],
      [
        'The left readout is pack temperature. On the right, II indicates the second recovery level.',
        '左側顯示電池溫度。右側的 II 表示回收強度第二段，停車時沒有能量回流。',
      ],
    ],
  },
  {
    name: ['Centre console', '中控台'],
    title: ['Centre console', '懸浮式中控台'],
    intro: [
      'From the centre seat, your right hand falls on the angled console. The raised selector keys flank the hazard switch. A knurled alloy dial below the screen gives your fingertips a reference in the dark.',
      '中控台向中央駕駛座傾斜，右手自然垂下就能碰到旋鈕。螢幕下方的實體選檔鍵分列在警示燈開關兩側，金屬旋鈕外圈刻有細密滾花，夜間也能憑觸感定位。',
    ],
    control: ['Ambient light · colour dial', '氛圍燈 · 點選色樣或旋鈕'],
    options: [
      ['Amber', '琥珀橘'],
      ['Glacier', '冰川藍'],
      ['Iris', '鳶尾紫'],
    ],
    notes: [
      [
        'Warm light traces the dashboard seam and the rim of each air vent.',
        '暖橘光沿著儀表台接縫延伸到兩側車門，也勾勒出圓形出風口。',
      ],
      [
        'A cool line crosses the dash. Look down to see the same blue around the dial.',
        '冷藍光橫跨儀表台，低頭可以看到旋鈕邊緣亮起相同的光圈。',
      ],
      [
        'Soft violet picks out the edge of the carbon spine and spills into the footwell.',
        '紫光沿著碳纖維中控台兩側向下延伸，映在駕駛座前方的腳踏空間。',
      ],
    ],
  },
]
