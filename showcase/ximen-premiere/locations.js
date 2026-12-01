const district = 'https://media.taiwan.net.tw/en-us/portal/travel/details/attraction_379000000a_001572';
export const locations = [
  {
    id: 'exit',
    name: '六號出口',
    full: '西門站六號出口',
    en: 'EXIT NO. 6',
    job: '領票試鏡',
    action: '找放映員領票',
    task: '找放映員領一張空白電影票，把六號出口和彩虹拍進第一格底片。',
    detail: '漢中街的六號彩虹，是西門町歡迎多元性別的街區地景。',
    address: '捷運西門站六號出口・漢中街',
    url: 'https://www.gov.taipei/News_Content.aspx?n=F0DDAF49B89E9413&s=932AE39A170A21A3',
  },
  {
    id: 'red',
    name: '西門紅樓',
    full: '西門紅樓',
    en: 'THE RED HOUSE',
    job: '紅樓取景',
    action: '拍攝紅樓開場',
    task: '在廣場找到八角立面，拍下開場鏡頭，再拼合八角樓和十字樓的輪廓。',
    detail: '紅樓在 1908 年落成。八角樓接著後方的十字樓，留下早年市場的格局。',
    address: '臺北市萬華區成都路 10 號',
    url: 'https://culture.gov.taipei/cp.aspx?n=EAA3D79E3A42931C',
  },
  {
    id: 'cinema',
    name: '武昌電影街',
    full: '武昌街電影街',
    en: 'CINEMA STREET',
    job: '手繪看板',
    action: '製作電影看板',
    task: '把小稿放成一幅戲院看板。對齊畫板後，為今晚的電影選一個片名。',
    detail: '手繪電影看板師傅會在小稿上打格，再依比例把人物和輪廓放大到看板上。',
    address: '武昌街二段',
    url: 'https://archive.ncafroc.org.tw/result?id=4412e36d0779454f91a39d2e968b821b',
  },
  {
    id: 'ink',
    name: '美國街',
    full: '美國街',
    en: 'AMERICAN STREET',
    job: '油墨套印',
    action: '套印電影片頭',
    task: '走進巷內的印刷工作室，選兩色油墨，套出只屬於這場放映的片頭。',
    detail: '美國街的服飾店和街頭創作，成了這間虛構印刷工作室的取景靈感。',
    address: '昆明街一帶',
    url: district,
  },
  {
    id: 'sound',
    name: '街角收聲',
    full: '漢中／峨眉街徒步區',
    en: 'STREET SOUNDS',
    job: '街聲採樣',
    action: '錄製街角聲軌',
    task: '聽鞋底落地和鐵門捲動，從兩種街聲裡挑一段節拍，替電影配樂。',
    detail: '在這段原創聲景裡，行人的腳步和鐵門捲動的節奏都可以變成配樂。',
    address: '漢中街與峨眉街一帶',
    url: district,
  },
  {
    id: 'park',
    name: '電影公園',
    full: '臺北市電影主題公園',
    en: 'CINEMA PARK',
    job: '公園首映',
    action: '啟動公園放映機',
    task: '帶著看板、片頭與配樂來找放映員。轉動放映機，讓自己的短片第一次亮起來。',
    detail: '公園保留了昔日煤氣廠的遺構，現在是西門町與電影、街頭文化相遇的地方。',
    address: '臺北市萬華區康定路 19 號',
    url: 'https://culture.gov.taipei/cp.aspx?n=DE05CEA315BD8D29',
  },
];
export const byId = Object.fromEntries(locations.map((location) => [location.id, location]));
export const numberOf = (id) =>
  String(locations.findIndex((location) => location.id === id) + 1).padStart(2, '0');
export const completed = (p, id) =>
  Boolean(
    {
      exit: p.ticket,
      red: p.photo,
      cinema: p.title,
      ink: p.colors.length === 2,
      sound: p.track,
      park: p.finished,
    }[id]
  );
export const available = (p, id) =>
  id === 'exit' ||
  (id === 'red'
    ? p.ticket
    : id === 'park'
      ? Boolean(p.photo && p.title && p.track && p.colors.length === 2)
      : Boolean(p.photo));
export const nextStation = (p) =>
  locations.find(({ id }) => available(p, id) && !completed(p, id))?.id || 'park';
