import {shopColliders} from './city-shopfronts.js';

// Coordinates are metres. Local +Z points away from a shopfront, towards its customers.
export const stallTypes = [
  ['蚵仔煎', 'Oyster omelette', 'griddle'], ['炭火雞排', 'Charcoal chicken', 'grill'],
  ['胡椒餅', 'Pepper buns', 'oven'], ['珍珠奶茶', 'Bubble tea', 'drinks'],
  ['藥燉排骨', 'Herbal pork ribs', 'soup'], ['烤玉米', 'Charcoal corn', 'grill'],
  ['地瓜球', 'Sweet potato puffs', 'fryer'], ['豆花', 'Tofu pudding', 'dessert'],
  ['大腸麵線', 'Vermicelli soup', 'soup'], ['甘蔗汁', 'Sugarcane juice', 'fruit'],
  ['鹽酥雞', 'Taiwanese fried chicken', 'fryer'], ['炙烤魷魚', 'Grilled squid', 'grill'],
  ['花生捲冰淇淋', 'Peanut ice cream rolls', 'dessert'], ['筒仔米糕', 'Sticky rice pudding', 'steam'],
  ['生煎包', 'Pan-fried buns', 'griddle'], ['冬瓜茶', 'Winter melon tea', 'drinks'],
  ['滷味', 'Braised delights', 'soup'], ['烤肉串', 'Meat skewers', 'grill'],
  ['涼拌青木瓜', 'Green papaya salad', 'fruit'], ['紅豆餅', 'Red bean cakes', 'griddle'],
  ['古早味紅茶', 'Old-fashioned black tea', 'drinks'], ['烤香腸', 'Grilled sausage', 'grill'],
  ['炸鮮奶', 'Fried milk', 'fryer'], ['水餃', 'Handmade dumplings', 'steam'],
  ['四神湯', 'Four-herb broth', 'soup'], ['木瓜牛奶', 'Papaya milk', 'fruit'],
  ['蔥油餅', 'Scallion pancakes', 'griddle'], ['雞蛋糕', 'Egg cakes', 'griddle'],
  ['烤番薯', 'Roasted sweet potato', 'oven'], ['愛玉冰', 'Aiyu jelly', 'dessert'],
  ['糖葫蘆', 'Candied fruit', 'fruit'], ['臭豆腐', 'Stinky tofu', 'fryer'],
  ['羊肉炒麵', 'Lamb chow mein', 'griddle'], ['黑輪', 'Taiwanese oden', 'soup'],
  ['小籠包', 'Steamed soup dumplings', 'steam'], ['仙草茶', 'Grass jelly tea', 'drinks'],
  ['滷肉飯', 'Braised pork rice', 'steam'], ['炸花枝丸', 'Cuttlefish balls', 'fryer'],
  ['鹹水雞', 'Saltwater chicken', 'steam'], ['切仔麵', 'Noodle soup', 'soup'],
  ['古早味彈珠', 'Marble games', 'games'], ['撈金魚', 'Goldfish scooping', 'games'],
  ['手工皮件', 'Leather goods', 'craft'], ['繡花布包', 'Embroidered bags', 'craft'],
  ['廟口挽面', 'Threading salon', 'craft'], ['絹印明信片', 'Silkscreen postcards', 'craft']
];

export const randomFor = (seed) => {
  let n = seed | 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) | 0;
    return (n >>> 0) / 4294967296;
  };
};

export function localAt(site, lateral, outward) {
  return {
    x: site.x + Math.cos(site.angle) * lateral + Math.sin(site.angle) * outward,
    z: site.z - Math.sin(site.angle) * lateral + Math.cos(site.angle) * outward,
  };
}

function footprint(site, w, d, offset = 0) {
  const pos = localAt(site, 0, offset);
  const c = Math.abs(Math.cos(site.angle)),s = Math.abs(Math.sin(site.angle));
  const dx = (w*c+d*s)/2;
  const dz = (w*s+d*c)/2;
  return {minX: pos.x - dx, maxX: pos.x + dx, minZ: pos.z - dz, maxZ: pos.z + dz};
}

const shops = [
  '金和春藥行','祥記鐘錶','萬福茶莊','榕安布行','新榮理髮廳','明玉銀樓','東興五金','安泰商號',
  '春雨花坊','國光照相館','永新洗衣','良友書局','榮美西服','松記米店','福安宮','上好餅舖',
  '大新皮鞋','瑞香雜貨','阿娟麵店','玉芳茶室','東海漁具','新生刻印','合成行','永發車業',
  '茂昌眼鏡','後街製麵','百樂文具','協力水電','榕安郵局','普安診所','美芳鈕釦','島嶼唱片',
  '福德堂','永欣旅社','益民鐘錶','榮發陶器','裕春茶園','佳安鎖印','民權修鞋','富貴商行',
  '香林餅家','秀珠布莊','裕安冰果室','春光洋傘','志明車行','天和燈飾','明昌機車行','金興百貨',
  '來來唱片','萬昌商店','光華戲院','太平電料','夜光攝影','榕安合作社','美美髮廊','瑞豐香舖',
  '榕安大旅社','榕安公民會館'
];

const shopEnglish = [
  'Golden Spring Apothecary','Hsiang Watch Repair','Wanfu Tea','Rongan Textiles','Xinrong Barber','Mingyu Jewellery','Dongxing Hardware','Antai General Store',
  'Spring Rain Florist','Kuokuang Photo Studio','Yongxin Laundry','Friends Bookshop','Rongmei Tailor','Song Rice Merchant','Fuan Temple','Shanghao Bakery',
  'Daxin Shoes','Ruixiang Sundries','Juan Noodle Shop','Yufang Tea Room','East Sea Fishing Gear','Xinsheng Engraving','Hecheng Supply','Yongfa Motors',
  'Maochang Optics','Back Lane Noodle Works','Baile Stationery','Xieli Plumbing','Rongan Post Office','Puan Clinic','Meifang Buttons','Island Records',
  'Fude Hall','Yongxin Inn','Yimin Clock Shop','Rongfa Pottery','Yuchun Tea','Jiaan Locksmith','Minquan Cobbler','Fugui Trading',
  'Xianglin Bakery','Xiuzhu Fabrics','Yuan Fruit Parlour','Spring Light Umbrellas','Zhiming Bicycles','Tianhe Lighting','Mingchang Scooter Repair','Jinxing Department Store',
  'Lailai Records','Wanchang Store','Guanghua Cinema','Taiping Electric','Night Light Photography','Rongan Cooperative','Meimei Salon','Ruifeng Incense',
  'Rongan Grand Hotel','Rongan Civic Hall'
];

export function makeLayout() {
  const rand = randomFor(61832);
  const districts = [
    {x:-40,z:-24.5,name:'榕安北街',en:'Rongan North Street'},
    {x:0,z:-24.5,name:'福德廟埕',en:'Temple Square'},
    {x:40,z:-24.5,name:'旅社口',en:'Hotel Row'},
    {x:-40,z:24.5,name:'雨巷布市',en:'Textile Alley'},
    {x:0,z:24.5,name:'南街食堂',en:'South Street Kitchens'},
    {x:40,z:24.5,name:'東門老街',en:'East Gate Lane'}
  ];
  const bounds = {minX:-70,maxX:70,minZ:-63,maxZ:63};
  const spawn = {x:-57.6,z:-49.65,yaw:-1.50};
  const roads = [
    ...[-60,-20,20,60].map(x => ({x1:x,z1:-57,x2:x,z2:57,width:13.6})),
    ...[-49,0,49].map(z => ({x1:-69,z1:z,x2:69,z2:z,width:13.6}))
  ];
  const colliders = [], buildings = [], stalls = [], vending = [], walkerRoutes = [], workerSites = [];
  function addBuilding(x,z,angle,w,d,floors,district) {
    const id = buildings.length;
    const building = {x,z,angle,w,d,floors,id,district,name:shops[id],h:3.65+(floors-1)*2.7,style:Math.floor(rand()*8)};
    const bounds = footprint(building,w,d);
    Object.assign(building,bounds,{width:bounds.maxX-bounds.minX,depth:bounds.maxZ-bounds.minZ,frontage:localAt(building,0,d/2+.4),en:shopEnglish[id]});
    buildings.push(building);
    colliders.push(...shopColliders(building));
  }

  districts.forEach((district, index) => {
    for (const side of [-1,1]) {
      let edge = district.x - 13.08;
      const widths = [0,1,2,3].map(() => 5.5+rand()*2.1);
      const sum = widths.reduce((a,b) => a+b);
      widths.forEach(weight => {
        const w = weight/sum*26.16;
        const d = 14.4+rand()*2.2;
        const setback = rand()*.52;
        const z = district.z + side*(24.5-7.2-setback-d/2);
        addBuilding(edge+w/2,z,side>0?0:Math.PI,w-.09,d,2+Math.floor(rand()*4),index);
        edge += w;
      });
    }
    // Opposing loops vary both the lane and the direction that browsers take.
    for (const lane of [1.12,1.94]) {
      const l = district.x - 20 + lane, r = district.x + 20 - lane;
      const n = district.z - 24.5 + lane, s = district.z + 24.5 - lane;
      const points = [[l+1.4,n],[r-1.4,n],[r,n+1.4],[r,s-1.4],[r-1.4,s],[l+1.4,s],[l,s-1.4],[l,n+1.4]];
      if (lane < 1.5) points.reverse();
      walkerRoutes.push(points.map(([x,z])=>({x,z})));
    }
  });
  for (let i=0;i<8;i++) addBuilding(-56+i*16,-59.9,0,15.78,6.5,2+Math.floor(rand()*4),Math.min(2, Math.floor(i*3/8)));
  addBuilding(66.45,-48.8,-Math.PI/2,12.8,6.65,7,2);
  addBuilding(0,59.5,Math.PI,26,6.2,3,4);

  const addStall = (x,z,angle,district,width) => {
    const id=stalls.length;
    let typeId=(id*17+Math.floor(id/46)*3)%46;
    if (id<48 && (typeId===15 || typeId===41)) typeId=id%2?1:6;
    if (id===59) typeId=15;
    if (id===80) typeId=41;
    if (typeId===41 && id<72) typeId=40;
    const [name,en,kind]=stallTypes[typeId];
    const w=Math.min(width,2.65+rand()*.78), d=1.66+rand()*.3;
    const cartAngle=angle+Math.sin(id*12.53)*.063;
    const s={id,x,z,angle:cartAngle,w,d,type:typeId,kind,name,en,district,variant:Math.floor(rand()*6)};
    s.frontage=localAt(s,0,1.18);
    stalls.push(s);
    // Counter is in front, vendor stands inside the canopy with room to turn.
    colliders.push(footprint(s,w-.1,.94,.31));
    workerSites.push({...localAt(s,0,-.72),angle,district});
  };
  [-49,0,49].forEach((z,row)=>{
    const perSide=[8,4,2][row];
    for(let col=0;col<3;col++) for(const side of [-1,1]) for(let i=0;i<perSide;i++) {
      const slot=28.4/perSide;
      const x=-40+col*40-14.2+slot*(i+.5);
      const pos=z+side*(4.24+rand()*.32);
      addStall(x,pos,side<0?0:Math.PI,col+(row===2 || row===1 && side>0?3:0),slot-.16);
    }
  });
  [-60,-20,20,60].forEach((x,col)=>{
    for(let row=0;row<2;row++) for(const side of [-1,1]) for(let i=0;i<2;i++) {
      const dIndex=Math.max(0,Math.min(2,side<0?col-1:col))+row*3;
      addStall(x+side*(4.3+rand()*.3),-24.5+row*49+(i===0?-9:9)+rand()*.6,side<0?Math.PI/2:-Math.PI/2,dIndex,3.45);
    }
  });

  const clusters = [
    [-55.5,-38.7,Math.PI/2,3],[-25.5,-16.8,Math.PI/2,2],[14.5,-24.5,Math.PI/2,3],
    [65.8,-20.5,-Math.PI/2,1],[-54.3,11.5,-Math.PI/2,2],[-14.9,31.1,-Math.PI/2,3],
    [14.4,17.2,Math.PI/2,2],[65.9,24.5,-Math.PI/2,1],[34.6,55.5,Math.PI,3]
  ];
  for(const [x,z,angle,count] of clusters) for(let i=0;i<count;i++) {
    const m={...localAt({x,z,angle},(i-(count-1)/2)*1.02,0),angle,id:vending.length};
    vending.push(m);colliders.push(footprint(m,.91,.81));
  }
  const floors=districts.map(({x,z})=>({
    minX:x-13.75,maxX:x+13.75,minZ:z-18.23,maxZ:z+18.23,height:.046,shop:null,
  }));
  for(const b of buildings){
    floors.push({...footprint(b,b.w,b.d),height:.146,shop:b});
    if(b.id%5!==1){
      const bays=Math.max(1,Math.round(b.w/7.1)),bayWidth=b.w/bays;
      for(let i=0;i<bays;i++){
        const offset=localAt(b,(i+.5-bays/2)*bayWidth,b.d/2+.295);
        floors.push({...footprint({...offset,angle:b.angle},bayWidth-.07,.67),height:.162,shop:b});
      }
    }
  }
  function supportAt(x,z){
    for(let i=floors.length-1;i>=0;i--){
      const f=floors[i];
      if(x>=f.minX && x<=f.maxX && z>=f.minZ && z<=f.maxZ)return f;
    }
    return null;
  }
  // Employees at the shop thresholds, separated from the counter workers.
  for(let i=0;i<38;i++){
    const b=buildings[(i*11)%58];
    let p=localAt(b,(-.19+(i%3)*.18)*b.w,b.d/2+.38);
    if(colliders.some(c=>p.x>c.minX-.24&&p.x<c.maxX+.24&&p.z>c.minZ-.24&&p.z<c.maxZ+.24)) p=localAt(b,0,b.d/2+.7);
    const y=supportAt(p.x,p.z)?.height ?? 0;
    workerSites.push({...p,y,angle:b.angle,district:b.district});
  }
  return {districts,bounds,spawn,roads,colliders,buildings,stalls,vending,walkerRoutes,workerSites,supportAt};
}
