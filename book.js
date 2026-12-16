'use strict';
const $ = id => document.getElementById(id);
const SAVE = 'qingyun-first-scroll-1';
const origins = {郎中:'识药：进山采药额外获得一株药草。',猎户:'追踪：青石岭斗法时，先发现敌人的弱点。',铁匠:'识器：淬炼兵器少耗两枚灵石。'};
const schools = {剑修:'破锋',法修:'缚水',体修:'铁衣'};
const towerCharms = {
 flame:{name:'锋芒', detail:'首回合出招时额外造成 8 点伤害。'},
 water:{name:'回澜', detail:'神通额外造成 3 点伤害。'},
 stone:{name:'磐石', detail:'前两回合各减免至多 5 点伤害。'}
};
const towerRecipeFloor = 3;
const routes = {救助:'你用真火烘干残页。沈砚记下你的名字，约你月下再见。',查证:'你帮沈砚查出剑谱上的旧印。药师陆微认出了印主，请你入山取证。',交易:'你用干粮换下半式剑诀。沈砚说，另一半得凭真本事来赢。'};
const titles = ['初入青山','炼气二层','炼气三层','炼气四层','炼气五层','炼气六层','炼气七层','炼气八层','炼气九层','筑基初成','筑基中期','筑基后期','结丹初期'];
function initial(){return {version:3,world:restoreWorld(),foundation:restoreFoundation(null,0),injured:false,intent:0,foxBond:0,foxGuard:false,bridgeFox:false,bridgeHub:{},marketStory:restoreMarketStory(),ruins:0,origin:'',school:'',route:'',letter:false,sect:'',level:0,qi:0,coin:12,grass:2,ore:0,moon:0,pills:0,ward:0,towerCharm:'',tonic:1,weapon:0,mind:0,farm:0,pet:false,wins:0,tower:0,work:'吐纳',stamp:Date.now(),journal:[],battle:null,trek:0,visits:0}}
function migrate(raw){
 if(!raw||![1,2,3].includes(raw.version))return null;
 const result=initial();
 const limits={level:12,weapon:60,mind:60,farm:60,trek:2,tower:150,coin:1e7,qi:1e9,intent:1e7,foxBond:5,ruins:4,stamp:Date.now()};
 const fractional=new Set(['grass','ore','qi','intent']);
 const choices={origin:['',...Object.keys(origins)],school:['',...Object.keys(schools)],route:['',...Object.keys(routes)],sect:['','青岚宗','散修'],towerCharm:['',...Object.keys(towerCharms)],work:['吐纳','采药','采矿']};
 for(const [k,value] of Object.entries(result)){
  if(k==='version'||!(k in raw))continue;
  const v=raw[k];
  if(typeof value==='number'&&Number.isFinite(v)){
   const n=Math.max(0,Math.min(limits[k]??1e6,v));result[k]=fractional.has(k)?n:Math.floor(n)
  }else if(typeof value==='boolean'&&typeof v==='boolean')result[k]=v;
  else if(choices[k]?.includes(v))result[k]=v;
 }
 if(!('level' in raw)||!Number.isInteger(raw.level)||raw.level<0||raw.level>12)return null;
 result.journal=Array.isArray(raw.journal)?raw.journal.filter(x=>typeof x==='string').slice(0,30).map(x=>x.slice(0,300)):[];
 const hub=raw.bridgeHub;
 if(hub&&typeof hub==='object'){
  for(const [k,max] of Object.entries({base:1e6,finds:1e5,done:1e5,trail:2,seam:1e6,redeemed:1e5}))if(Number.isSafeInteger(hub[k]))result.bridgeHub[k]=Math.max(0,Math.min(max,hub[k]));
  const oldSilver = raw.version < 3 && Number.isSafeInteger(hub.fish) ? Math.max(0, Math.min(1e5, hub.fish)) : 0;
  const fishBag = result.bridgeHub.fishBag = {};
  const fishRecord = result.bridgeHub.fishRecord = {};
  for (const {id} of fishSpecies) {
   const stock = hub.fishBag?.[id];
   const known = hub.fishRecord?.[id];
   const quantity = Number.isSafeInteger(stock) ? Math.max(0, Math.min(1e5, stock)) : id === 'silver' ? oldSilver : 0;
   const caught = Number.isSafeInteger(known) ? Math.max(0, Math.min(1e9, known)) : 0;
   if (quantity) fishBag[id] = quantity;
   const discoveries = raw.version < 3 ? Math.max(caught, quantity) : caught;
   if (discoveries) fishRecord[id] = discoveries;
  }
  if(bountyById.has(hub.job))result.bridgeHub.job=hub.job;
  const board=restoreBountyBoard(hub.bountyBoard);
  if(board)result.bridgeHub.bountyBoard=board;
 }
 const battle=raw.battle;
 if(result.school&&battle&&['山狼','石猿','试剑','塔灵'].includes(battle.name)&&
 ['hp','enemy','max','turn','charge'].every(k=>Number.isSafeInteger(battle[k])&&battle[k]>=0&&battle[k]<1e5)&&battle.hp&&battle.enemy&&battle.enemy<=battle.max){
  const {name,hp,enemy,max,turn,charge}=battle;
  result.battle={name,hp,enemy,max,turn,charge:charge?1:0,healAt:Number.isSafeInteger(battle.healAt)?Math.max(0,Math.min(turn+3,battle.healAt)):0,foxUsed:battle.foxUsed===true,log:typeof battle.log==='string'?battle.log.slice(0,220):'斗法继续'};
  if(name==='塔灵'){
   result.battle.charm=Object.hasOwn(towerCharms,battle.charm)?battle.charm:'';
   result.battle.ward=battle.ward===true;
  }
  const place=battle.returnTo;
  if(place&&['探山','斗法','宗门'].includes(place.mode)&&['trail','ridge','tower','arena','ape','gate'].includes(place.page)){
   result.battle.returnTo={mode:place.mode,page:place.page,scroll:Number.isFinite(place.scroll)?Math.max(0,Math.min(3000,place.scroll)):0};
  }
 }
 result.world=restoreWorld(raw.world);
 result.foundation=restoreFoundation(raw.foundation,result.level);
 result.marketStory=restoreMarketStory(raw.marketStory);
 capQi(result);
 return result
}
let s=initial(),tab='洞府',msgTimer,storeFailure=false;
try{const raw=localStorage.getItem(SAVE);if(raw)s=migrate(JSON.parse(raw))||s}catch{}
function save(){capQi(s);try{localStorage.setItem(SAVE,JSON.stringify(s))}catch{if(!storeFailure){storeFailure=true;note('浏览器无法保存，请打开存档页面导出。')}}}
function note(t){$('notice').textContent=t;clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('notice').textContent='',3400)}
function record(t){s.journal.unshift(t);s.journal=s.journal.slice(0,30);note(t)}
function requirement(state=s){return state.level<9?20+10*state.level:120+60*(state.level-9)}
function breakthroughChecks(state=s){
 if(state.level===12)return [];
 if(!state.school)return [{label:'修行流派',met:false,detail:'先选择出身，再选择剑修、法修或体修。',target:['修行','meditate','选择流派']}];
 const required=requirement(state), missing=Math.max(0,Math.ceil(required-state.qi));
 const checks=[{label:'修为',met:missing===0,detail:Math.floor(state.qi)+' / '+required+(missing?'，还差 '+missing+' 点。到修行点击「凝神吐纳」。':''),
  target:['修行','meditate','去吐纳']}];
 if(state.level===8){
  checks.push({label:'寒潭草',met:!!state.foundation?.source,detail:state.foundation?.source?'已备一株。':'冲关需另备 1 株。可循紫纹鳗的线索采药、向沈砚借药，或用两尾同种灵鱼换药。',target:['故人','shop','去坊市选取药路线']});
  const ready=state.grass>=3&&state.moon>=1;
  const materials=(state.grass<3?'还差 '+Math.ceil(3-state.grass)+' 药草。':'')+(state.moon<1?'还差 '+(1-state.moon)+' 月露草。':'');
  const herb=state.moon<1?'先去探山，在寒潭采月露草。':state.grass<3?'先去探山，循溪采药。':'材料已齐，可开始炼丹。';
  checks.push({label:'筑基丹',met:state.pills>=1,detail:state.pills>=1?'已备 '+state.pills+' 枚。':
   '需要 1 枚。丹方需要 3 药草和 1 月露草，当前有 '+Math.floor(state.grass)+' 药草、'+state.moon+' 月露草。'+materials+herb,
   target:ready?['丹器','kiln','去炼筑基丹']:['探山','trail','去采药']});
  const next=state.letter?['宗门','gate','去选择宗门']:
   state.route&&!state.visits?['探山','trail','去云雾山寻药']:
   ['故人','story',state.route?'去拆来信':'去见沈砚'];
  const routeDetail=state.letter?'在宗门选择拜入青岚宗或成为散修，任选其一。':
   !state.route?'先去故人见沈砚，再完成云雾山寻药并拆信。':
   !state.visits?'先完成一次云雾山寻药，再去故人拆信。':'先去故人拆开沈砚的来信，然后到宗门选择。';
  checks.push({label:'宗门去向',met:!!state.sect,detail:state.sect?'已选 '+state.sect+'。':routeDetail,target:next});
 }
 if(state.level>=9)checks.push(...worldChecks(state));
 return checks;
}
function breakthroughBlocker(state=s){
 if(state.level===12)return '已达结丹初期，可继续探索云州。';
 const unmet=breakthroughChecks(state).filter(check=>!check.met);
 return unmet.length?'待完成：'+unmet.map(check=>check.label).join('、')+'。点击突破查看步骤。':'';
}
function qiCap(state=s){return Math.floor(1.5*requirement(state))}
function capQi(state){const over=Math.max(0,state.qi-qiCap(state));if(over){state.intent+=over/10;state.qi=qiCap(state)}}
function hpMax(){return 55+s.level*6+Math.max(0,s.level-9)*10+(s.school==='体修'?20:0)}
function attackPower(){return 6+(s.world.owners[2]===3?6:0)+s.weapon*3+s.level+Math.max(0,s.level-9)*3+(s.letter&&s.route==='救助'?3:0)+(s.pet?2+s.foxBond:0)}
function rating(){return attackPower()*3+hpMax()+s.mind*4}
const foes={山狼:{hp:22,hit:8},石猿:{hp:50,hit:13},试剑:{hp:44,hit:12},塔灵:{hp:n=>30+n*10,hit:n=>9+n*2}};
function foeHp(name,tower=s.tower){const f=foes[name];return typeof f.hp==='function'?f.hp(tower):f.hp}
function foeHit(name,tower=s.tower){const f=foes[name];return typeof f.hit==='function'?f.hit(tower):f.hit}
function battleHeavy(turn){return (turn+1)%3===0}

function towerCharmAvailable(){return s.tower>0&&s.tower%3===0}
function bountyCredit(){return Math.max(0,(s.bridgeHub.done||0)-(s.bridgeHub.redeemed||0))}
function battleState(name,tower=s.tower,ward=false){
 const enemy=foeHp(name,tower);
 return {name,max:enemy,enemy,hp:hpMax(),healAt:0,foxUsed:false,turn:0,charge:1,ward:name==='塔灵'&&ward,charm:name==='塔灵'&&tower===s.tower&&towerCharmAvailable()?s.towerCharm:'',log:'敌人已入场。'};
}

function attackDamage(battle){
 return attackPower()+(!battle.turn&&s.world.people[1].favor==='help'?5:0)+(!battle.turn&&s.route==='交易'&&s.letter?8:0)+(!battle.turn&&s.origin==='猎户'?4:0)+(!battle.turn&&battle.charm==='flame'?8:0);
}

function battleExchange(battle,move,tower=s.tower){
 const heavy=battleHeavy(battle.turn);
 let damage=attackDamage(battle), incoming=foeHit(battle.name,tower)*(heavy?2:1);
 if(move==='skill'){
  damage+=s.mind+3+(battle.charm==='water'?3:0);
  if(s.school==='剑修')damage+=heavy?16:7;
  if(s.school==='法修')incoming=0;
  if(s.school==='体修'){damage+=Math.ceil(incoming/2);incoming=2}
 }
 if(move==='guard'){damage=Math.ceil(damage/2);incoming=Math.ceil(incoming*.45)}
 if(move==='heal')damage=0;
 const enemy=Math.max(0,battle.enemy-damage);
 const foxAid=enemy>0&&s.pet&&s.foxGuard&&s.foxBond>=2&&heavy&&incoming>0&&!battle.foxUsed;
 if(foxAid)incoming=Math.ceil(incoming*.55);
 if(!enemy)incoming=0;
 if(battle.charm==='stone'&&battle.turn<2)incoming=Math.max(0,incoming-5);
 const wardUsed=heavy&&incoming>0&&battle.ward===true;
 if(wardUsed)incoming=Math.max(0,incoming-12);
 const hp=move==='heal'?Math.min(hpMax(),battle.hp+24):battle.hp;
 return {damage,incoming,foxAid,wardUsed,health:Math.max(0,hp-incoming),enemy};
}

function applyBattleRound(battle,move,result){
 battle.hp=result.health;
 battle.enemy=result.enemy;
 battle.charge=move==='skill'?0:1;
 if(move==='heal')battle.healAt=battle.turn+4;
 if(result.foxAid)battle.foxUsed=true;
 if(result.wardUsed)battle.ward=false;
 battle.turn++;
}

function canHeal(battle,tonic){return tonic>=1&&battle.healAt<=battle.turn}
function recommendedMove(battle,tonic,tower=s.tower){
 if(battle.enemy<=attackDamage(battle))return 'hit';
 if(battle.charge&&battleExchange(battle,'skill',tower).enemy===0)return 'skill';
 if(battleHeavy(battle.turn))return battle.charge&&s.school!=='剑修'?'skill':'guard';
 if(battle.hp<=hpMax()*.45&&canHeal(battle,tonic))return 'heal';
 // Keep the defensive arts charged for the coming heavy attack.
 if(battleHeavy(battle.turn+1)&&s.school!=='剑修')return 'hit';
 return battle.charge?'skill':'hit';
}

function battleAdvice(battle){
 if(!battleHeavy(battle.turn)){
  return battleHeavy(battle.turn+1)?'敌人正在蓄力，下回合重击。':'';
 }
 if(battle.enemy<=attackDamage(battle))return '重击来袭 · 普攻可先击倒对手。';
 if(battle.charge&&battleExchange(battle,'skill').enemy===0)return '重击来袭 · 神通可先击倒对手。';
 if(battle.charge&&s.school==='法修')return '重击来袭 · 缚水可封住攻击。';
 if(battle.charge&&s.school==='体修')return '重击来袭 · 铁衣可降低承伤并反震。';
 if(battle.charge&&s.school==='剑修')return '重击来袭 · 护身可减伤。破锋伤害更高，仍会承受反击。';
 return '重击来袭 · 护身可减伤并恢复神通。';
}

function forecast(name,tower=s.tower,ward=false){
 const battle=battleState(name,tower,ward);
 let tonic=s.tonic,intake=0;
 while(battle.enemy>0&&battle.hp>0&&battle.turn<40){
  const move=recommendedMove(battle,tonic,tower);
  if(move==='heal')tonic--;
  const result=battleExchange(battle,move,tower);
  intake+=result.incoming;
  applyBattleRound(battle,move,result);
 }
 return {hp:battle.max,rounds:battle.turn,intake,win:battle.hp>0&&battle.enemy===0};
}
function forgePrice(){return 6+(s.world.owners[2]===3?6:0)+s.weapon*4-(s.origin==='铁匠'?2:0)}
function mindPrice(){return 10+s.mind*5}
function train(){const amount=(4+s.mind)*(s.injured?.7:1),hurt=s.injured;s.injured=false;s.qi+=amount;capQi(s);note((hurt?'带伤吐纳':'凝神吐纳')+' · 获得 '+Number(amount.toFixed(1))+' 修行值（溢出转剑意）');return amount}

function accrue(){let seconds=Math.floor(Math.max(0,Date.now()-s.stamp)/1000);if(!seconds)return;let dt=Math.min(seconds,28800);s.stamp+=seconds*1000;if(!s.school)return;
 s.qi+=dt*(s.work==='吐纳'?1+s.mind*.4+s.farm*.35:.35);capQi(s);
 if(s.work==='采药')s.grass+=dt*(1+s.farm*.25)/45;if(s.work==='采矿')s.ore+=dt/55}
const escapeText=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const action=(label,id,primary=false)=>'<button class="'+(primary?'primary':'')+'" data-act="'+id+'">'+label+'</button>';
const row=(title,desc,buttons)=>'<article><h3>'+title+'</h3><p>'+desc+'</p><div class="actions">'+buttons+'</div></article>';
function people(){
 if(!s.route)return '<div class="dialogue-sheet"><div class="speaker">'+entranceIcon('story')+'<h2>沈砚</h2></div><blockquote>道友，借个火。再湿一会儿，我这一脉就只剩剑柄了。</blockquote><div class="actions">'+
  action('替他烘书','route:救助',true)+action('查验旧印','route:查证')+action('用干粮换剑招','route:交易')+'</div></div>';
 const sceneText={救助:'沈砚愿意与你同行。他会指点你的剑路，每次攻击额外造成 3 点伤害。',查证:'陆微已把药方交给你。她会以三枚灵石的价格收购每株药草。',交易:'你已记全两式残剑。斗法时第一招威力更强。'};
 const letter=s.letter?sceneText[s.route]:s.visits?'一封带着松香的信已经送到。':'去云雾山完成一次寻药，回来再续前缘。';
 const control=s.letter&&s.route==='查证'?action('出售药草 · 3 石','sell'):!s.letter&&s.visits?action('拆开来信','letter',true):'';
 return '<div class="dialogue-sheet"><div class="speaker">'+entranceIcon('story')+'<h2>你与沈砚</h2></div><blockquote>'+routes[s.route]+'</blockquote></div>'+
  '<article class="story-letter">'+entranceIcon('letter')+'<h2>'+(s.letter?'江湖故交':'月下之约')+'</h2><p>'+letter+'</p>'+control+'</article>';
}
function pharmacy(){
 const price=s.letter&&s.route==='查证'?3:2;
 const wares=[
  ['药草',1,'卖一株药草','sell','收入 '+price+' 灵石'],
  ['矿砂',2,'买矿','buyore','3 灵石'],
  ['月露草',3,'买月露草','buymoon','18 灵石']
 ];
 return '<p class="shop-balance">可用 <strong>'+s.coin+'</strong> 灵石</p><ul class="merchant-stock">'+wares.map(([name,index,label,id,cost])=>
  '<li>'+atlasIcon(index,'supply-icon')+'<span><strong>'+name+'</strong><small>'+cost+'</small></span>'+action(label,id)+'</li>').join('')+'</ul>';
}
function mountain(page){
 if(page==='ridge')return '<div class="expedition-encounter">'+entranceIcon('ape')+row('青石岭','石猿力大，第三回合会重击。击败它得 10 灵石、3 矿砂。',action('挑战石猿','ape',true))+'</div>';
 if(page==='tower')return '<div class="expedition-encounter">'+entranceIcon('tower')+row('镇妖塔 · 第 '+(s.tower+1)+' 层','塔灵逐层变强，每胜一层获得灵石。',action('挑战塔灵','tower',true))+'</div>';
 const stops=['云雾山口','山腰岔径','寒潭'];
 const content=[
  ['走溪边可寻草药，走栈道可取矿砂。带上回春散，也许能救下灵狐。',action('上山寻药','trek',true)],
  ['溪边有灵狐的足迹，栈道另一头传来妖兽低吼。',action('循溪采药','stream',true)+action('迎战山狼','wolf')+action('回镇','retreat')],
  ['月露草生在泉眼边。一只伤了腿的幼狐守在那里。',action('取月露草下山','harvest',true)+action('用回春散救灵狐','fox')+action('回镇','retreat')]
 ];
 const [description,controls]=content[s.trek];
 return '<ol class="expedition-route">'+stops.map((stop,index)=>'<li'+(s.trek===index?' aria-current="step"':index<s.trek?' class="done"':'')+'>'+
  entranceIcon(['trail','ridge','wharf'][index])+'<div><h2>'+stop+'</h2>'+(s.trek===index?'<p>'+description+'</p><div class="actions">'+controls+'</div>':'')+'</div></li>').join('')+'</ol>';
}
function sect(){
 if(!s.letter)return '<div class="sect-seal">'+entranceIcon('gate')+row('山门前的约定','走完沈砚的桥头旧事，故人会为你引见执事。',action('去见故人','people'))+'</div>';
 if(s.sect)return '<div class="sect-seal">'+entranceIcon(s.sect==='散修'?'ridge':'gate')+row(s.sect==='散修'?'散修论剑':'同门试剑','切磋取胜可得 8 灵石，检验自己的功法。',action('赴约切磋','duel',true))+'</div>';
 return '<div class="sect-choices">'+
  '<article>'+entranceIcon('gate')+'<h2>青岚宗</h2><p>获赠矿砂与同门试剑资格。</p>'+action('拜入青岚宗','sect:青岚宗',true)+'</article>'+
  '<article>'+entranceIcon('ridge')+'<h2>散修</h2><p>获赠灵石，自由赴散修论剑。</p>'+action('做一名散修','sect:散修')+'</article></div>';
}
function chronicle(){
 const list=s.journal.slice(0,8);
 return list.length?'<ol class="sect-journal">'+list.map(text=>'<li>'+escapeText(text)+'</li>').join('')+'</ol>':
  '<p class="quiet-empty">尚无人物纪事。</p>';
}
function setup(){return '<div class="eyebrow">第一卷 · 初入青山</div><h2>'+(!s.origin?'你从何处来？':'你想修哪一道？')+'</h2>'+(!s.origin?Object.entries(origins).map(([k,v])=>row(k,v,action('以'+k+'入世','origin:'+k))).join(''):Object.entries({剑修:'积剑意，破锋专斩蓄势之敌。',法修:'缚水诀能封住对手本回合的攻击。',体修:'铁衣护身并反震，基础气血更高。'}).map(([k,v])=>row(k,v,action('选'+k,'school:'+k))).join(''))}
function spend(cost){for(const [k,n] of Object.entries(cost))if(s[k]<n){note('材料不足，看看行囊与坊市。');return false}for(const [k,n] of Object.entries(cost))s[k]-=n;return true}
function gather(fox){if(fox&&!spend({tonic:1}))return;foundationVisit();s.moon++;s.visits++;s.trek=0;if(fox)s.pet=true;record(fox?'你包好了狐爪，灵狐衔着月露草跟你下山。':'月露草已收入行囊，山下有人等你回信。')}
function startBattle(name,ward=false){
 if(s.battle)return;
 if(ward&&!spend({ward:1}))return;
 s.battle=battleState(name,s.tower,ward);
 tab='山河';
}
function turn(move){
 const b=s.battle;if(!b)return;
 if(move==='flee'){s.battle=null;record('你已撤离战斗。');return}
 if(move==='skill'&&!b.charge)return note('先出招或护身，调息一回合。');
 if(move==='heal'){
  if(!canHeal(b,s.tonic))return;
  s.tonic--;
 }
 const result=battleExchange(b,move);
 applyBattleRound(b,move,result);
 if(!b.enemy){s.wins++;let reward={山狼:6,石猿:10,试剑:8,塔灵:10+s.tower}[b.name];s.coin+=reward;s.qi+=6;if(b.name==='山狼'){s.ore+=2;s.trek=2}if(b.name==='石猿')s.ore+=3;let unlock='';
  if(b.name==='塔灵'){
   s.tower++;
   s.towerCharm='';
   if(s.tower===towerRecipeFloor)unlock='已解锁月华护脉丹方，到炼丹炉可查看。';
  }
  s.battle=null;return record('胜过'+b.name+'，得 '+reward+' 灵石。'+unlock)}
 b.log='你造成 '+result.damage+' 点伤害，承受 '+result.incoming+' 点伤害。'+(result.foxAid?' 灵狐替你挡下部分重击。':'')+(result.wardUsed?' 护脉丹抵挡了部分重击。':'');
 if(!b.hp){s.battle=null;const loss=Math.floor(s.coin*.1);s.coin-=loss;s.injured=true;record('战败外伤，损失 '+loss+' 灵石。下一次手动吐纳收益降低 30%。');s.trek=0}
}
function act(id){accrue();let [op,v]=id.split(':');
 if(s.battle&&!['hit','guard','skill','heal','flee'].includes(op)){tab='山河';note('先结束斗法或撤离。');return}
 switch(op){
 case 'origin':s.origin=v;break;
 case 'school':s.school=v;tab='人间';record('你以'+s.origin+'之身入道，走上'+v+'之路。');break;
 case 'route':s.route=v;record(routes[v]);break;
 case 'people':tab='人间';break;
 case 'letter':s.letter=true;s.coin+=6;record({救助:'沈砚回信：往后山高路远，我替你看住背后。',查证:'陆微认出旧印，邀你合伙采药，代为引见山门。',交易:'沈砚依约传下第二式剑诀，也送来一张论剑帖。'}[s.route]);break;
 case 'sect':s.sect=v;if(v==='散修')s.coin+=12;else s.ore+=4;record(v==='散修'?'你收起行囊，领了散修论剑帖。':'你跨过山门，领到四份矿砂。');break;
 case 'work':s.work=v;note('修行安排已改为'+v);break;
 case 'sit':train();break;
 case 'rise':{const blocker=breakthroughBlocker();if(blocker)return note(blocker);if(s.level>=9){
  const [practice,essence]=worldCosts[s.level-9];
  s.world.insight-=practice;
  s.world.essence-=essence;
 }
 s.qi-=requirement();s.level++;s.coin+=4;if(s.level===9){s.pills--;record('筑基功成，已用筑基丹与寒潭草。到故人 · 坊市赴次日之约。沈砚来信：沉星古墟的封印松动了。第一卷圆满，境界与行囊可用本存档继续。')}else record('灵息贯通，踏入'+titles[s.level]+'。');break}
 case 'tonic':if(spend({grass:2})){s.tonic++;note('炼成一包回春散。')}break;
 case 'brew':if(spend({moon:1,grass:3})){s.pills++;record('月华凝结，筑基丹已成。')}break;
 case 'ward':case 'moonward':{
  const recipe=craftRecipes[op];
  if(!canCraft(recipe))return note('条件不足，查看炼丹炉的丹方。');
  if(!spend(recipe.cost()))return;
  changeFishCount(s,'eel',-1);
  s.ward+=op==='moonward'?2:1;
  record('炼成 '+(op==='moonward'?2:1)+' 枚护脉丹。');break;
 }
 case 'forge':if(spend({ore:2,coin:forgePrice()})){s.weapon++;record('兵器淬炼至 '+s.weapon+' 阶。')}break;
 case 'mind':if(spend({coin:mindPrice()})){s.mind++;note('功法参悟提升。')}break;
 case 'farm':if(spend({coin:8})){s.farm++;note('灵田扩建完成。')}break;
 case 'buyore':if(spend({coin:3})){s.ore++;note('矿砂 +1')}break;
 case 'buymoon':if(spend({coin:18})){s.moon++;note('月露草 +1')}break;
 case 'sell':if(spend({grass:1})){let n=s.letter&&s.route==='查证'?3:2;s.coin+=n;note('卖出药草，灵石 +'+n)}break;
 case 'trek':s.trek=1;break;case 'retreat':s.trek=0;break;
 case 'stream':s.grass+=s.origin==='郎中'?3:2;s.trek=2;note('采得药草，已至寒潭。');break;
 case 'harvest':gather(false);break;case 'fox':gather(true);break;
 case 'wolf':startBattle('山狼');break;case 'ape':startBattle('石猿');break;case 'duel':startBattle('试剑');break;case 'tower':startBattle('塔灵');break;case 'towerward':startBattle('塔灵',true);break;
 default:turn(op)
 }}
$('export').onclick=()=>{accrue();save();const url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='青云问道-初入青山.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)};
$('import').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>100000)throw Error();let v=migrate(JSON.parse(await f.text()));if(!v)throw Error();if(confirm('用这份角色存档替换当前第一卷进度？')){s=v;accrue();save();tab=s.battle?'山河':'洞府';$('saveDialog').close('imported');note('存档已恢复。')}}catch{$('filemsg').textContent='无法读取这份第一卷存档。'}e.target.value=''};
document.addEventListener('visibilitychange',()=>{if(document.hidden){accrue();save()}});window.addEventListener('pagehide',()=>{accrue();save()});
if(s.battle)tab='山河';accrue();save();setInterval(()=>{accrue();save()},3000);
