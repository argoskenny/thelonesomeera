// Short observations for the 46 stall types, in the order of the market's stall catalog.
const captions = [
  ['蛋液沿著蚵仔和青菜攤開，起鍋前再淋上甜辣醬。','Egg sets around oysters and greens on the griddle, ready for a spoonful of sweet chilli sauce.'],
  ['刷上醬汁的雞排在炭網上翻面，邊緣先烤出焦色。','A glazed chicken cutlet turns on the charcoal grate, its edges just beginning to char.'],
  ['餅皮撒上芝麻、貼進熱爐，厚厚的蔥肉餡藏在鼓起的外皮裡。','Sesame rounds cling to the oven wall. Inside their puffed crust is a peppery pork and scallion filling.'],
  ['封膜機旁排著大吸管。黑糖色的粉圓先落杯，再倒滿奶茶。','Wide straws line the sealing machine. Dark tapioca pearls go into the cup before the milk tea.'],
  ['藥材和排骨在深鍋裡慢慢煨，深色湯汁盛進小碗。','Pork ribs simmer with herbs in a deep pot of dark broth.'],
  ['玉米一邊轉動一邊刷醬，每排玉米粒都沾上一層炭香。','The vendor turns corn over the coals and brushes sauce between its rows.'],
  ['金黃地瓜球浮上油面，撈起時在鐵網上輕輕彈了幾下。','Golden sweet potato puffs bob up to the surface and bounce on the wire rack.'],
  ['平匙片下薄薄一層豆花，和糖水、花生一起盛進碗裡。','A flat spoon lifts sheets of silken tofu into a bowl of syrup and peanuts.'],
  ['麵線和滷大腸藏在稠湯裡，碗面撒著香菜和一點蒜泥。','Thin noodles and braised pork intestine sit in a thick broth finished with coriander and garlic.'],
  ['淡青色的甘蔗一根根送入滾輪，鮮榨的汁沿著鐵槽流下。','Pale sugarcane stalks pass through the rollers and fresh juice runs down a steel chute.'],
  ['剪成小塊的鹽酥雞和九層塔一起起鍋，熱騰騰地裝進紙袋。','Bite-sized pieces of crispy chicken and basil tumble into a paper bag.'],
  ['整尾魷魚在烤架上捲起邊緣，攤主補上一層薄薄的醬。','A whole squid curls at the edges as the vendor brushes it with glaze.'],
  ['花生糖磚刨成碎屑，和冰淇淋一起捲進薄餅皮。','Shavings from a block of peanut brittle and scoops of ice cream disappear into a thin wrapper.'],
  ['蒸好的糯米倒扣在盤上，頂著香菇和一小匙肉燥。','Steamed sticky rice tips out of its tin, topped with mushroom and braised pork.'],
  ['一鍋包子擠得剛剛好。掀蓋後，鐵鍋慢慢把底部煎脆。','Buns nestle together in a shallow pan. Their bases crisp up after the lid comes off.'],
  ['深琥珀色茶湯從大桶流進冰杯，杯壁很快凝上一圈水珠。','Dark amber winter melon tea runs into a cup of ice. Beads of water form on the sides.'],
  ['豆干、米血和海帶在滷鍋旁排開，客人用夾子挑進小籃。','Tofu, rice cakes and kelp line the braising pot. Customers choose pieces with a pair of tongs.'],
  ['竹籤在窄長的烤網上排成一列，肉汁滴進炭火。','Bamboo skewers line a narrow grill as juices drip onto the charcoal.'],
  ['刨絲的青木瓜拌著蒜、辣椒和酸汁，最後撒上花生。','Shredded green papaya is tossed with garlic, chilli and a tart dressing, then topped with peanuts.'],
  ['圓模裡的麵糊慢慢定形，舀上紅豆餡，再把兩半合起來。','Batter sets in round irons. A spoonful of red bean paste is tucked between the two halves.'],
  ['茶桶裡是濃色紅茶。冰塊一落下，杯邊就冒出細泡。','Strong black tea pours from a metal urn, foaming around the ice.'],
  ['串起的香腸在烤網上慢慢轉，旁邊擱著一盒剝好的蒜頭。','Sausages turn slowly on the grate beside a tray of peeled garlic cloves.'],
  ['小方塊裹粉入鍋，炸出薄脆外殼，裡面的奶餡仍然柔軟。','Little cubes of milk custard develop a crisp shell in the fryer.'],
  ['水餃浮上湯面，漏勺撈起一盤，旁邊備著醬油和醋。','Dumplings rise to the surface and a wire skimmer lifts them out beside soy sauce and vinegar.'],
  ['乳白色湯底裡有薏仁和豬腸，湯杓一舀，熱氣就散開來。','Pearl barley and pork intestine simmer in a pale broth that steams with every ladle.'],
  ['熟木瓜切塊，和牛奶、冰塊一起打成濃濃的橙色。','Ripe papaya, milk and ice blend into a thick, pale-orange drink.'],
  ['鐵板上的餅皮煎出金色斑點，切開來是一層層的蔥花。','Golden spots form on the griddle bread. Each cut reveals layers of scallion.'],
  ['掀開鑄鐵模，兩排金黃小蛋糕剛好出爐。','The cast-iron mould opens on two rows of small golden cakes.'],
  ['烤爐裡的番薯皺起外皮，剝開就露出冒著熱氣的橘色果肉。','A roasted sweet potato splits at its wrinkled skin to reveal steaming orange flesh.'],
  ['透明愛玉凍在糖水裡輕輕晃動，檸檬和碎冰把碗填滿。','Clear aiyu jelly wobbles in syrup beside lemon and crushed ice.'],
  ['紅色果實串在長竹籤上，薄糖衣映著攤頂的燈。','Red fruit sits on long skewers, its clear sugar shell catching the stall lights.'],
  ['酥炸豆腐切開一個小口，配上酸甜台式泡菜。','Crisp fermented tofu is split open and served beside sweet pickled cabbage.'],
  ['羊肉片和青菜在大火裡翻過幾回，再把麵條一起拌進去。','Sliced lamb and greens flash across the hot wok before the noodles go in.'],
  ['魚漿製品、蘿蔔和米血在分格湯鍋裡慢慢煮。','Fish cakes, daikon and rice cakes simmer in the compartments of a broth pot.'],
  ['竹蒸籠一層層疊起，白胖的小籠包在布墊上冒著熱氣。','Bamboo baskets stack above the steam, each lined with cloth and filled with small soup dumplings.'],
  ['深褐色的仙草茶帶著草香，茶杓靠在冰涼的大桶邊。','A ladle rests against the chilled urn of dark, herbal grass jelly tea.'],
  ['白飯上淋了一勺帶油光的滷肉，旁邊擺著滷蛋。','A ladle of glossy braised pork blankets white rice beside a soy-braised egg.'],
  ['圓滾滾的花枝丸在油鍋裡轉動，撈起後插上短竹籤。','Round cuttlefish balls turn in the oil and are lifted onto short bamboo skewers.'],
  ['雞肉和蔬菜排滿檯面，點好後加入蔥、蒜和胡椒拌勻。','Chicken and vegetables cover the counter, ready to be tossed with scallions, garlic and pepper.'],
  ['細麵在湯裡燙過，撒上豆芽和油蔥，盛在小瓷碗裡。','Thin noodles are blanched, then finished in a small bowl with bean sprouts and fried shallots.'],
  ['玻璃彈珠沿著木檯滑下去，在一排排鐵釘間改變方向。','Glass marbles roll down the timber board, changing direction between rows of pins.'],
  ['小金魚在淺池裡轉圈；紙網碰水後，每一次挪動都要更輕。','Small goldfish circle the shallow pool. Once the paper scoop is wet, every movement takes care.'],
  ['打孔器、蠟線和裁好的皮革排在桌上，成品還留著手縫的針腳。','Punches, waxed thread and leather share a table with the finished hand-stitched pieces.'],
  ['攤邊掛滿刺繡小包，燈下能看到一針一線的花紋。','Embroidered bags hang beside the stall. The light picks out individual stitches.'],
  ['細棉線繞在手指間。師傅把線扭緊、推開，用來修整臉上的細毛。','The practitioner twists fine cotton thread between their fingers to lift facial hair.'],
  ['刮刀把油墨推過網版，每張小卡上都留下一點不同的墨痕。','A squeegee draws ink across the screen, leaving each postcard with a slightly different impression.'],
];

export function describeStall(type,lang) {
  return captions[type][lang==='zh'?0:1];
}
export function menuPhoto(type) {
  const sheet=['a','b','c'][Math.floor(type/16)],cell=type%16;
  return {
    url:import.meta.env.BASE_URL+'materials/menu-'+sheet+'.webp',
    x:(cell%4)*100/3,
    y:Math.floor(cell/4)*100/3,
  };
}
