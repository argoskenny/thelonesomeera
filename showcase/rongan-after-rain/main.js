import './ui.css';
import {notes,bindNotes,paintMap,mapHit} from './journal.js';
import {createSound} from './sound.js';
import {describeStall,menuPhoto} from './menu.js';

const $=selector=>document.querySelector(selector);
const base=import.meta.env.BASE_URL;
const glyphs={
  arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',back:'<path d="M21 12H4m7-7-7 7 7 7"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  sound:'<path d="M3 10h4l5-4v12l-5-4H3zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  mute:'<path d="M3 10h4l5-4v12l-5-4H3zm13-1 5 6m0-6-5 6"/>',
  map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16"/>',
  settings:'<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  panorama:'<ellipse cx="12" cy="12" rx="10" ry="5"/><path d="M5 8V5m14 3V5m-9 9 2 3 3-3"/>',
  book:'<path d="M3 4h5q3 0 4 2 1-2 4-2h5v15h-5q-3 0-4 2-1-2-4-2H3zm9 2v15"/>',
};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24">'+glyphs[name]+'</svg>';}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
function getSaved(key,fallback){
  try{return JSON.parse(localStorage.getItem('rongan-v1-'+key))??fallback;}catch{return fallback;}
}
function store(key,value){try{localStorage.setItem('rongan-v1-'+key,JSON.stringify(value));}catch{/* Private browsing can be read-only. */}}
let lang=window.tleLanguage?.current ?? getSaved('language',navigator.language.startsWith('zh')?'zh':'en');
let quality=getSaved('quality','auto');if(!['auto','low','high'].includes(quality))quality='auto';
let volume=Number(getSaved('volume',.55));if(!Number.isFinite(volume)||volume<0||volume>1)volume=.55;
let muted=getSaved('muted',false)===true;
const saved=getSaved('seen',[]),seen=new Set(Array.isArray(saved)?saved.filter(id=>notes.some(n=>n.id===id)):[]);
const tr=(zh,en)=>lang==='zh'?zh:en;
const sound=createSound();sound.setVolume(volume);
let mode='title',panel='',walk,loadPromise,progress=0,failure=false,recover=false,soundPreview=false;
let stops=notes,nearest=-1,selected=0,waypoint=-1,tourIndex=0,tourReturn='title',tourView,tourReady=0;
let closestStall=null,viewedStall=null;
let noteIndex=0,wasNew=false,lastToast=0,tourSerial=0,hintTimer,returnPanel='';
const dialog=$('#panel'),body=$('#panel-body'),panelTitle=text=>'<h2 id="panel-title">'+text+'</h2>';
const button=(id,text,primary=false)=>'<button class="paper-btn'+(primary?' dark':'')+'" id="'+id+'">'+text+'</button>';
const countText=()=>tr('已收藏 '+seen.size+' / 6 張手記',seen.size+' / 6 field notes collected');
function hint(text,ms=4500){
  clearTimeout(hintTimer);$('#hint').textContent=text;lastToast=Date.now();
  if(ms)hintTimer=setTimeout(()=>{if(Date.now()-lastToast>=ms-100)$('#hint').textContent='';},ms);
}
function updateSound(){
  const audible=!muted&&(mode!=='title'||soundPreview);
  $('#sound').innerHTML='<span class="icon">'+icon(audible?'sound':'mute')+'</span>';
  $('#sound').setAttribute('aria-label',audible?tr('關閉環境音','Mute ambience'):tr('開啟環境音','Enable ambience'));
  $('#sound').setAttribute('aria-pressed',String(audible));
  sound.setPlaying(!muted&&!document.hidden&&!panel&&(mode!=='title'||soundPreview));
}
function translate(){
  document.documentElement.lang=lang==='zh'?'zh-Hant':'en';
  document.querySelectorAll('[data-zh]').forEach(el=>el.textContent=el.dataset[lang]);
  $('#lang').textContent=lang==='zh'?'EN':'繁中';$('#lang').setAttribute('aria-label',tr('Switch to English','切換至繁體中文'));
  for(const [id,zh,en] of [['#menu','漫遊選單','Walk menu'],['#mini','街區地圖','Street map'],['#close','關閉','Close'],['#tour-prev','上一站','Previous stop'],['#tour-next','下一站','Next stop']])$(id).setAttribute('aria-label',tr(zh,en));
  updateSound();showProgress();
  if(mode==='walk'&&walk)position(walk.player);
  if(mode==='tour')tourLabel();
}
function setMode(next){
  mode=next;document.body.dataset.mode=mode;
  $('#cover').hidden=mode!=='title';$('#walk-hud').hidden=mode!=='walk';$('#tour-hud').hidden=mode!=='tour';
  $('#panorama').hidden=mode!=='tour';$('#world').style.visibility=mode==='walk'?'visible':'hidden';
  updateSound();
}
function showProgress(){
  $('#load').textContent=failure?tr('此裝置無法載入 3D 街景，仍可開啟環景導覽。','3D streets could not load. The panorama tour is available.'):
    loadPromise&&progress<1?tr('正在準備街區 ','Preparing the streets ')+Math.round(progress*100)+'%':'';
}
function loadWorld(){
  if(loadPromise)return loadPromise;
  failure=false;
  loadPromise=import('./walk.js').then(({createWalk})=>createWalk($('#world'),{
    progress(n){progress=n;showProgress();},position,pause:()=>{if(mode==='walk'&&!panel)openPanel('pause');},
    lost:()=>{ recover=true;walk?.stop();openPanel('lost'); },
  })).then(result=>{walk=result;stops=bindNotes(walk.city);walk.setQuality(quality);progress=1;showProgress();return true;})
    .catch(error=>{console.error('Rongan streets:',error);failure=true;showProgress();return false;});
  showProgress();return loadPromise;
}
async function enter(){
  if(recover){openPanel('lost');return;}
  const enterButton=$('#enter');enterButton.disabled=true;
  if(!muted)sound.activate();
  try{
    if(await loadWorld()&&mode==='title'&&!panel){
      setMode('walk');walk.run(true);position(walk.player);
      hint(matchMedia('(pointer:coarse)').matches?tr('左側搖桿移動，右側拖曳環顧。','Use the left stick to move. Drag on the right to look.'):tr('WASD 或方向鍵移動，滑鼠環顧。M 開地圖，Esc 暫停。','WASD or arrows to walk. Mouse to look. M for map, Esc to pause.'),7500);
    }else if(failure&&!panel&&mode==='title'){openPanel('lost');}
  }finally{enterButton.disabled=false;}
}
function position(player){
  if(!walk)return;
  const {city}=walk;
  const district=city.districts.reduce((best,d)=>Math.hypot(d.x-player.x,d.z-player.z)<Math.hypot(best.x-player.x,best.z-player.z)?d:best);
  const distance=(x,z)=>Math.hypot(x-player.x,z-player.z);
  const stall=city.stalls.reduce((best,s)=>distance(s.frontage.x,s.frontage.z)<distance(best.frontage.x,best.frontage.z)?s:best);
  const stallDistance=distance(stall.frontage.x,stall.frontage.z);
  const facing=-(stall.frontage.x-player.x)*Math.sin(player.yaw)-(stall.frontage.z-player.z)*Math.cos(player.yaw);
  closestStall=stallDistance<2.3||stallDistance<4.2&&facing>stallDistance*.55?stall:null;
  $('#stall-card').hidden=!closestStall;
  if(closestStall)$('#stall-card span').textContent=tr('看攤位 · ','At the stall · ')+tr(stall.name,stall.en);
  const local=player.shop ?? (stallDistance<2.85?stall:district);
  $('#location').textContent=lang==='zh'?local.name:local.en;
  nearest=stops.findIndex(s=>distance(s.x,s.z)<4.2||distance(s.site.frontage.x,s.site.frontage.z)<3);
  const inspect=$('#inspect');inspect.hidden=nearest<0;
  if(nearest>=0)inspect.querySelector('span').textContent=tr('街景手記 · ','Field note · ')+stops[nearest][lang];
  paintMap($('#mini canvas'),city,player,stops,seen,waypoint,true);
  if(waypoint>=0&&Date.now()-lastToast>5000){
    const s=stops[waypoint];$('#hint').textContent=tr('目的地　','Destination　')+s[lang]+'　'+Math.round(distance(s.x,s.z))+' m';
  }
  sound.place(player.x,player.z);
}
function openPanel(which){
  const already=dialog.open;
  if(mode==='walk')walk?.stop();
  panel=which;updateSound();renderPanel();
  if(!already)dialog.showModal();
  dialog.scrollTop=0;
}
function dismiss(resume=true){
  panel='';if(dialog.open)dialog.close();
  updateSound();if(resume&&mode==='walk'&&!recover)walk?.run();
}
function returnHome(){
  walk?.stop();tourView?.hide();++tourSerial;
  dismiss(false);soundPreview=false;setMode('title');$('#enter').focus();
}
function showNote(i,collect=false){
  noteIndex=i;wasNew=collect&&!seen.has(stops[i].id);returnPanel=panel==='map'?'map':'';
  if(collect){seen.add(stops[i].id);store('seen',[...seen]);if(waypoint===i)waypoint=-1;}
  openPanel('note');
}
function renderPanel(){
  if(panel==='pause'){
    body.innerHTML=panelTitle(tr('夜市漫遊','Market walk'))+'<p>'+countText()+'</p><div class="panel-actions">'+button('resume',tr('繼續漫遊','Resume walk'),true)+button('map',tr('街區地圖與手記','Street map & notes'))+button('settings',tr('聲音與操作','Sound & controls'))+button('reset',tr('回到夜市入口','Return to entrance'))+button('home',tr('回到封面','Title screen'))+'</div>';
    $('#resume').onclick=()=>dismiss();$('#map').onclick=()=>openPanel('map');$('#settings').onclick=()=>openPanel('settings');
    $('#reset').onclick=()=>{waypoint=-1;walk.travel(walk.city.spawn);hint(tr('已回到北街入口','Back at the north entrance'));dismiss();};
    $('#home').onclick=returnHome;
  }else if(panel==='settings'){
    const options=[['auto',tr('自動','Automatic')],['high',tr('精細','High')],['low',tr('省電','Low')]];
    body.innerHTML=panelTitle(tr('聲音與操作','Sound & controls'))+'<div class="settings"><label>'+tr('環境音量','Ambience volume')+' <input id="volume" type="range" min="0" max="100" value="'+Math.round(volume*100)+'"></label><label>'+tr('畫面品質','Graphics quality')+'<select id="quality">'+options.map(([v,s])=>'<option value="'+v+'">'+s+'</option>').join('')+'</select></label><label>'+tr('顯示語言','Language')+'<select id="language"><option value="zh">繁體中文</option><option value="en">English</option></select></label></div><h3>'+tr('在街上移動','Getting around')+'</h3><p>'+tr('電腦用 WASD 或方向鍵移動，按住 Shift 加快腳步。點街景後用滑鼠環顧，也可以直接拖曳。M 開地圖，E 看攤位，F 收下附近的手記，Esc 暫停。手機用左搖桿移動、拖曳畫面環顧。','Walk with WASD or arrows and hold Shift to walk faster. Click the street to look with the mouse, or drag to look. M opens the map, E inspects a stall, F collects a nearby note, and Esc pauses. On touchscreens, move with the left stick and drag to look.')+'</p><div class="credits"><p>'+tr('GPT 6.2 Astra Ultra 製作。環境音採自 GaryBard 在台北錄製的','Created by GPT 6.2 Astra Ultra. Taipei field recordings by GaryBard at ')+' <a href="https://freesound.org/people/GaryBard/sounds/65763/" target="_blank" rel="noopener">'+tr('虎林街市場','Hulin Street Market')+'</a> '+tr('與','and')+' <a href="https://freesound.org/people/GaryBard/sounds/66598/" target="_blank" rel="noopener">'+tr('廣州街夜市','Guangzhou Night Market')+'</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p></div>';
    $('#volume').oninput=e=>{volume=Number(e.target.value)/100;store('volume',volume);sound.setVolume(volume);};
    $('#quality').value=quality;$('#quality').onchange=e=>{quality=e.target.value;store('quality',quality);walk?.setQuality(quality);};
    $('#language').value=lang;$('#language').onchange=e=>switchLanguage(e.target.value);
  }else if(panel==='map'){
    const stop=stops[selected];
    body.innerHTML=panelTitle(tr('街區地圖','Street map'))+'<div class="map-grid"><canvas id="chart" class="chart" width="528" height="444" aria-label="'+tr('地點分布圖','Map of stops')+'"></canvas><div><div class="stop-list">'+stops.map((s,i)=>'<button data-stop="'+i+'" aria-pressed="'+(selected===i)+'"><span class="number">0'+(i+1)+'</span>'+s[lang]+(seen.has(s.id)?'<span class="stamp">✓</span>':'')+'</button>').join('')+'</div><p class="map-summary">'+countText()+'</p></div></div><p><strong>'+tr(stop.site.name,stop.site.en)+'</strong>　'+tr(walk.city.districts[stop.site.district].name,walk.city.districts[stop.site.district].en)+'</p><div class="panel-actions">'+button('go',tr('前往這一站','Visit this stop'),true)+button('pin',tr('步行導航','Mark for walking'))+(seen.has(stop.id)?button('read',tr('翻閱手記','Read field note')):'')+'</div>';
    paintMap($('#chart'),walk.city,walk.player,stops,seen,selected);
    const selectStop=i=>{if(i<0)return;selected=i;renderPanel();};
    body.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>selectStop(Number(b.dataset.stop)));
    $('#chart').onclick=e=>selectStop(mapHit($('#chart'),e,stops));
    $('#go').onclick=()=>{walk.travel(stop);waypoint=-1;hint(tr('已抵達，可收下這裡的手記。','You have arrived. Collect the field note here.'));dismiss();};
    $('#pin').onclick=()=>{waypoint=selected;dismiss();hint(tr('已在地圖標出目的地','Destination marked on the map'),2000);};
    if($('#read'))$('#read').onclick=()=>showNote(selected);
  }else if(panel==='note'){
    const n=stops[noteIndex];
    body.innerHTML='<span class="note-mark">'+(wasNew?tr('手記已收藏','Field note collected'):tr('榕安街景手記','Rongan field notes'))+'　'+String(noteIndex+1).padStart(2,'0')+' / 06</span>'+panelTitle(n[lang])+'<img class="note-img" src="'+base+'plates/'+n.id+'.webp" alt="'+tr(n.site.name,n.site.en)+'"><p>'+tr(n.text,n.english)+'</p><small>'+countText()+(seen.size===6?tr(' · 六站夜遊完成',' · Night walk complete'):'')+'</small><div class="panel-actions">'+button('note-tour',tr('環顧這一站','Look around in 360°'),true)+button('note-back',returnPanel==='map'?tr('回到地圖','Back to map'):tr('繼續逛','Keep walking'))+'</div>';
    $('#note-tour').onclick=()=>startTour(noteIndex,'note');$('#note-back').onclick=()=>returnPanel==='map'?openPanel('map'):dismiss();
  }else if(panel==='stall'){
    const s=viewedStall,pic=menuPhoto(s.type),district=walk.city.districts[s.district];
    body.innerHTML='<small class="location-label">'+tr(district.name,district.en)+'　/　'+tr('攤位','STALL')+' '+String(s.id+1).padStart(3,'0')+'</small>'+panelTitle(tr(s.name,s.en))+'<div id="menu-photo" role="img"></div><p>'+describeStall(s.type,lang)+'</p><div class="panel-actions">'+button('stall-back',tr('繼續逛','Keep walking'),true)+'</div>';
    const photo=$('#menu-photo');photo.setAttribute('aria-label',tr(s.name,s.en));photo.style.backgroundImage='url("'+pic.url+'")';
    photo.style.backgroundPosition=pic.x+'% '+pic.y+'%';
    $('#stall-back').onclick=()=>dismiss();
  }else if(panel==='lost'){
    body.innerHTML=panelTitle(tr('3D 街景暫時無法顯示','3D streets are unavailable'))+'<p>'+tr('你仍可以在環景導覽中逛六個地點，也可以重新載入街景。','You can still explore all six panoramas, or reload the 3D streets.')+'</p><div class="panel-actions">'+button('safe-tour',tr('開啟環景','Panorama tour'),true)+button('reload',tr('重新載入','Reload'))+'</div>';
    $('#safe-tour').onclick=()=>startTour(0,'title');$('#reload').onclick=()=>location.reload();
  }
}
function switchLanguage(value){
  lang=value;store('language',lang);window.tleLanguage?.save(lang);translate();if(panel)renderPanel();
}
function tourLabel(){
  $('#tour-index').textContent='360°　/　'+String(tourIndex+1).padStart(2,'0')+' — 06';
  $('#tour-name').textContent=notes[tourIndex][lang];
  $('#tour-loading').textContent=tourReady===1?'':tourReady===-1?tr('環景載入失敗，請切換站點或重試。','Could not load this panorama. Try another stop.'):tr('正在展開環景…','Opening panorama…');
}
async function showTour(index){
  tourIndex=(index+notes.length)%notes.length;const token=++tourSerial;const stop=notes[tourIndex];tourReady=0;tourLabel();
  try{
    if(!tourView){const {createPanorama}=await import('./panorama.js');if(token!==tourSerial)return;tourView=createPanorama($('#panorama'));}
    await tourView.show(base+'plates/'+stop.id+'-360.webp');
    if(token!==tourSerial)return;tourReady=1;
    if(walk)sound.place(stops[tourIndex].x,stops[tourIndex].z);else sound.place((tourIndex%3-1)*40,tourIndex<3?-45:45);
  }catch{if(token!==tourSerial)return;tourReady=-1;}
  tourLabel();
}
function startTour(index,origin){
  tourReturn=origin;walk?.stop();dismiss(false);if(!muted)sound.activate();setMode('tour');showTour(index);
}
async function walkFromTour(){
  const button=$('#tour-walk');
  const stop=tourIndex,serial=tourSerial;
  button.disabled=true;
  $('#tour-loading').textContent=tr('正在準備街區…','Preparing the streets…');
  if(!muted)sound.activate();
  try{
    const available=!recover&&await loadWorld();
    if(mode!=='tour'||serial!==tourSerial)return;
    if(!available){
      $('#tour-loading').textContent=tr('這台裝置目前可使用環景模式。','The panorama tour is available on this device.');
      return;
    }
    ++tourSerial;tourView.hide();setMode('walk');walk.travel(stops[stop]);walk.run(true);
    hint(tr('已抵達，可以從這裡開始步行。','Arrived. You can walk on from here.'));
  }finally{button.disabled=false;}
}
function leaveTour(){
  ++tourSerial;tourView?.hide();
  if(tourReturn==='note'&&walk){setMode('walk');openPanel('note');}
  else returnHome();
}

$('#enter').onclick=enter;$('#tour').onclick=()=>startTour(0,'title');$('#menu').onclick=()=>openPanel('pause');
$('#cover-settings').onclick=()=>openPanel('settings');$('#mini').onclick=()=>openPanel('map');
function openStall(){if(closestStall){viewedStall=closestStall;openPanel('stall');}}
$('#stall-card').onclick=openStall;
$('#inspect').onclick=()=>{if(nearest>=0)showNote(nearest,true);};
$('#sound').onclick=()=>{
  if(mode==='title'&&!soundPreview){soundPreview=true;muted=false;}else muted=!muted;
  store('muted',muted);if(!muted)sound.activate();updateSound();
};
$('#lang').onclick=()=>switchLanguage(lang==='zh'?'en':'zh');
$('#tour-prev').onclick=()=>showTour(tourIndex-1);$('#tour-next').onclick=()=>showTour(tourIndex+1);$('#tour-back').onclick=leaveTour;$('#tour-walk').onclick=walkFromTour;
function closePanel(){if(recover||panel==='lost')returnHome();else dismiss();}
$('#close').onclick=closePanel;
dialog.addEventListener('cancel',e=>{e.preventDefault();closePanel();});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();}});
document.addEventListener('keydown',e=>{
  if(e.repeat||panel||e.ctrlKey||e.metaKey||e.altKey)return;
  if(mode==='walk'){
    if(e.code==='KeyM'){e.preventDefault();openPanel('map');}
    if(e.code==='KeyE'&&closestStall){e.preventDefault();openStall();}
    if(e.code==='KeyF'&&nearest>=0){e.preventDefault();showNote(nearest,true);}
    if(e.code==='Escape'&&!document.pointerLockElement){e.preventDefault();openPanel('pause');}
  }else if(mode==='tour'&&e.code==='Escape'){e.preventDefault();leaveTour();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='walk'&&!panel)openPanel('pause');updateSound();});
translate();setMode('title');
