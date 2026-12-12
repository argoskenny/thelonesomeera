// Each patrol runs between two points in the same neighbourhood.
export const sectors=[
  {name:'舊城區',objective:'清除舊城街道的守軍',patrols:[
    [-.64,11,1.7,8],[-2.55,5.3,-5,5.3],[4.35,1.41,6.3,1.41],[-1.7,-6.45,-.9,-2]
  ]},
  {name:'西區鑄造廠',objective:'清空鑄造廠貨運場',patrols:[
    [-21,7,-27,7],[-27,23,-27,15],[-42,14,-42,22],[-50,26,-45,30]
  ]},
  {name:'聖莫爾車站',objective:'奪回車站月台',patrols:[
    [-42,-8,-42,-16],[-31,-18,-31,-12],[-48,-25,-53,-25],[-36,-35,-28,-35]
  ]},
  {name:'鐘樓廣場',objective:'肅清教堂廣場',patrols:[
    [3.4,-20.63,6,-20.6],[-7.85,-24.7,-12,-24.7],[9.92,-30.15,7,-30.15],[-2.95,-33.6,-6,-33.6]
  ]},
  {name:'東城市集',objective:'搜索市集與拱廊',patrols:[
    [25,-27,31,-27],[39,-25,39,-16],[52,-18,52,-11],[39,-6,41,-2]
  ]},
  {name:'咖啡館街',objective:'清空咖啡館周圍街道',patrols:[
    [47,15,47,22],[40,28,33,28],[21,23,21,18]
  ]}
]
export const APPROACH=sectors.length, DEFENSE=APPROACH+1
export const objectives=[...sectors,
  {name:'撤離訊號',objective:'抵達教堂撤離點'},
  {name:'最後防線',objective:'守住教堂撤離區'}
]
export const squads=sectors.flatMap(({patrols},group)=>patrols.map(([x,z,tx,tz])=>({x,z,group,patrol:{x:tx,z:tz}})))
export const reinforcements=[
  [-1.8,-7,0],[6.2,-9,0],[-14.5,-18,6],[12.6,-14,6],[-4,-12.5,12],[4.2,-7.65,12]
].map(([x,z,delay])=>({x,z,delay,group:DEFENSE}))
