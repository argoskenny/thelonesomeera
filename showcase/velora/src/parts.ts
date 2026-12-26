import type { Mechanism } from './sections'
import type { Pair } from './copy'

type Part = { name: Pair; body: Pair }
type System = { title: Pair; parts: Part[] }
function part(en: string, zh: string, text: string, description: string): Part {
  return { name: [en, zh], body: [text, description] }
}

// Each entry follows the corresponding assembly's targets, from one end of the
// exploded view to the other. Dimensions and counts refer to the AERA model.
export const parts: Record<Mechanism, System> = {
  brakes: {
    title: ['Brakes', '輪組煞車'],
    parts: [
      part(
        'Tyre tread',
        '輪胎胎面',
        'Look along the four grooves. They give water a way out of the contact patch. The broad outer shoulder resists distortion when the car turns.',
        '沿胎面看，四道縱向溝槽為接地面的積水留出排出路徑。轉彎時，外側胎肩承受較大的側向力，寬大的胎塊有助於維持接地形狀。',
      ),
      part(
        'Forged wheel',
        '鍛造鋁圈',
        'The spokes take loads from the rim to the hub. Their open spaces let hot air escape from the disc behind them. Try the second spoke pattern in Configure.',
        '輪輻把輪圈外緣承受的力傳到中央輪轂，輻條之間的開口則讓煞車碟周圍的熱空氣散出。到專屬選配切換輪圈，這裡也會跟著改變。',
      ),
      part(
        'Ceramic disc',
        '碳陶瓷煞車碟',
        'The dark ring spins with the hub. When the pads grip both faces, friction turns motion into heat. The vanes between the faces draw cooling air through the disc.',
        '深色環形碟盤跟著輪轂轉動。兩側來令片夾住碟面，摩擦將動能轉成熱。兩片碟面之間的通風葉片隨碟盤旋轉，把熱空氣往外帶。',
      ),
      part(
        'Fixed caliper',
        '對向煞車卡鉗',
        'The caliper stays on the upright while the disc spins. Hydraulic pressure drives pistons on both sides, pressing the two pads evenly against the disc.',
        '碟盤轉動時，卡鉗仍固定在轉向節上。踩下煞車，液壓推動兩側活塞，讓兩片來令片從相反方向夾緊碟盤。拆開時可看見卡鉗如何跨過碟緣。',
      ),
      part(
        'Hub bearing',
        '輪轂軸承',
        'Behind the disc, a sealed bearing lets the hub rotate inside the upright. It supports the weight of the car and takes a sideways load every time the car corners.',
        '碟盤後方是輪轂與轉向節的交界。密封軸承讓輪轂在固定的轉向節中旋轉，既要支撐車重，也要承受轉彎時從側面傳來的力。',
      ),
    ],
  },
  suspension: {
    title: ['Suspension', '前懸吊'],
    parts: [
      part(
        'Damper body',
        '避震筒身',
        'The eye at the lower end follows the suspension arm. As the wheel rises, the cylinder moves over the piston. Oil forced through small passages slows that motion.',
        '筒身底端的圓孔連接懸吊臂。前輪壓過凸起，筒身便沿活塞移動，迫使內部油液經過狹窄通道。油液的流動阻力讓車身不會反覆彈跳。',
      ),
      part(
        'Spring seat',
        '可調彈簧座',
        'Two notched collars sit on the threaded body. The seat sets the initial compression of the spring. The second collar locks that setting in place.',
        '金色環座沿筒身外側的螺紋移動，改變彈簧裝入後的初始壓縮量。下方的鎖環頂住彈簧座，避免它因路面震動而鬆動。',
      ),
      part(
        'Coil spring',
        '螺旋彈簧',
        'As the wheel climbs a bump, the steel coil twists and stores energy. It pushes the wheel back down as the road falls away. The damper controls how fast it returns.',
        '輪胎壓過凸起時，螺旋鋼線受扭、彈簧縮短，把能量暫時儲存起來。路面回落後，彈簧把車輪往下推，避震器則控制它回彈的速度。',
      ),
      part(
        'Valve stack',
        '活塞與閥片',
        'Thin discs sit at the end of the polished rod. Oil pressure flexes these shims to open a larger passage. The flow area changes with the speed of the piston.',
        '拋光桿末端有一疊薄金屬閥片。活塞越快推動油液，壓差越大，閥片便彎開更大的流道。遇到緩坡和短促顛簸時，阻尼反應因此不同。',
      ),
      part(
        'Upper mount',
        '避震器上座',
        'The wide plate spreads spring load into the chassis. A rubber insert around the rod filters small vibrations before they reach the cabin.',
        '上座把彈簧和避震桿傳來的力量分散到車體固定點。中央的橡膠襯套包住桿端，隔開細碎震動，減少傳進座艙的路面噪音。',
      ),
    ],
  },
  battery: {
    title: ['Battery', '高壓電池'],
    parts: [
      part(
        'Pack cover',
        '電池密封上蓋',
        'The raised ribs stiffen the thin lid. Fasteners around its edge compress a continuous gasket, keeping spray and dust away from the electrical connections below.',
        '上蓋表面的凸肋讓薄板較不容易彎曲。沿外緣排列的螺栓把密封墊均勻壓緊，隔開路面水霧和灰塵，保護下方的電氣接點。',
      ),
      part(
        'Busbars',
        '銅排與高壓線束',
        'The short copper bridges join adjacent cell terminals. The longer orange cables carry direct current to the inverter, which supplies the motor with three-phase current.',
        '短銅排在相鄰電芯的端子間搭橋。電流匯集後，沿橘色高壓線束送往逆變器，再由逆變器把直流電轉為驅動馬達的三相交流電。',
      ),
      part(
        'Cell modules',
        '方形電芯模組',
        'Twelve modules sit low between the axles. Each holds eight prismatic cells between end plates. Keeping this mass close to the floor lowers the centre of gravity.',
        '前後軸之間排著十二組電池模組，每組有八顆方形電芯，由兩端的壓板固定。把這些重量集中在底板附近，有助於降低整車重心。',
      ),
      part(
        'Cold plate',
        '液冷板',
        'Heat travels from the cell bases into the metal plate. Coolant flows along the blue U-shaped paths and carries heat away from the densely packed cells.',
        '熱量從電芯底部傳到金屬冷卻板。藍色迴路呈現板內流道的走向，冷卻液沿著一排排電芯折返，把加速和充電時產生的熱帶走。',
      ),
      part(
        'Lower tray',
        '底部防護托盤',
        'The ribs underneath the cooling plate distribute load across the floor. Raised perimeter rails protect the module edges and provide a continuous seat for the lid.',
        '最下方的縱肋把底板受力分散到整個托盤，四周加高的邊梁則圍住電池模組。從側面看，可以看見托盤如何把冷卻板和路面隔開。',
      ),
    ],
  },
  motor: {
    title: ['E-drive', '電動核心'],
    parts: [
      part(
        'Motor housing',
        '馬達散熱外殼',
        'Silver fins wrap around the stationary housing. They add surface area for heat to escape. The three orange leads beside the fins feed the stator windings.',
        '定子固定在外殼內側，運轉產生的熱會向外傳導。外圈銀色鰭片增加散熱表面積，旁邊的三條橘色電纜則把三相電流送進定子。',
      ),
      part(
        'Copper windings',
        '定子銅繞組',
        'The copper loops stay still. Current in three sets of windings peaks at different times, creating a magnetic field that sweeps around the bore and pulls the rotor along.',
        '這些髮夾形銅線固定在定子槽內。三組繞組的電流依序達到峰值，在中央孔內形成旋轉磁場。銅線保持不動，磁場卻能帶著轉子旋轉。',
      ),
      part(
        'Rotor',
        '轉子與主軸',
        'A narrow air gap separates the rotating core from the stator. Magnetic forces turn the rotor across this gap, transmitting torque to the shaft without rubbing the windings.',
        '轉子和定子之間留著一道狹窄氣隙。磁力跨過這道間隙產生扭矩，帶動轉子和中央主軸。把零件合起來，就能看見轉子如何套進定子。',
      ),
      part(
        'Impeller',
        '軸端葉輪',
        'Curved blades at the end of the rotor turn with the shaft. They move air outwards across the winding ends, helping heat travel from the copper to the housing.',
        '轉子末端的弧形葉片跟著主軸一起旋轉，把空氣從軸心附近往外送。氣流經過銅繞組的端部，幫助熱量傳向外殼。',
      ),
      part(
        'End shield',
        '軸承端蓋',
        'Radial ribs tie the central bearing seat to the outer bolt circle. The end shield keeps the spinning shaft aligned with the stator so the air gap stays even.',
        '放射狀肋條把中央的軸承座連到外圈螺栓。端蓋支撐高速旋轉的主軸，讓它和定子保持同心，維持轉子四周均勻的氣隙。',
      ),
    ],
  },
  reduction: {
    title: ['Reduction', '行星減速'],
    parts: [
      part(
        'Ring gear',
        '固定內齒圈',
        'Sixty teeth face inwards. The ring is held still by the housing, giving the three planet gears a fixed track to roll along. Assemble the set to see it work.',
        '最外圈的六十個齒朝向圓心。齒圈固定在殼體上，讓三顆行星齒輪沿內側滾動。按下「組合」，留意外圈保持靜止，內側齒輪卻在轉動。',
      ),
      part(
        'Sun gear',
        '太陽齒輪',
        'The motor drives this 24-tooth gear at the centre. Its teeth push against all three planets at once, sharing the load across three contact points.',
        '中央金色齒輪有二十四個齒，直接接收馬達主軸的旋轉。它同時推動周圍三顆行星齒輪，讓扭矩經過三個嚙合點傳出去。',
      ),
      part(
        'Planet gears',
        '行星齒輪',
        'Each 18-tooth planet meshes with both the sun and the ring. Follow one bearing as it travels around the centre while its gear spins in the opposite direction.',
        '每顆行星齒輪有十八個齒，同時咬合中央太陽齒輪與外側內齒圈。追著其中一顆的軸心看，可以看見它繞中心公轉，齒輪本身則反向自轉。',
      ),
      part(
        'Carrier',
        '行星架',
        'Three pins carry the planets. With the ring fixed, 3½ turns of the sun produce one turn of the carrier. The slower output gives the wheels more torque.',
        '三支軸銷跟著行星齒輪的軸心公轉。外圈固定時，這組齒輪的太陽齒輪每轉三圈半，行星架才轉一圈。輸出轉速降低，扭矩隨之放大。',
      ),
      part(
        'Output flange',
        '輸出法蘭',
        'The flange bolts to the carrier and turns at the same speed. Longitudinal splines at its tip transmit the reduced-speed output to the next shaft in the driveline.',
        '法蘭用螺栓固定在行星架上，兩者以相同速度旋轉。末端一圈縱向花鍵嵌入下一段傳動軸，把減速後的扭矩分散到多個齒面。',
      ),
    ],
  },
  wing: {
    title: ['Active wing', '主動尾翼'],
    parts: [
      part(
        'Lift motor',
        '尾翼升降馬達',
        'A small electric motor sits beneath the rear deck. Turning it one way raises the blade. Reversing the motor draws the blade back towards the body.',
        '後艙蓋下的小型電動馬達提供尾翼升降的動力。馬達正轉時帶動兩側支柱升起，反轉時把翼面收回車身，讓尾翼在兩種位置間切換。',
      ),
      part(
        'Cross-shaft',
        '左右同步軸',
        'A single shaft links both sides of the car. Each end drives a right-angle gear so that the left and right supports climb together.',
        '橫跨車尾的同步軸把馬達的旋轉傳到左右兩端，再經轉向齒輪改變傳動方向。兩側共用一根軸，讓翼面升降時保持水平。',
      ),
      part(
        'Lead screw',
        '升降螺桿',
        'The helical thread turns rotary motion into lift. A guided nut follows the thread along the shaft, taking the upper sleeve with it.',
        '仔細看銀色軸上的螺旋紋路。螺桿旋轉時，受到導引、無法跟著轉動的螺帽便沿著紋路上下移動，推動上方的伸縮套筒。',
      ),
      part(
        'Clevis joint',
        '叉形支座',
        'A transverse pin passes through the fork and the foot of the wing support. This joint carries the load back into the lift mechanism while allowing a small change of angle.',
        '橫向銷釘穿過叉形支座和尾翼支柱底端。接點可以容許小幅角度變化，同時把翼面承受的空氣作用力，經支柱傳回升降機構。',
      ),
      part(
        'Wing profile',
        '碳纖維翼面',
        'Above the rear deck, the curved blade deflects air upwards. The reaction pushes the rear axle down, trading additional drag for more grip at speed.',
        '尾翼升到後艙蓋上方，弧形翼面讓氣流向上偏轉，反作用力則向下壓住車尾。高速過彎時，後輪因此能獲得更多抓地力，代價是風阻增加。',
      ),
    ],
  },
}
