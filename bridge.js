// The bridge shares the first chapter's cultivation ledger and branching story.
(()=>{
const scene=document.createElement('section');
scene.id='crossing';scene.setAttribute('aria-label','青石桥夜游');
scene.innerHTML='<div id="world"><div id="traveler"><img src="art/walk.webp" alt="自己的角色"></div></div><canvas id="ether"></canvas><div class="bridgeHud"><div><small>云州 · 夜游</small><strong>青石桥</strong><small id="bridgeRank"></small></div></div><div class="bridgeFoot"><small id="walkHint">点石路行走，点人或地点走近查看</small><div><button id="west" aria-label="向西走">向西</button><button id="east" aria-label="向东走">向东</button></div></div><section id="bridgePanel" hidden></section>';
document.body.append(scene);
const world=$('world'),hero=$('traveler'),panel=$('bridgePanel'),canvas=$('ether'),ctx=canvas.getContext('2d');
const SFX=window.SFX||{on:true,toggle(){return true},hit(){},skill(){},hurt(){},guard(){},heal(){},win(){},lose(){},rise(){},coin(){},bite(){},ui(){},deny(){},buzz(){}};
const spots=[['沈砚',.223,.465,.115,.708],['白狐',.522,.593,.61,.705],['引气台',.81,.54,.81,.595]];
let pos=.34,y=.71,target=pos,targetY=y,camera=0,ww,hh,dy,raf,last=0,pending=null,sitting=false,held=0,burst=0;
function size(){const w=scene.clientWidth,h=scene.clientHeight;hh=Math.max(h,w/1.5);ww=hh*1.5;dy=(h-hh)*.62;world.style.width=ww+'px';world.style.height=hh+'px';canvas.width=w;canvas.height=h}
function setText(node,text){if(node.textContent!==text)node.textContent=text}
function updateRank(){setText($('bridgeRank'),(s.level?titles[s.level]:'炼气一层')+'　·　修为 '+Math.floor(s.qi)+' / '+requirement())}
function dismiss(){panel.hidden=true;held=0;sitting=false;hero.classList.remove('sitting');hero.firstChild.src='art/walk.webp'}
function show(title,body,options){panel.replaceChildren();let h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=body;panel.append(h,p);for(const [label,fn] of options){let b=document.createElement('button');b.textContent=label;b.onclick=fn;panel.append(b)}panel.hidden=false}
function fxState(){
 return JSON.stringify([s.origin,s.school,s.route,s.letter,s.sect,s.level,s.qi,s.coin,s.ore,s.grass,s.moon,s.pills,s.ward,s.tonic,s.weapon,s.mind,s.farm,s.work,s.trek,s.visits,s.ruins,s.foxBond,s.foxGuard,s.bridgeHub])
}
function commit(op){
 accrue();
 const before=fxState(),notice=$('notice').textContent;
 const wasFighting=!!s.battle;
 act(op);
 if(!wasFighting&&s.battle)s.battle.returnTo=activityLocation();
 save();updateRank();
 const [key,value]=op.split(':');
 if(fxState()!==before||key==='sit'||key==='work'){
  SceneEvents.play(key==='route'&&value==='救助'?'dry':key==='sect'&&value==='散修'?'wander':key,rooms.active())
 }else if($('notice').textContent!==notice&&['tonic','brew','forge','mind','farm','buyore','buymoon','sell','rise','tower','fox'].includes(key)){
  SceneEvents.play('blocked',rooms.active())
 }
}
function character(done){if(!s.origin){show('你从何处来？','沈砚把伞往你这边挪了挪。',Object.keys(origins).map(v=>[v,()=>{commit('origin:'+v);character(done)}]));return}
 if(!s.school){show('你修哪一道？','选定初修方向，桥上的经历将记入人物存档。',Object.keys(schools).map(v=>[v,()=>{commit('school:'+v);done()}]));return}done()}
function meet(){if(!s.route){show('沈砚','“道友，借个火。我这本剑谱，再淋下去只剩个封皮了。”',[...Object.keys(routes).map(v=>[({救助:'替他烘书',查证:'查验旧印',交易:'换半式剑诀'})[v],()=>{commit('route:'+v);meet()}]),['先告辞',dismiss]]);return}show('沈砚',routes[s.route],[['继续游历',dismiss]])}
function fox(){if(s.bridgeFox){show('桥边白狐','它认出了你的脚步，凑过来轻轻蹭了蹭你的衣角。',[['摸摸它，继续走',dismiss]]);return}
 show('桥边白狐','它的爪上扎着一枚细刺。见你走近，它把伤爪藏在尾巴下面。',[['蹲下替它拔刺',()=>{s.bridgeFox=true;s.grass+=2;record('桥边白狐衔来两株药草。');save();SceneEvents.play('fox','');show('受赠 · 药草两株','它绕着你转了一圈，从石缝里叼出两株灵草。',[['收好药草',dismiss]])}],['让它歇息',dismiss]])}
function meditate(){sitting=true;hero.classList.add('sitting');hero.firstChild.src='art/lotus.webp';
 show('引气入体','按住吐纳两秒，让灵气汇入丹田。',[['长按吐纳',()=>{}],['起身',dismiss]]);
 let b=panel.querySelector('button');const start=()=>{if(!held){held=performance.now();b.textContent='聚气中…'}};b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);start()};b.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();start()}};b.onpointerup=b.onpointercancel=b.onkeyup=()=>{held=0;b.textContent='长按吐纳'};
 const rise = document.createElement('button');
 rise.textContent = '冲击境界';
 rise.onclick = () => {
  const before = s.level;
  commit('rise');
  if (before !== s.level) {
   burst = performance.now();
   show('破境 · '+titles[s.level], '周身灵息贯通，剑光掠过水面。', [['继续吐纳',meditate],['起身',dismiss]]);
  } else openBreakthroughGuide();
 };
 panel.append(rise);
}
function arrive(i){if(s.battle){show('斗法尚未结束','先回第一卷完成当前斗法。',[['返回斗法',()=>launch('斗法')]]);return}character([meet,fox,meditate][i])}
function go(x,py=.71,i=null){dismiss();target=Math.min(.96,Math.max(.04,x));targetY=py;pending=i;hero.classList.toggle('left',target<pos)}
spots.forEach(([name,x,h,dx,py],i)=>{let b=document.createElement('button');b.className='poi';b.textContent=name;b.style.left=x*100+'%';b.style.top=h*100+'%';b.onclick=e=>{e.stopPropagation();go(dx,py,i)};world.append(b)});
world.onclick=e=>{const x=(e.clientX-scene.getBoundingClientRect().left+camera)/ww;let i=Math.abs(x-.22)<.035?0:Math.abs(x-.52)<.035?1:Math.abs(x-.81)<.06?2:-1;if(i>=0)go(spots[i][3],spots[i][4],i);else go(x)};
$('east').onclick=()=>go(pos+.18);$('west').onclick=()=>go(pos-.18);
function animate(now){if(!bridgeVisible())return;let dt=Math.min(.05,(now-last)/1000||0);last=now;
 let d=target-pos,v=targetY-y,len=Math.hypot(d,v*.667),step=Math.min(1,dt*.21/(len||1));pos+=d*step;y+=v*step;
 hero.classList.toggle('moving',len>.002);hero.style.left=pos*100+'%';hero.style.top=y*100+'%';
 camera=Math.max(0,Math.min(ww-scene.clientWidth,pos*ww-scene.clientWidth*.5));world.style.transform='translate('+(-camera)+'px,'+dy+'px)';
 if(len<.002&&pending!==null){let i=pending;pending=null;arrive(i)}
 if(held&&now-held>=1900){held=0;commit('sit');burst=now;meditate();panel.querySelector('p').textContent='一周天已成。修为 '+Math.floor(s.qi)+' / '+qiCap()+'，剑意 '+Math.floor(s.intent)+'。'}
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(sitting&&!matchMedia('(prefers-reduced-motion: reduce)').matches){let x=pos*ww-camera,cy=y*hh+dy-hh*.075,t=now/1000;for(let i=0;i<34;i++){let u=(i/34+t*(held?.65:.19))%1,r=(1-u)*Math.min(160,ww*.15);let a=i*2.4+t+u*4;ctx.fillStyle='rgba(171,255,224,'+(.2+u*.8)+')';ctx.beginPath();ctx.arc(x+Math.cos(a)*r,cy+Math.sin(a)*r*.55,1+u*1.7,0,7);ctx.fill()}let a=t*2;ctx.save();ctx.translate(x+Math.cos(a)*hh*.105,cy+Math.sin(a)*hh*.04);ctx.rotate(Math.sin(a)*.6+.7);ctx.fillStyle='#ddffed';ctx.shadowBlur=8;ctx.shadowColor='#77ffcf';ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(3,5);ctx.lineTo(0,11);ctx.lineTo(-3,5);ctx.fill();ctx.restore()}
 if(burst&&now-burst<950){const u=(now-burst)/950;ctx.strokeStyle='rgba(187,255,222,'+(1-u)+')';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(pos*ww-camera,y*hh+dy,8+u*190,3+u*48,0,0,7);ctx.stroke()}
 raf=requestAnimationFrame(animate)}
function bridgeVisible(){return !scene.hidden&&!document.hidden&&cultivation.hidden&&arena.hidden&&!rooms.active()&&!fishing.active()}
function startBridge(){
 cancelAnimationFrame(raf);
 if(bridgeVisible()){last=performance.now();raf=requestAnimationFrame(animate)}
}
function open(){scene.hidden=false;size();updateRank();startBridge()}
const modes=['委托','探山','斗法','百艺','丹器','故人','宗门','修行'];
const utility=document.createElement('div');
utility.id='fieldTools';utility.setAttribute('aria-label','随身功能');
for(const [label,icon,openPage] of [
 ['行囊',atlasIcon(0,'supply-icon'),openBag],
 ['溪鱼图鉴',fishIcon(fishSpecies[0]),openFishBook],
 ['存档',entranceIcon('journal'),openSave]
]){
 const button=document.createElement('button');
 button.type='button';button.innerHTML=icon+'<span>'+label+'</span>';button.onclick=openPage;utility.append(button);
}
const returnHome=document.createElement('button');
returnHome.id='returnHome';returnHome.type='button';returnHome.innerHTML=entranceIcon('meditate')+'<span>回洞府</span>';
returnHome.onclick=()=>{showHome();$('cultSit').focus({preventScroll:true})};
utility.append(returnHome);
scene.append(utility);
const dock=document.createElement('nav');
dock.id='hubDock';dock.setAttribute('aria-label','玩法入口');scene.append(dock);
modes.forEach(modeName=>{
 const button=document.createElement('button');
 button.type='button';
 button.innerHTML=entranceIcon(activityIconKeys[modeName])+'<span>'+modeName+'</span>';
 button.onclick=()=>launch(modeName);
 dock.append(button);
});
const guide=document.createElement('button');guide.id='hubGuide';scene.append(guide);
const activityView=document.createElement('main');
activityView.id='activityView';activityView.hidden=true;activityView.setAttribute('aria-labelledby','sceneTitle');
scene.append(activityView);
const rooms=makeRooms(activityView);
const activityNav=document.createElement('nav');
activityNav.className='activity-nav';activityNav.setAttribute('aria-label','场景地标');
activityView.append(activityNav);
const screens=Object.fromEntries(modes.map(modeName=>{
 const screen=document.createElement('section');
 screen.className='activity-screen';
 screen.setAttribute('aria-label',modeName+'玩法');
 screen.hidden=true;
 activityView.append(screen);
 return [modeName,screen];
}));
const feedback=document.createElement('p');
feedback.id='activityStatus';feedback.setAttribute('role','status');feedback.hidden=true;
activityView.append(feedback);
let mode='',page='',clue='',craftTask=null,marketReading=false,body;
function extra(){
 const h=s.bridgeHub;
 for(const k of ['base','finds','done','trail','seam'])if(!Number.isSafeInteger(h[k])||h[k]<0)h[k]=0;
 if(!bountyById.has(h.job))h.job='';
 return h;
}
function dailyBoard(){
 const h=extra(), day=bountyDay();
 if(h.bountyBoard?.day>=day)return h.bountyBoard;
 h.bountyBoard=drawBountyBoard(h.job,day);
 save();
 return h.bountyBoard;
}
function activityLocation(){
 return {mode,page,scroll:activityView.scrollTop};
}
function restoreActivity(place){
 launch(place.mode,place.page);
 activityView.scrollTop=place.scroll;
}
let fishingEntry;
const fishing=makeFishingScene(scene,{
 count:()=>fishSpecies.reduce((sum,fish)=>sum+fishCount(s,fish.id),0),
 catchFish(fish){
  accrue();
  const h=extra(), record=h.fishRecord ??= {};
  const caught=fishCaught(s,fish.id);
  changeFishCount(s,fish.id,1);
  record[fish.id]=caught+1;
  s.qi+=fish.qi;
  save();
  hud();
  return caught===0;
 },
 onExit(){
  restoreActivity(fishingEntry);
  body.querySelector('[data-hub="fish"]')?.focus({preventScroll:true});
 },
 openCollection:openFishBook,
 onHome:()=>returnHome.click(),
 sound:name=>SFX[name]()
});
function startFishing(){
 fishingEntry=activityLocation();
 SceneEvents.clear();
 activityView.hidden=true;
 rooms.exit();
 fishing.open();
}
function hint(){
 const job=bountyById.get(extra().job);
 if(s.battle)return ['斗法','战斗中 · 继续出招'];
 if(job)return bountyReady(job,s)?['委托',job.name+' · 回去交差','jobs']:[job.mode,job.name+' · 前往'+job.mode,job.page];
 if(!s.route)return ['故人','桥头借火 · 去见沈砚'];
 if(!s.visits||s.trek)return ['探山','云雾山寻药 · '+(s.trek?'继续探索':'上山')];
 if(!s.letter)return ['故人','月下之约 · 拆开来信'];
 if(!s.sect)return ['宗门','青岚山门 · 选择去向'];
 if(s.level===8&&!s.foundation.source)return ['故人','筑基主药 · 去坊市','shop'];
 if(s.level>=9&&s.foundation.escort==='walking')return ['探山','陪沈砚去寒潭','trail'];
 if(s.level>=9&&!s.foundation.reply)return ['故人','筑基之约 · 去坊市','shop'];
 if(s.foundation.reply==='sign'&&!s.foundation.returned)return ['探山','许芦之约 · 去寒潭','trail'];
 if(s.level>=9&&s.ruins<4)return ['探山','沈砚来信 · 探查沉星古墟'];
 if(s.level>=9)return ['修行','云州历练 · 参悟破境','meditate'];
 return ['委托','镇上有活 · 查看悬赏']
}
function hud(){
 const [m,t,subpage]=hint();
 setText(guide,t);guide.onclick=()=>launch(m,subpage);updateRank();
 const activeMode=fishing.active()?'百艺':rooms.active();
 for(const [index,button] of [...dock.children].entries()){
  const active=activeMode===modes[index];
  button.classList.toggle('picked',active);
  if(active)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
}
function closeActivities(){activityView.hidden=true;clue='';craftTask=null;hud()}
function launch(m,destination){
 fishing.close();SceneEvents.clear();
 if(s.battle){showArena();return}
 clearTimeout(finishTimer);automatic=false;arena.hidden=true;cultivation.hidden=true;
 pending=null;target=pos;targetY=y;dismiss();mode=m;activityView.hidden=false;page='';
 selectActivity(destination||(mode==='委托'&&extra().job?'jobs':''));
}
function selectActivity(destination){
 const pages=availableActivities(mode);
 page=pages.some(([id])=>id===destination)?destination:pages[0][0];
 clue='';craftTask=null;marketReading=false;activityView.scrollTop=0;
 showHub();
}
const hb=activityButton;
function jobPage(){
 const h=extra(), current=bountyById.get(h.job), board=dailyBoard();
 if(page==='jobs'&&!current)return row('手中委托','已累计交付 '+h.done+' 桩委托，可用功绩 '+bountyCredit()+'。',hb('查看今日悬赏','page:board'));
 const quota='<p class="bounty-quota">今日已接 '+board.taken.length+' / '+dailyBountyLimit+' 单 · 北京时间 00:00 刷新</p>';
 const shown=page==='jobs'?[current]:board.offers.filter(id=>!board.taken.includes(id)).map(id=>bountyById.get(id));
 if(!shown.length)return quota+'<p>今天的悬赏已领完。'+(current?'可以在「手中委托」继续交差。':'新悬赏将在次日公布。')+'</p>';
 return quota+(page==='board'&&current?'<p>手中还有一单，交付或放弃后才能接下一单。</p>':'')+
  '<ul class="bounty-board">'+shown.map(job=>{
   const active=h.job===job.id, ready=active&&bountyReady(job,s);
   const controls=active?(ready?hb('交差领奖','claim'):hb('前往'+job.mode,'jobTravel'))+hb('放弃委托','drop'):
    current?'':hb('揭下委托','accept:'+job.id);
   return '<li>'+entranceIcon(job.icon)+'<h2>'+job.name+'</h2><p>'+job.desc+'</p>'+
    '<footer><strong>'+job.reward+' 灵石 · '+job.reward+' 修为 · 1 功绩</strong>'+(active?'<span>'+(ready?'可交付':'进行中')+'</span>':'')+'</footer>'+
    (controls?'<div class="actions">'+controls+'</div>':'')+'</li>';
  }).join('')+'</ul>';
}
const marks=['柳根','石龛','渡口'];
const trails=[['柳根','渡口','石龛'],['石龛','柳根','渡口'],['渡口','石龛','柳根']];
const riddles={柳根:'细叶垂水，盘根抱石',石龛:'青石三尺，藏灯避雨',渡口:'旧绳系舟，木桩留痕'};
function arts(){
 const h=extra();
 if(page==='mine'){
  const clueText=['带银点的细脉','渗青光的裂纹','回声清亮的石层'][h.seam%3];
  return '<div class="resource-clue"><h2>听石辨矿</h2><p>找出'+clueText+'，敲开可得两份矿砂。</p></div>'+
   '<div class="resource-grid">'+[['银点矿脉','mine'],['青纹矿脉','seal'],['清音矿脉','ridge']].map(([label,icon],i)=>activityTile(label,'dig:'+i,icon)).join('')+'</div>';
 }
 if(page==='marks'){
  const path=trails[h.finds%trails.length];
  return '<div class="treasure-map"><div class="journey-track" aria-label="寻宝进度">'+[0,1,2].map(i=>'<span'+(i===h.trail?' aria-current="step"':i<h.trail?' class="done"':'')+'>'+(i+1)+'</span>').join('')+
   '</div><h2>第 '+(h.trail+1)+' 站</h2><blockquote>「'+riddles[path[h.trail]]+'」</blockquote></div>'+
   '<div class="resource-grid">'+marks.map((label,i)=>activityTile('查探'+label,'trail:'+label,['fields','ruins','wharf'][i])).join('')+'</div>';
 }
 if(page==='fishmonger'){
  const stock=fishSpecies.filter(fish=>fishCount(s,fish.id));
  if(!stock.length)return row('鱼贩','鱼篓现在是空的。',hb('前往钓台','fish'));
  return '<ul class="fish-sales">'+stock.map(fish=>'<li>'+fishIcon(fish)+'<div><strong>'+fish.name+' ×'+fishCount(s,fish.id)+'</strong><span style="color:'+fishGrades[fish.grade].color+'">'+fishGrades[fish.grade].name+'</span></div>'+hb('卖一尾 · '+fish.price+' 灵石','sellfish:'+fish.id)+'</li>').join('')+'</ul>';
 }
 const total=fishSpecies.reduce((sum,fish)=>sum+fishCount(s,fish.id),0);
 return '<div class="fishing-landing"><div><h2>碧溪钓台</h2><p>鱼篓 '+total+' 尾 · 近岸、急流、深潭各有鱼群</p></div>'+
  activityTile('前往钓台','fish','wharf')+activityTile('翻开图鉴','fishbook','journal')+'</div>';
}
const ruinSteps=[
 ['封门石','门上刻着「日没则开」。旁侧三道石符，分别绘着朝阳、残阳和星斗。',['朝阳','残阳','星斗'],1],
 ['听风廊','左廊有铃声，右廊有水声。沈砚在信末写着「闻水而行」。',['循铃','循水'],1],
 ['残碑','碑后压着古墟地图。可将封泥复原，也可先临摹碑上的星纹，再封好入口。',['复原封泥','临摹星纹'],1]
];
function ruinsPage(){
 if(s.ruins===4)return row('沉星古墟 · 已探明','古墟地图已收入行囊。沈砚将凭此准备下一次远行。','');
 if(!s.ruins)return row('沉星古墟','筑基后续。按沈砚的来信找到古墟入口，调查三处线索。',hb('赴沉星古墟','ruinStart'));
 const [title,desc,opts]=ruinSteps[s.ruins-1];
 return row('沉星古墟 · '+title,desc,opts.map((label,i)=>hb(label,'ruin:'+i)).join(''))
}
function combatActivity(){
 const tower=page==='tower';
 const locked=page==='arena'&&!s.sect;
 const foe=page==='arena'?'试剑':tower?'塔灵':'石猿';
 const art=page==='arena'?'rival':tower?'foe-spirit':'foe-ape';
 const title=tower?'镇妖塔 · 第 '+(s.tower+1)+' 层':foe;
 const trial='<div class="trial-image" style="background-image:url(art/'+art+'.webp)" aria-hidden="true"></div>';
 if(locked)return '<div class="trial-card">'+trial+'<div><h2>论剑台</h2><p>选定宗门去向后，即可来此切磋。</p>'+hb('前往宗门','nav:宗门')+'</div></div>';
 const preview=forecast(foe);
 const stats='<dl class="trial-stats">'+[['敌方气血',preview.hp],['预计回合',preview.rounds],['预计承伤',preview.intake]].map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>';
 const entry=action(page==='arena'?'赴约切磋':tower?'进入镇妖塔':'挑战石猿',page==='arena'?'duel':tower?'tower':'ape',true);
 const wardPreview=tower&&s.ward?forecast(foe,s.tower,true):null;
 const preparation=tower?'<p>塔灵每三回合发动重击。护脉丹可抵挡本场第一次实际承受的重击，减伤至多 12。'+
  (wardPreview?' 用丹预计承伤 '+wardPreview.intake+'。':'')+'</p><div class="actions">'+
  (wardPreview?action('用护脉丹入塔 · '+s.ward+' 枚','towerward'):'')+
  hb('去炼护脉丹','nav:丹器')+hb('去辨矿','nav:百艺:mine')+hb('去淬炼兵器','nav:丹器:forge')+'</div>':'';
 const merit=tower&&towerCharmAvailable()?row('塔中机缘',s.towerCharm?
  '已选「'+towerCharms[s.towerCharm].name+'」。'+towerCharms[s.towerCharm].detail+'只在当前层生效。':
  '任选一种助力，本层有效。选定后可直接入塔。'+Object.values(towerCharms).map(charm=>' '+charm.name+'：'+charm.detail).join(''),
  s.towerCharm?'':Object.entries(towerCharms).map(([id,charm])=>hb('选'+charm.name,'charm:'+id)).join('')):'';
 return '<div class="trial-card">'+trial+'<div><h2>'+title+'</h2>'+stats+'<p>'+
  (preview.win?'按推荐打法有望获胜。':'按推荐打法风险较高，可先淬器或参悟。')+'</p>'+entry+'</div></div>'+preparation+merit;
}
function storyActivity(){
 if(page==='shop')return (marketReading?'':foundationPanel('shop',launch))+marketScene(s.marketStory,marketReading)+(marketReading?'':pharmacy());
 if(page==='fox')return '<div class="fox-card">'+entranceIcon('fox')+'<div><h2>寒潭灵狐</h2><label>亲密 '+s.foxBond+'/5 <progress max="5" value="'+s.foxBond+'"></progress></label><p>亲密达到 2 可设为援护，每场减轻一次重击。</p>'+
  '<div class="actions">'+hb('喂两株药草','feed')+hb(s.foxGuard?'切换为随行':'切换为援护','foxguard')+'</div></div></div>';
 return people()+row('坊市旧账','方谨的药铺买卖照旧。进去看看，当年的事会不会还有下文。',hb('去坊市','page:shop'))+(s.level>=9?'<article class="story-letter">'+entranceIcon('letter')+'<h2>卷末来信 · 沉星古墟</h2><p>沈砚说，古墟的封印松了。</p>'+hb('前往沉星古墟','ruins')+'</article>':'');
}
function showHub(){
 const pages=availableActivities(mode);
 if(!pages.some(([key])=>key===page))page=pages[0][0];
 let html='';
 if(!s.school)html=setup();
 else switch(mode){
  case '委托':html=jobPage();break;
  case '探山':html=page==='ruins'?ruinsPage():(page==='trail'?foundationPanel(page,launch):'')+mountain(page);break;
  case '斗法':html=combatActivity();break;
  case '百艺':html=arts();break;
  case '丹器':html=craftActivity(page,craftTask);break;
  case '故人':html=storyActivity();break;
  case '宗门':html=page==='journal'?chronicle():sect();break;
  case '修行':html=cultivationActivity(page);break;
 }
 const focused=body?.contains(document.activeElement)?document.activeElement:null;
 const focusId=focused?.dataset.hub||focused?.dataset.act;
 body=screens[mode];
 for(const screen of Object.values(screens)){
  screen.hidden=screen!==body;
  if(screen.hidden&&screen.hasChildNodes())screen.replaceChildren();
 }
 activityNav.hidden=!s.school;
 activityNav.innerHTML=pages.map(([key,label])=>
  '<button type="button" data-page="'+key+'"'+(key===page?' aria-current="page"':'')+'>'+
  entranceIcon(key)+'<span>'+label+'</span></button>').join('');
 body.dataset.page=page;
 body.innerHTML=html;
 feedback.textContent=clue;
 feedback.hidden=!clue;
 rooms.enter(mode,page);
 scene.classList.add('insideRoom');
 hud();
 if(focusId){
  const buttons=[...body.querySelectorAll('button')];
  (buttons.find(button=>(button.dataset.hub||button.dataset.act)===focusId)||buttons[0])?.focus({preventScroll:true});
 }
}
activityNav.onclick=event=>{
 const button=event.target.closest('[data-page]');
 if(!button)return;
 selectActivity(button.dataset.page);
 activityNav.querySelector('[aria-current="page"]')?.focus({preventScroll:true});
};
function handleHub(id){const [op,v,target]=id.split(':'),h=extra(),j=bountyById.get(h.job);
 const before=fxState(),found=h.finds;
 clue='';
 switch(op){
 case 'nav':launch(v,target);return;
 case 'world':openWorld();return;
 case 'foundation':
  if(!s.school||marketReading||!['trail','shop'].includes(page))return;
  clue='';
  foundationPanel(page,launch,v);
  save();showHub();hud();return;
 case 'market':{
  if(mode!=='故人'||page!=='shop'||!s.school)return;
  if(v==='open'||v==='close'){
   marketReading=v==='open';
   showHub();return;
  }
  if(!marketReading)return;
  const outcome=chooseMarketStory(s.marketStory,v);
  if(!outcome)return;
  if(s.marketStory.ending)record('坊市旧账 · '+outcome);
  save();
  showHub();
  const nextHeading=body.querySelector('article:last-child h3');
  if(nextHeading){
   nextHeading.tabIndex=-1;
   nextHeading.focus();
  }
  return;
 }
 case 'charm':
  if(page==='tower'&&towerCharmAvailable()&&!s.towerCharm&&Object.hasOwn(towerCharms,v)){
   s.towerCharm=v;clue='已选择 '+towerCharms[v].name+'，当前层有效。';
  }
  break;
 case 'wardtrade':
  if(bountyCredit()<1){clue='还没有可用功绩。完成任一悬赏后可兑换。';break}
  h.redeemed=(h.redeemed||0)+1;
  changeFishCount(s,'eel',1);
  clue='花费 1 点委托功绩，换得一尾紫纹鳗。';
  break;
 case 'page':selectActivity(v);return;
 case 'ruins':launch('探山','ruins');return;
 case 'fishbook':openFishBook();return;
 case 'craft':{
  const recipe=craftRecipes[v];
  if(!recipe||!canCraft(recipe)){clue='材料不足。先备齐丹方或锻器所需的材料。';showHub();SceneEvents.play('blocked',mode);return}
  craftTask={id:v,step:0};showHub();return
 }
 case 'craftstep':{
  if(!craftTask)return;
  const recipe=craftRecipes[craftTask.id];
  const [,message,cue]=recipe.steps[craftTask.step];
  if(craftTask.step===recipe.steps.length-1){
   craftTask=null;
   commit(cue);
   clue=$('notice').textContent;
   showHub();return
  }
  craftTask.step++;
  clue=message;showHub();SceneEvents.play(cue,mode);SFX[cue==='strike'?'hit':'skill']();return
 }
 case 'craftcancel':craftTask=null;showHub();return;
 case 'jobTravel':if(j)launch(j.mode,j.page);return;
 case 'accept':{
  const board=dailyBoard(), selected=bountyById.get(v);
  if(j||!selected||!board.offers.includes(v)||board.taken.includes(v)||board.taken.length>=dailyBountyLimit){
   clue='这张悬赏当前不可领取。';showHub();return;
  }
  board.taken.push(v);
  h.job=v;h.base=bountyMetric(selected,s);page='jobs';clue='委托已接下。';
  break;
 }
 case 'drop':if(j){h.job='';clue='已放弃委托，仍计入今日领取次数。'}break;
 case 'claim':if(j&&turnInBounty(j,s)){
  clue='交差成功 · 灵石与修为各 +'+j.reward+' · 委托功绩 +1';
  SFX.coin();record(j.name+'已交差，灵石与修为各 +'+j.reward);
 }break;
 case 'fish':if(mode==='百艺'&&s.school)startFishing();return;
 case 'sellfish':{
  const fish=fishSpecies.find(entry=>entry.id===v);
  if(fish&&fishCount(s,v)){changeFishCount(s,v,-1);s.coin+=fish.price;clue='售出 '+fish.name+'，得 '+fish.price+' 灵石。'}
  break
 }
 case 'dig':if(+v===h.seam%3){s.ore+=2;h.seam++;clue='沿着矿脉敲下两块矿砂。'}else clue='这一处是空石，再细看纹路。';break;
 case 'trail':if(v===trails[h.finds%3][h.trail%3]){h.trail++;clue='找到了藏印，再看下一句。';if(h.trail===3){h.trail=0;h.finds++;s.ore+=2;s.grass+=3;s.coin+=6;clue='宝匣开启！得 6 灵石、2 矿砂、3 药草。'}}else clue='这里没有藏印，试试另一个地方。';break;
 case 'intent':if(spend({intent:12})){s.mind++;record('凝剑意参悟，心法提升一阶。')}break;
 case 'feed':if(s.pet&&s.foxBond<5&&spend({grass:2})){s.foxBond++;record('灵狐叼住药草，亲密 +1。')}break;
 case 'foxguard':if(s.pet&&s.foxBond>=2){s.foxGuard=!s.foxGuard;note(s.foxGuard?'灵狐已准备援护。':'灵狐改为随行。')}else note('灵狐亲密达到 2 后可以援护。');break;
 case 'ruinStart':if(s.level>=9&&!s.ruins){s.ruins=1;record('依照沈砚的来信，终于找到封门石。')}break;
 case 'ruin':{
  const step=ruinSteps[s.ruins-1];if(s.level<9||!step)break;
  if(s.ruins<3&&Number(v)!==step[3]){note('石纹没有响应，再看看线索。');break}
  s.ruins++;
  if(s.ruins===4){s.coin+=20;s.intent+=Number(v)===1?8:3;record('取得古墟地图，获 20 灵石与剑意。此行已记入存档。')}
  else note('机关已解，沿石阶继续。');
  break
 }
 }
 save();showHub();
 if(op==='dig'){
  const foundOre=fxState()!==before;
  SceneEvents.play(foundOre?'dig':'empty',mode);
  SFX[foundOre?'hit':'deny']();
 }
 else if(fxState()!==before)SceneEvents.play(op==='trail'&&h.finds>found?'treasure':op==='ruin'&&s.ruins===4?'ruinDone':op,mode);
 else if(op==='ruin'||op==='trail')SceneEvents.play('wrong',mode);
 else if(['feed','foxguard','intent'].includes(op))SceneEvents.play('blocked',mode);
}
activityView.onclick=e=>{
 const b=e.target.closest('button');if(!b||!body?.contains(b))return;
 e.stopPropagation();
 if(b.dataset.hub){handleHub(b.dataset.hub);return}
 const op=b.dataset.act;
 if(!op)return;
 if(op==='people'){launch('故人','story');return}
 const previous=$('notice').textContent;
 const oldLevel=s.level;
 commit(op);
 if(s.battle){nextTurn=0;showArena();return}
 if(op==='rise'&&s.level===oldLevel&&breakthroughBlocker()){openBreakthroughGuide();return}
 clue=op==='rise'||$('notice').textContent!==previous?$('notice').textContent:'';
 showHub();
};
const breakthroughDialog=$('breakthroughDialog'), breakthroughSteps=$('breakthroughSteps');
let guideMarkup='';
function renderBreakthroughGuide(){
 const checks=breakthroughChecks();
 const title=s.level===12?'结丹初期 · 当前最高境界':s.school?'下一境界 · '+titles[s.level+1]:'入世准备';
 setText($('breakthroughTarget'),title+(checks.length&&checks.every(check=>check.met)?' · 条件齐全，返回即可突破。':''));
 const html=checks.map((check,index)=>{
  const [,,label]=check.target;
  return '<li><strong>'+ (check.met?'已满足 · ':'待完成 · ')+check.label+'</strong><p>'+check.detail+'</p>'+
   (check.met?'':'<button type="button" data-check="'+index+'">'+label+'</button>')+'</li>';
 }).join('');
 // Update progress while the guide is open without removing keyboard focus from its shortcut.
 if(guideMarkup!==html){
  guideMarkup=html;
  const focused=document.activeElement?.dataset.check;
  breakthroughSteps.innerHTML=html;
  if(focused!==undefined)breakthroughSteps.querySelector('[data-check="'+focused+'"]')?.focus({preventScroll:true});
 }
}
function openBreakthroughGuide(){
 accrue();
 renderBreakthroughGuide();
 if(!breakthroughDialog.open)breakthroughDialog.showModal();
}
breakthroughSteps.onclick=event=>{
 const shortcut=event.target.closest('[data-check]');
 if(!shortcut)return;
 const check=breakthroughChecks()[Number(shortcut.dataset.check)];
 if(!check)return;
 const [destination,subpage]=check.target;
 breakthroughDialog.close();
 if(destination==='云州')return openWorld(subpage);
 launch(destination,subpage);
 activityNav.querySelector('[aria-current="page"]')?.focus({preventScroll:true});
};
$('saveDialog').addEventListener('close',()=>{
 if($('saveDialog').returnValue!=='imported')return;
 nextTurn=0;
 if(s.battle)showArena();else showHome();
});
setInterval(()=>{
 if(scene.hidden||document.hidden)return;
 hud();
 if(breakthroughDialog.open)renderBreakthroughGuide();
 if(!activityView.hidden&&mode==='委托'&&s.school&&extra().bountyBoard?.day<bountyDay())showHub();
 const qi=$('roomQi');
 if(qi){
  if(qi.value!==Math.min(qi.max,s.qi))qi.value=s.qi;
  setText($('roomQiValue'),Math.floor(s.qi)+' / '+requirement());
  setText($('roomRiseHint'),breakthroughBlocker());
 }
},300);

const cultivation=document.createElement('section');
cultivation.id='cultivation';
cultivation.hidden=true;
cultivation.innerHTML=`
 <canvas id="terraceLight" aria-hidden="true"></canvas>
 <div class="cult-heading">
  <div class="masthead"><span>青云问道</span><i></i><small id="cultDate"></small></div>
  <h1>松风洞府</h1>
  <p id="cultRealm"></p>
 </div>
 <div class="terraceLinks">
  <button id="cultWorld" hidden>云州山河志</button>
  <button id="cultBridge">游青石桥</button>
  <button id="viewOnly" aria-pressed="false" title="隐藏界面，按 Esc 恢复">观景</button>
 </div>
 <div class="cult-controls">
  <div class="cult-meter">
   <span id="cultQi"></span>
   <progress id="cultProgress" max="1" aria-label="突破修为进度"></progress>
  </div>
  <div class="cult-actions">
   <button id="cultSit">引气吐纳</button>
   <button id="cultRise" aria-describedby="cultRiseHint">突破境界</button>
  </div>
  <p id="cultRiseHint" class="rise-hint"></p>
  <button id="cultGoal"></button>
 </div>`;
scene.append(cultivation);
const openWorld=createWorldView(()=>{
 refreshCultivation();
 hud();
 if(!activityView.hidden)showHub();
});
$('cultWorld').onclick=()=>openWorld();
const terracePulse=createTerrace(cultivation);
function setScenicView(active){
 scene.classList.toggle('scenic',active);
 $('viewOnly').setAttribute('aria-pressed',String(active));
 $('viewOnly').textContent=active?'返回':'观景';
}
$('viewOnly').onclick=()=>setScenicView(!scene.classList.contains('scenic'));
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&scene.classList.contains('scenic'))setScenicView(false);
});
const arena=document.createElement('section');
arena.id='animatedBattle';
arena.hidden=true;
arena.innerHTML='<div class="arenaTop"><small>云州 · 斗法</small><h1 id="foeName"></h1><p id="arenaWarn"></p><p id="foeIntent" class="foeIntent"></p></div><div class="fighters"><div class="fighter player"><div class="hpLabel"><strong id="heroName"></strong><span id="heroNumbers"></span><progress id="heroHP"></progress></div><img src="art/duelist.webp" alt="我方修士"><b id="heroLoss"></b></div><div class="fighter opponent"><div class="hpLabel"><strong id="opponentName"></strong><span id="foeNumbers"></span><progress id="foeHP"></progress></div><img id="foeArt" src="art/guardian.webp" alt=""><b id="foeLoss"></b></div><div class="slash"></div></div><div class="arenaControls"><p id="arenaLog" role="status"></p><div class="arenaMoves"><button data-move="hit">普攻</button><button data-move="skill">神通</button><button data-move="guard">护身</button><button data-move="heal">回春散</button><button id="autoBattle">自动 · 关</button><button id="arenaLeave">撤离</button></div></div>';
scene.append(arena);
['art/foe-wolf.webp','art/foe-ape.webp','art/foe-spirit.webp'].forEach(u=>{const i=new Image();i.src=u});
let automatic=false,nextTurn=0,finishTimer=0;
function refreshCultivation(){
 if(cultivation.hidden)return;
 cultivation.classList.toggle('beginning',!s.school);
 $('cultWorld').hidden=!s.school;
 setText($('cultDate'),worldDate(s.world.turn));
 setText($('cultRealm'),s.school?realmName(s)+'　·　'+s.school+'　·　'+(s.sect||'未入宗门'):'第一卷　·　初入青山');
 setText($('cultQi'),s.school?'修为 '+Math.min(Math.floor(s.qi),requirement())+'/'+requirement()+(s.injured?' · 带伤':'')+' · 剑意 '+Math.floor(s.intent):'选择出身与初修方向');
 const progress=$('cultProgress'), value=s.school?Math.min(1,s.qi/requirement()):0;
 if(progress.value!==value)progress.value=value;
 setText($('cultRiseHint'),breakthroughBlocker());
 setText($('cultSit'),s.school?'引气吐纳':'踏上仙途');
 const [dest,label,subpage]=hint();setText($('cultGoal'),label);$('cultGoal').onclick=()=>launch(dest,subpage)
}
function showHome(){
 fishing.close();
 SceneEvents.clear();
 clearTimeout(finishTimer);automatic=false;arena.hidden=true;rooms.exit();scene.classList.remove('insideRoom');closeActivities();dismiss();cultivation.hidden=false;refreshCultivation()
}
function animateClass(element,name){
 element.classList.remove(name);void element.offsetWidth;element.classList.add(name)
}
function floatAt(side,text,n){
 if(!n||!text)return;const box=arena.querySelector('.fighter.'+side);if(!box)return;
 const el=document.createElement('i');el.className='floater'+(side==='player'?' heal':'');
 el.textContent=text;el.style.setProperty('--dx',(Math.random()*46-23)+'px');
 box.append(el);setTimeout(()=>el.remove(),1000)
}
$('cultBridge').onclick=()=>{cultivation.hidden=true;startBridge()};
$('cultSit').onclick=()=>{
 if(!s.school){launch('修行');return}
 SFX.ui();commit('sit');refreshCultivation();terracePulse(false)
};
$('cultRise').onclick=()=>{const before=s.level;commit('rise');refreshCultivation();if(s.level>before){terracePulse(true);animateClass(cultivation,'ascend');SFX.rise();SFX.buzz(24)}else {SFX.deny();openBreakthroughGuide()}};
let battleReturn;
function battleOrigin(battle){
 if(battle.returnTo&&activityTabs[battle.returnTo.mode]?.some(([key])=>key===battle.returnTo.page))return battle.returnTo;
 // Older saves did not record where the encounter started.
 const [mode,page]={
  山狼:['探山','trail'],试剑:['宗门','gate'],塔灵:['斗法','tower'],石猿:['斗法','ape']
 }[battle.name];
 return {mode,page,scroll:0};
}
function returnFromBattle(){
 if(arena.hidden||s.battle)return;
 const dialog=document.querySelector('.field-dialog[open]');
 if(dialog){dialog.addEventListener('close',returnFromBattle,{once:true});return}
 restoreActivity(battleReturn);
 const button=body.querySelector('[data-act="duel"],[data-act="wolf"],[data-act="harvest"],[data-act="ape"],[data-act="tower"]');
 if(button)button.focus({preventScroll:true});
 else activityNav.querySelector('[aria-current="page"]')?.focus({preventScroll:true});
}
function showArena(){
 const b=s.battle;if(!b)return;
 battleReturn=battleOrigin(b);
 fishing.close();
 clearTimeout(finishTimer);rooms.exit();closeActivities();cultivation.hidden=true;arena.hidden=false;scene.classList.remove('insideRoom');
 const foeArt={山狼:'art/foe-wolf.webp',石猿:'art/foe-ape.webp',塔灵:'art/foe-spirit.webp',试剑:'art/rival.webp'}[b.name]||'art/guardian.webp';
 $('foeName').textContent=b.name;$('foeArt').alt=b.name;$('foeArt').src=foeArt;
 arena.classList.toggle('enter',b.turn===0);
 $('arenaLeave').textContent='撤离';
 $('heroHP').max=hpMax();$('heroHP').value=b.hp;
 $('heroName').textContent='你 · '+s.school;$('opponentName').textContent=b.name;
 $('heroNumbers').textContent=b.hp+' / '+hpMax();$('foeNumbers').textContent=b.enemy+' / '+b.max;
 $('heroHP').setAttribute('aria-label','己方气血 '+b.hp);
 $('foeHP').max=b.max;$('foeHP').value=b.enemy;$('foeHP').setAttribute('aria-label','敌方气血 '+b.enemy);
 $('arenaWarn').textContent='第 '+(b.turn+1)+' 回合'+(b.ward?' · 护脉丹生效中':'')+(b.charm?' · '+towerCharms[b.charm].name:'');
 const heavyNow=battleHeavy(b.turn);
 $('foeIntent').textContent=battleAdvice(b);
 $('foeIntent').classList.toggle('heavy',heavyNow);
 $('arenaLog').textContent=b.log;
 arena.querySelector('[data-move="skill"]').textContent=schools[s.school]||'神通';
 arena.querySelector('[data-move="skill"]').disabled=!b.charge;
 const cooldown=Math.max(0,(b.healAt||0)-b.turn);arena.querySelector('[data-move="heal"]').textContent=cooldown?'回春 · '+cooldown+' 回合':'回春散 ×'+s.tonic;
 arena.querySelector('[data-move="heal"]').disabled=!s.tonic||cooldown>0;
 $('autoBattle').textContent='自动 · '+(automatic?'开':'关');$('autoBattle').setAttribute('aria-pressed',String(automatic));
}
function playRound(move){
 if(!s.battle||performance.now()<nextTurn)return;
 const before={...s.battle},wins=s.wins;
 commit(move);
 if(s.battle&&s.battle.turn===before.turn)return;
 nextTurn=performance.now()+720;
 const dmg=s.battle?before.enemy-s.battle.enemy:s.wins>wins?before.enemy:0;
 const loss=s.battle?Math.max(0,before.hp-s.battle.hp):s.wins===wins?before.hp:0;
 if(s.battle)showArena();
 else{
  automatic=false;$('autoBattle').textContent='自动 · 关';
  $('arenaWarn').textContent=s.wins>wins?'胜负已定':'斗法结束';$('arenaLog').textContent=s.journal[0]||'斗法结束';
  $('foeIntent').textContent='';
  if(s.wins>wins){$('foeHP').value=0;$('foeNumbers').textContent='0 / '+before.max;SFX.win()}else{$('heroHP').value=0;$('heroNumbers').textContent='0 / '+hpMax();SFX.lose();SFX.buzz([18,60,18])}
  $('arenaLeave').textContent='返回';
  finishTimer=setTimeout(returnFromBattle,1900)
 }
 if(move==='guard')SFX.guard();else if(move==='heal')SFX.heal();else if(move==='hit')SFX.hit();else if(move==='skill')SFX.skill();
 if(move==='hit'||move==='skill')animateClass(arena,'striking');
 if(move==='guard')animateClass(arena,'warding');
 if(move==='heal')animateClass(arena,'healing');
 if(loss){SFX.hurt();SFX.buzz(16);animateClass(arena,'shaking')}
 SceneEvents.play(s.battle?move:s.wins>wins?'win':'lose','',{center:true,impact:move==='guard'||move==='heal'||!s.battle&&s.wins===wins?'left':'right',short:!!s.battle});
 floatAt('opponent',dmg?'−'+dmg:'',dmg);floatAt('player',loss?'−'+loss:'',loss);
};
arena.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>playRound(b.dataset.move));
$('autoBattle').onclick=()=>{if(!s.battle)return;automatic=!automatic;showArena()};
$('arenaLeave').onclick=()=>{
 if(s.battle)commit('flee');
 returnFromBattle();
};
setInterval(()=>{
 refreshCultivation();
 if(!arena.hidden&&!document.hidden&&!document.querySelector('.field-dialog[open]')&&automatic&&s.battle&&performance.now()>=nextTurn){
  playRound(recommendedMove(s.battle,s.tonic));
 }
},300);

$('resetScroll').onclick=()=>{
 if(!confirm('重开卷一将覆盖本浏览器的当前进度。已导出的存档仍可导入。继续？'))return;
 if(!confirm('确认清除当前卷一角色，从初入仙途开始？'))return;
 s=initial();tab='洞府';save();$('saveDialog').close();showHome();note('卷一已重开。')
};
const sfxBtn=$('sfxToggle');
if(sfxBtn){
 const sync=()=>{sfxBtn.textContent='音效 · '+(SFX.on?'开':'关');sfxBtn.setAttribute('aria-pressed',String(SFX.on))};
 sync();sfxBtn.onclick=()=>{SFX.toggle();sync()}
}
hud();window.addEventListener('resize',()=>{if(!scene.hidden)size()});document.addEventListener('visibilitychange',()=>{if(document.hidden)held=0;else startBridge()});open();if(s.battle)showArena();else showHome()
})();
