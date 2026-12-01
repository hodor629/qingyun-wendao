// The bridge shares the first chapter's cultivation ledger and branching story.
(()=>{
const scene=document.createElement('section');
scene.id='crossing';scene.setAttribute('aria-label','青石桥夜游');
scene.innerHTML='<div id="world"><div id="traveler"><img src="art/walk.webp" alt="自己的角色"></div></div><canvas id="ether"></canvas><div class="bridgeHud"><div><small>云州 · 夜游</small><strong>青石桥</strong><small id="bridgeRank"></small></div><button id="leaveBridge">第一卷手记</button></div><div class="bridgeFoot"><small id="walkHint">点石路行走，点人或地点走近查看</small><div><button id="west" aria-label="向西走">向西</button><button id="east" aria-label="向东走">向东</button></div></div><section id="bridgePanel" hidden></section>';
document.body.append(scene);
const world=$('world'),hero=$('traveler'),panel=$('bridgePanel'),canvas=$('ether'),ctx=canvas.getContext('2d');
const spots=[['沈砚',.223,.465,.115,.708],['白狐',.522,.593,.61,.705],['引气台',.81,.54,.81,.595]];
let pos=.34,y=.71,target=pos,targetY=y,camera=0,ww,hh,dy,raf,last=0,pending=null,sitting=false,held=0,burst=0;
function size(){const w=scene.clientWidth,h=scene.clientHeight;hh=Math.max(h,w/1.5);ww=hh*1.5;dy=(h-hh)*.62;world.style.width=ww+'px';world.style.height=hh+'px';canvas.width=w;canvas.height=h}
function updateRank(){$('bridgeRank').textContent=(s.level?titles[s.level]:'炼气一层')+'　·　修为 '+Math.floor(s.qi)}
function dismiss(){panel.hidden=true;held=0;sitting=false;hero.classList.remove('sitting');hero.firstChild.src='art/walk.webp'}
function show(title,body,options){panel.replaceChildren();let h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=body;panel.append(h,p);for(const [label,fn] of options){let b=document.createElement('button');b.textContent=label;b.onclick=fn;panel.append(b)}panel.hidden=false}
function commit(op){act(op);save();updateRank()}
function character(done){if(!s.origin){show('你从何处来？','沈砚把伞往你这边挪了挪。',Object.keys(origins).map(v=>[v,()=>{commit('origin:'+v);character(done)}]));return}
 if(!s.school){show('你修哪一道？','选定初修方向，桥上的经历将记入人物存档。',Object.keys(schools).map(v=>[v,()=>{commit('school:'+v);done()}]));return}done()}
function meet(){if(!s.route){show('沈砚','“道友，借个火。我这本剑谱，再淋下去只剩个封皮了。”',[...Object.keys(routes).map(v=>[({救助:'替他烘书',查证:'查验旧印',交易:'换半式剑诀'})[v],()=>{commit('route:'+v);meet()}]),['先告辞',dismiss]]);return}show('沈砚',routes[s.route],[['继续游历',dismiss]])}
function fox(){if(s.bridgeFox){show('桥边白狐','它认出了你的脚步，凑过来轻轻蹭了蹭你的衣角。',[['摸摸它，继续走',dismiss]]);return}
 show('桥边白狐','它的爪上扎着一枚细刺。见你走近，它把伤爪藏在尾巴下面。',[['蹲下替它拔刺',()=>{s.bridgeFox=true;s.grass+=2;record('桥边白狐衔来两株药草。');save();show('受赠 · 药草两株','它绕着你转了一圈，从石缝里叼出两株灵草。',[['收好药草',dismiss]])}],['让它歇息',dismiss]])}
function meditate(){sitting=true;hero.classList.add('sitting');hero.firstChild.src='art/lotus.webp';
 show('引气入体','按住吐纳两秒，让灵气汇入丹田。',[['长按吐纳',()=>{}],['起身',dismiss]]);
 let b=panel.querySelector('button');const start=()=>{if(!held){held=performance.now();b.textContent='聚气中…'}};b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);start()};b.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();start()}};b.onpointerup=b.onpointercancel=b.onkeyup=()=>{held=0;b.textContent='长按吐纳'};
 if(s.level<9&&s.qi>=requirement()){let rise=document.createElement('button');rise.textContent='冲击境界';rise.onclick=()=>{let before=s.level;commit('rise');if(before!==s.level){burst=performance.now();show('破境 · '+titles[s.level],'周身灵息贯通，剑光掠过水面。',[['继续吐纳',meditate],['起身',dismiss]])}else panel.querySelector('p').textContent='筑基需要一枚筑基丹，并完成山门选择。'};panel.append(rise)}}
function arrive(i){if(s.battle){show('斗法尚未结束','先回第一卷完成当前斗法。',[['返回斗法',()=>launch('斗法')]]);return}character([meet,fox,meditate][i])}
function go(x,py=.71,i=null){dismiss();target=Math.min(.96,Math.max(.04,x));targetY=py;pending=i;hero.classList.toggle('left',target<pos)}
spots.forEach(([name,x,h,dx,py],i)=>{let b=document.createElement('button');b.className='poi';b.textContent=name;b.style.left=x*100+'%';b.style.top=h*100+'%';b.onclick=e=>{e.stopPropagation();go(dx,py,i)};world.append(b)});
world.onclick=e=>{const x=(e.clientX+camera)/ww;let i=Math.abs(x-.22)<.035?0:Math.abs(x-.52)<.035?1:Math.abs(x-.81)<.06?2:-1;if(i>=0)go(spots[i][3],spots[i][4],i);else go(x)};
$('east').onclick=()=>go(pos+.18);$('west').onclick=()=>go(pos-.18);
function animate(now){if(scene.hidden)return;if(!cultivation.hidden||!arena.hidden||rooms.active()){last=now;raf=requestAnimationFrame(animate);return}let dt=Math.min(.05,(now-last)/1000||0);last=now;
 let d=target-pos,v=targetY-y,len=Math.hypot(d,v*.667),step=Math.min(1,dt*.21/(len||1));pos+=d*step;y+=v*step;
 hero.classList.toggle('moving',len>.002);hero.style.left=pos*100+'%';hero.style.top=y*100+'%';
 camera=Math.max(0,Math.min(ww-scene.clientWidth,pos*ww-scene.clientWidth*.5));world.style.transform='translate('+(-camera)+'px,'+dy+'px)';
 if(len<.002&&pending!==null){let i=pending;pending=null;arrive(i)}
 if(held&&now-held>=1900){held=0;commit('sit');burst=now;meditate();panel.querySelector('p').textContent='一周天已成。修为 '+Math.floor(s.qi)+' / '+qiCap()+'，剑意 '+Math.floor(s.intent)+'。'}
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(sitting&&!matchMedia('(prefers-reduced-motion: reduce)').matches){let x=pos*ww-camera,cy=y*hh+dy-hh*.075,t=now/1000;for(let i=0;i<34;i++){let u=(i/34+t*(held?.65:.19))%1,r=(1-u)*Math.min(160,ww*.15);let a=i*2.4+t+u*4;ctx.fillStyle='rgba(171,255,224,'+(.2+u*.8)+')';ctx.beginPath();ctx.arc(x+Math.cos(a)*r,cy+Math.sin(a)*r*.55,1+u*1.7,0,7);ctx.fill()}let a=t*2;ctx.save();ctx.translate(x+Math.cos(a)*hh*.105,cy+Math.sin(a)*hh*.04);ctx.rotate(Math.sin(a)*.6+.7);ctx.fillStyle='#ddffed';ctx.shadowBlur=8;ctx.shadowColor='#77ffcf';ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(3,5);ctx.lineTo(0,11);ctx.lineTo(-3,5);ctx.fill();ctx.restore()}
 if(burst&&now-burst<950){const u=(now-burst)/950;ctx.strokeStyle='rgba(187,255,222,'+(1-u)+')';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(pos*ww-camera,y*hh+dy,8+u*190,3+u*48,0,0,7);ctx.stroke()}
 raf=requestAnimationFrame(animate)}
function open(){scene.hidden=false;size();last=0;updateRank();cancelAnimationFrame(raf);raf=requestAnimationFrame(animate)}
const modes=['委托','探山','斗法','百艺','丹器','故人','宗门','修行'];
const symbols=['帖','山','剑','渔','炉','缘','宗','道'];
const dock=document.createElement('div');dock.id='hubDock';dock.setAttribute('aria-label','玩法入口');scene.append(dock);
modes.forEach((m,i)=>{let b=document.createElement('button');b.innerHTML='<i>'+symbols[i]+'</i>'+m;b.onclick=()=>launch(m);dock.append(b)});
const guide=document.createElement('button');guide.id='hubGuide';scene.append(guide);
const drawer=document.createElement('section');drawer.id='hubDrawer';drawer.hidden=true;drawer.innerHTML='<div class="drawerHead"><h2></h2><button aria-label="收起玩法">收起</button></div><div id="hubBody"></div>';scene.append(drawer);
const body=$('hubBody');let mode='',fish=null,clue='';
const rooms=makeRooms(scene,(key,index)=>{
 drawer.hidden=false;showHub();
 if(!s.school)return;
 const sections=[...body.querySelectorAll('article')];
 const targets={'委托':[0,Math.max(0,jobs.findIndex(j=>j.id===extra().job))],'探山':[0,0],'斗法':[0,1],'百艺':[0,1],'丹器':[0,1],'故人':[0,sections.length-1],'宗门':[0,sections.length-1],'修行':[0,2]};
 const target=sections[targets[key][index]];if(target){body.scrollTop+=target.getBoundingClientRect().top-body.getBoundingClientRect().top;(key==='修行'&&index===1?body.querySelector('[data-act=mind]'):target.querySelector('button'))?.focus({preventScroll:true})}
},showHome);
const jobs=[
 {id:'catch',name:'渔家晚炊',desc:'在河边钓到一条银鳞鱼，交给炊烟巷的婆婆。',dest:'百艺',need:()=>extra().fish>=1,pay:()=>extra().fish--,reward:12},
 {id:'mine',name:'旧渡口修缆',desc:'交付两份矿砂，帮船工修好渡船的铁环。',dest:'百艺',need:()=>s.ore>=2,pay:()=>s.ore-=2,reward:14},
 {id:'hunt',name:'石岭除患',desc:'接单后赢一场斗法，让商队安心过山。',dest:'斗法',need:()=>s.wins>extra().base,pay:()=>{},reward:18},
 {id:'maps',name:'山神旧藏',desc:'接单后在百艺中解开一次三站寻宝。',dest:'百艺',need:()=>extra().finds>extra().base,pay:()=>{},reward:25}
];
function extra(){
 if(!s.bridgeHub||typeof s.bridgeHub!=='object')s.bridgeHub={};
 const h=s.bridgeHub;
 for(const k of ['fish','base','finds','done','chain','trail','seam'])if(!Number.isSafeInteger(h[k])||h[k]<0)h[k]=0;
 if(!jobs.some(j=>j.id===h.job))h.job='';
 return h
}
function hint(){
 const h=extra(),job=jobs.find(j=>j.id===h.job);
 if(s.battle)return ['斗法','战斗中 · 继续出招'];
 if(job)return [job.need()?'委托':job.dest,job.name+' · '+(job.need()?'回去交差':job.dest==='百艺'?'前往百艺':'前往斗法')];
 if(!s.route)return ['故人','桥头借火 · 去见沈砚'];
 if(!s.visits||s.trek)return ['探山','云雾山寻药 · '+(s.trek?'继续探索':'上山')];
 if(!s.letter)return ['故人','月下之约 · 拆开来信'];
 if(!s.sect)return ['宗门','青岚山门 · 选择去向'];
 if(s.level===9&&s.ruins<4)return ['探山','沈砚来信 · 探查沉星古墟'];
 return ['委托','镇上有活 · 查看悬赏']
}
function hud(){const [m,t]=hint();guide.textContent=t+' ›';guide.onclick=()=>launch(m);updateRank();[...dock.children].forEach((b,i)=>b.classList.toggle('picked',rooms.active()===modes[i]))}
function hideDrawer(){drawer.hidden=true;fish=null;clue='';hud()}
drawer.querySelector('button').onclick=()=>{hideDrawer();note('点场景地标继续，也可回洞府。')};
function launch(m){if(s.battle){showArena();return}clearTimeout(finishTimer);automatic=false;arena.hidden=true;cultivation.hidden=true;pending=null;target=pos;targetY=y;dismiss();mode=s.battle?'斗法':m;drawer.hidden=false;fish=null;clue='';body.scrollTop=0;showHub()}
const hb=(text,id)=>'<button data-hub="'+id+'">'+text+'</button>';
function jobPage(){const h=extra();return '<p>每次可接一桩，交差后获得灵石和等量修为。已完成 '+h.done+' 桩。</p>'+jobs.map(j=>{
 const active=h.job===j.id;let buttons=active?(j.need()?hb('交差领奖','claim'):hb('去'+j.dest,'nav:'+j.dest))+hb('放弃','drop'):h.job?'':hb('接下委托','accept:'+j.id);
 return row(j.name+(active?' · 已接':''),j.desc+' 酬金 '+j.reward+' 灵石。',buttons)}).join('')}
const marks=['柳根','石龛','渡口'];
const trails=[['柳根','渡口','石龛'],['石龛','柳根','渡口'],['渡口','石龛','柳根']];
const riddles={柳根:'细叶垂水，盘根抱石',石龛:'青石三尺，藏灯避雨',渡口:'旧绳系舟，木桩留痕'};
function arts(){const h=extra(),path=trails[h.finds%3];return row('月下垂钓 · 银鳞鱼 '+h.fish,fish?'盯住浮标，见到「咬钩」再收线。':'抛竿后等鱼咬钩。银鳞鱼可卖给鱼贩，也能交委托。',fish?hb('浮标轻晃…','reel'):hb('抛竿','cast')+(h.fish?hb('卖鱼 · 5 灵石','sellfish'):''))+row('听石辨矿','岩面有三道纹路。敲'+['带银点的细脉','渗青光的裂纹','回声清亮的石层'][h.seam%3]+'可得两份矿砂。', ['银点','青纹','清音'].map((n,i)=>hb(n,'dig:'+i)).join(''))+row('残图寻宝 · 第 '+(h.trail%3+1)+' 站','残图上写着「'+riddles[path[h.trail%3]]+'」。找对三处藏印可开宝匣，得矿砂、药草和灵石。',marks.map(n=>hb(n,'trail:'+n)).join(''))+'<p role="status">'+escapeText(clue)+'</p>'}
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
function showHub(){
 let html='';
 if(!s.school)html=setup();
 else if(s.battle){mode='斗法';html=battleView()}
 else switch(mode){
 case '委托':html=jobPage();break;
 case '探山':html=mountain()+(s.level===9&&!s.trek?ruinsPage():'');break;
 case '斗法':html=row('青石岭 · 石猿','留意第三回合的重击，护身或用神通化解。',action('挑战石猿','ape'))+row('镇妖塔 · 第 '+(s.tower+1)+' 层','战力 '+rating()+' / '+towerGate()+'。提升武器和心法可挑战更高层。',action('进入镇妖塔','tower'))+(s.sect?row('论剑台','与同门或散修切磋。',action('赴约','duel')):'');break;
 case '百艺':html=arts();break;
 case '丹器':html=row('丹炉','药草 '+Math.floor(s.grass)+' · 月露草 '+s.moon+'。回春散消耗两株药草，筑基丹需要三株药草和一株月露草。',action('炼回春散','tonic')+action('炼筑基丹','brew'))+row('兵器 · '+s.weapon+' 阶','淬炼需 2 矿砂和 '+forgePrice()+' 灵石，提升每招伤害。',action('淬炼兵器','forge'));break;
 case '故人':html=(s.level===9?row('卷末来信 · 沉星古墟','沈砚说，古墟的封印松了。你的卷一角色可以继续闯塔、养灵狐，也可从行囊导出存档留待下一卷。',hb('前往沉星古墟','nav:探山')):'')+people()+ (s.pet?row('寒潭灵狐 · 亲密 '+s.foxBond+'/5','喂食后亲密提升，增加伤害。亲密达到 2 可设为援护，每场减轻一次重击。',hb('喂两株药草','feed')+hb(s.foxGuard?'切换为随行':'切换为援护','foxguard')):'');break;
 case '宗门':html=sect();break;
 default:html=home().replace('<div id="live"></div>','<p>修为 '+Math.floor(s.qi)+' / '+requirement()+'</p>')+row('剑意参悟','消耗 12 剑意提升一阶心法。现有 '+Math.floor(s.intent)+' 剑意。',hb('消耗剑意参悟','intent'))+hb('回洞府吐纳','dais');
 }
 rooms.enter(mode);scene.classList.add('insideRoom');drawer.querySelector('h2').textContent=s.school?mode:'入世 · 选择角色';body.innerHTML=html;hud()
}
function handleHub(id){const [op,v]=id.split(':'),h=extra(),j=jobs.find(j=>j.id===h.job);
 switch(op){
 case 'nav':launch(v);return;
 case 'accept':if(!j&&jobs.some(e=>e.id===v)){h.job=v;h.base=v==='hunt'?s.wins:h.finds}break;
 case 'drop':h.job='';break;
 case 'claim':if(j&&j.need()){j.pay();h.done++;h.job='';s.coin+=j.reward;s.qi+=j.reward;record(j.name+'已交差，灵石与修为各 +'+j.reward)}break;
 case 'cast':fish={start:Date.now()+900+Math.random()*1500};clue='水面泛起一圈涟漪。';break;
 case 'reel':if(fish){const elapsed=Date.now()-fish.start;fish=null;if(elapsed>=0&&elapsed<=2200){h.fish++;s.qi+=3;clue='钓到一条银鳞鱼，修为 +3。'}else clue=elapsed<0?'提早了，鱼受惊游走。':'鱼已脱钩，再抛一竿。'}break;
 case 'sellfish':if(h.fish){h.fish--;s.coin+=5;clue='鱼贩付了 5 灵石。'}break;
 case 'dig':if(+v===h.seam%3){s.ore+=2;h.seam++;clue='沿着矿脉敲下两块矿砂。'}else clue='这一处是空石，再细看纹路。';break;
 case 'trail':if(v===trails[h.finds%3][h.trail%3]){h.trail++;clue='找到了藏印，再看下一句。';if(h.trail===3){h.trail=0;h.finds++;s.ore+=2;s.grass+=3;s.coin+=6;clue='宝匣开启！得 6 灵石、2 矿砂、3 药草。'}}else clue='这里没有藏印，试试另一个地方。';break;
 case 'intent':if(spend({intent:12})){s.mind++;record('凝剑意参悟，心法提升一阶。')}break;
 case 'feed':if(s.pet&&s.foxBond<5&&spend({grass:2})){s.foxBond++;record('灵狐叼住药草，亲密 +1。')}break;
 case 'foxguard':if(s.pet&&s.foxBond>=2){s.foxGuard=!s.foxGuard;note(s.foxGuard?'灵狐已准备援护。':'灵狐改为随行。')}else note('灵狐亲密达到 2 后可以援护。');break;
 case 'ruinStart':if(s.level===9&&!s.ruins){s.ruins=1;record('依照沈砚的来信，终于找到封门石。')}break;
 case 'ruin':{
  const step=ruinSteps[s.ruins-1];if(s.level!==9||!step)break;
  if(s.ruins<3&&Number(v)!==step[3]){note('石纹没有响应，再看看线索。');break}
  s.ruins++;
  if(s.ruins===4){s.coin+=20;s.intent+=Number(v)===1?8:3;record('取得古墟地图，获 20 灵石与剑意。此行已记入存档。')}
  else note('机关已解，沿石阶继续。');
  break
 }
 case 'dais':showHome();return
 }
 save();showHub()
}
body.onclick=e=>{let b=e.target.closest('button');if(!b)return;e.stopPropagation();if(b.dataset.hub)return handleHub(b.dataset.hub);if(b.dataset.act){const op=b.dataset.act;const wasBattle=!!s.battle;commit(op);if(op==='people')mode='故人';if(s.battle){nextTurn=0;showArena();return}if(wasBattle&&!s.battle&&s.trek)mode='探山';showHub()}};
$('bag').addEventListener('close',()=>{if(s.battle)showArena();else if(!arena.hidden)showHome();else if(!drawer.hidden)showHub();else {hud();refreshCultivation()}});
setInterval(()=>{if(scene.hidden||document.hidden)return;hud();scene.classList.toggle('lineCast',!!fish);if(!fish)scene.classList.remove('bite');if(fish){const age=Date.now()-fish.start;scene.classList.toggle('bite',age>=0);if(age>2200){fish=null;clue='鱼脱钩了，可以再抛一竿。';showHub()}else if(age>=0){const b=body.querySelector('[data-hub="reel"]');if(b)b.textContent='咬钩！收线'}}},160);
$('leaveBridge').textContent='行囊存档';$('leaveBridge').onclick=()=>$('archive').click();
scene.addEventListener('click',e=>{if(!drawer.hidden&&world.contains(e.target))hideDrawer()},true);

const cultivation=document.createElement('section');
cultivation.id='cultivation';
cultivation.hidden=true;
cultivation.innerHTML='<div class="cult-heading"><small>青云问道</small><h1>松风洞府</h1><p id="cultRealm"></p></div><button id="cultBag">行囊</button><button id="cultBridge">游青石桥</button><div class="cult-avatar"><div class="aura"></div><img src="art/lotus.webp" alt="盘坐修炼中的道友"><span class="orbit"></span></div><div class="cult-controls"><div class="cult-meter"><span id="cultQi"></span><progress id="cultProgress" max="1"></progress></div><div><button id="cultSit">引气吐纳</button><button id="cultRise">突破境界</button></div><button id="cultGoal"></button></div>';
scene.append(cultivation);
const arena=document.createElement('section');
arena.id='animatedBattle';
arena.hidden=true;
arena.innerHTML='<div class="arenaTop"><small>云州 · 斗法</small><h1 id="foeName"></h1><p id="arenaWarn"></p></div><div class="fighters"><div class="fighter player"><div class="hpLabel"><strong id="heroName"></strong><span id="heroNumbers"></span><progress id="heroHP"></progress></div><img src="art/duelist.webp" alt="我方修士"><b id="heroLoss"></b></div><div class="fighter opponent"><div class="hpLabel"><strong id="opponentName"></strong><span id="foeNumbers"></span><progress id="foeHP"></progress></div><img id="foeArt" src="art/guardian.webp" alt=""><b id="foeLoss"></b></div><div class="slash"></div></div><div class="arenaControls"><p id="arenaLog" role="status"></p><div class="arenaMoves"><button data-move="hit">普攻</button><button data-move="skill">神通</button><button data-move="guard">护身</button><button data-move="heal">回春散</button><button id="autoBattle">自动 · 关</button><button id="arenaLeave">撤离</button></div></div>';
scene.append(arena);
let automatic=false,nextTurn=0,finishTimer=0;
function refreshCultivation(){
 if(cultivation.hidden)return;
 $('cultRealm').textContent=s.school?(s.level?titles[s.level]:'炼气一层')+' · '+s.school:'初入仙途';
 $('cultQi').textContent=s.school?'修为 '+Math.floor(s.qi)+' / '+qiCap()+' · 剑意 '+Math.floor(s.intent)+(s.injured?' · 受伤':''):'选择出身与初修方向';
 $('cultProgress').value=s.school?Math.min(1,s.qi/qiCap()):0;
 $('cultRise').disabled=!s.school||s.level===9||s.qi<requirement();
 $('cultSit').textContent=s.school?'引气吐纳':'踏上仙途';
 const [dest,label]=hint();$('cultGoal').textContent=label;$('cultGoal').onclick=()=>launch(dest)
}
function showHome(){
 clearTimeout(finishTimer);automatic=false;arena.hidden=true;rooms.exit();scene.classList.remove('insideRoom');hideDrawer();dismiss();cultivation.hidden=false;refreshCultivation()
}
function animateClass(element,name){
 element.classList.remove(name);void element.offsetWidth;element.classList.add(name)
}
$('cultBag').onclick=()=>$('archive').click();
$('cultBridge').onclick=()=>{cultivation.hidden=true};
$('cultSit').onclick=()=>{
 if(!s.school){launch('修行');return}
 commit('sit');refreshCultivation();animateClass(cultivation,'channeling')
};
$('cultRise').onclick=()=>{const before=s.level;commit('rise');refreshCultivation();if(s.level>before)animateClass(cultivation,'ascend')};
function showArena(){
 clearTimeout(finishTimer);rooms.exit();drawer.hidden=true;cultivation.hidden=true;arena.hidden=false;scene.classList.remove('insideRoom');
 const b=s.battle;if(!b)return;
 $('foeName').textContent=b.name;$('foeArt').alt=b.name;$('foeArt').src=b.name==='试剑'?'art/duelist.webp':'art/guardian.webp';
 $('heroHP').max=hpMax();$('heroHP').value=b.hp;
 $('heroName').textContent='你 · '+s.school;$('opponentName').textContent=b.name;
 $('heroNumbers').textContent=b.hp+' / '+hpMax();$('foeNumbers').textContent=b.enemy+' / '+b.max;
 $('heroHP').setAttribute('aria-label','己方气血 '+b.hp);
 $('foeHP').max=b.max;$('foeHP').value=b.enemy;$('foeHP').setAttribute('aria-label','敌方气血 '+b.enemy);
 $('arenaWarn').textContent=battleHint(b.turn);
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
  if(s.wins>wins){$('foeHP').value=0;$('foeNumbers').textContent='0 / '+before.max}else{$('heroHP').value=0;$('heroNumbers').textContent='0 / '+hpMax()}
  finishTimer=setTimeout(()=>launch(s.trek?'探山':'斗法'),1900)
 }
 if(move==='hit'||move==='skill')animateClass(arena,'striking');
 if(move==='guard')animateClass(arena,'warding');
 if(move==='heal')animateClass(arena,'healing');
 $('foeLoss').textContent=dmg?'−'+dmg:'';$('heroLoss').textContent=loss?'−'+loss:'';
};
arena.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>playRound(b.dataset.move));
$('autoBattle').onclick=()=>{if(!s.battle)return;automatic=!automatic;showArena()};
$('arenaLeave').onclick=()=>{if(!s.battle){launch(s.trek?'探山':'斗法');return}commit('flee');launch(s.trek?'探山':'斗法')};
setInterval(()=>{
 refreshCultivation();
 if(!arena.hidden&&!document.hidden&&automatic&&s.battle&&performance.now()>=nextTurn){
  const b=s.battle,heavy=battleHeavy(b.turn);
  playRound(heavy&&!(b.charge&&s.school!=='剑修')&&b.enemy>attackPower()?'guard':b.hp<=hpMax()*.38&&s.tonic&&(b.healAt||0)<=b.turn&&!heavy?'heal':b.charge?'skill':'hit')
 }
},300);

$('resetScroll').onclick=()=>{
 if(!confirm('重开卷一将覆盖本浏览器的当前进度。已导出的存档仍可导入。继续？'))return;
 if(!confirm('确认清除当前卷一角色，从初入仙途开始？'))return;
 s=initial();tab='洞府';save();$('bag').close();showHome();note('卷一已重开。')
};
hud();window.addEventListener('resize',()=>{if(!scene.hidden)size()});document.addEventListener('visibilitychange',()=>{if(document.hidden)held=0});open();if(s.battle)showArena();else showHome()
})();
