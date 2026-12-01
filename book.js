'use strict';
const $ = id => document.getElementById(id);
const SAVE = 'qingyun-first-scroll-1';
const origins = {郎中:'识药：进山采药额外获得一株药草。',猎户:'追踪：青石岭斗法时，先发现敌人的弱点。',铁匠:'识器：淬炼兵器少耗两枚灵石。'};
const schools = {剑修:'破锋',法修:'缚水',体修:'铁衣'};
const routes = {救助:'你用真火烘干残页。沈砚记下你的名字，约你月下再见。',查证:'你帮沈砚查出剑谱上的旧印。药师陆微认出了印主，请你入山取证。',交易:'你用干粮换下半式剑诀。沈砚说，另一半得凭真本事来赢。'};
const titles = ['初入青山','炼气二层','炼气三层','炼气四层','炼气五层','炼气六层','炼气七层','炼气八层','炼气九层','筑基初成'];
function initial(){return {version:2,injured:false,intent:0,foxBond:0,foxGuard:false,bridgeFox:false,bridgeHub:{},ruins:0,origin:'',school:'',route:'',letter:false,sect:'',level:0,qi:0,coin:12,grass:2,ore:0,moon:0,pills:0,tonic:1,weapon:0,mind:0,farm:0,pet:false,wins:0,tower:0,work:'吐纳',stamp:Date.now(),journal:[],battle:null,trek:0,visits:0}}
function migrate(raw){
 if(!raw||![1,2].includes(raw.version))return null;
 const result=initial();
 const limits={level:9,weapon:60,mind:60,farm:60,trek:2,tower:150,coin:1e7,qi:1e9,intent:1e7,foxBond:5,ruins:4,stamp:Date.now()};
 const fractional=new Set(['grass','ore','qi','intent']);
 const choices={origin:['',...Object.keys(origins)],school:['',...Object.keys(schools)],route:['',...Object.keys(routes)],sect:['','青岚宗','散修'],work:['吐纳','采药','采矿']};
 for(const [k,value] of Object.entries(result)){
  if(k==='version'||!(k in raw))continue;
  const v=raw[k];
  if(typeof value==='number'&&Number.isFinite(v)){
   const n=Math.max(0,Math.min(limits[k]??1e6,v));result[k]=fractional.has(k)?n:Math.floor(n)
  }else if(typeof value==='boolean'&&typeof v==='boolean')result[k]=v;
  else if(choices[k]?.includes(v))result[k]=v;
 }
 if(!('level' in raw)||!Number.isInteger(raw.level)||raw.level<0||raw.level>9)return null;
 result.journal=Array.isArray(raw.journal)?raw.journal.filter(x=>typeof x==='string').slice(0,30).map(x=>x.slice(0,300)):[];
 const hub=raw.bridgeHub;
 if(hub&&typeof hub==='object'){
  for(const [k,max] of Object.entries({fish:1e5,base:1e6,finds:1e5,done:1e5,trail:2,seam:1e6}))if(Number.isSafeInteger(hub[k]))result.bridgeHub[k]=Math.max(0,Math.min(max,hub[k]));
  if(['catch','mine','hunt','maps'].includes(hub.job))result.bridgeHub.job=hub.job;
 }
 const battle=raw.battle;
 if(result.school&&battle&&['山狼','石猿','试剑','塔灵'].includes(battle.name)&&
 ['hp','enemy','max','turn','charge'].every(k=>Number.isSafeInteger(battle[k])&&battle[k]>=0&&battle[k]<1e5)&&battle.hp&&battle.enemy&&battle.enemy<=battle.max){
  const {name,hp,enemy,max,turn,charge}=battle;
  result.battle={name,hp,enemy,max,turn,charge:charge?1:0,healAt:Number.isSafeInteger(battle.healAt)?Math.max(0,Math.min(turn+3,battle.healAt)):0,foxUsed:battle.foxUsed===true,log:typeof battle.log==='string'?battle.log.slice(0,220):'斗法继续'};
 }
 capQi(result);
 return result
}
let s=initial(),tab='洞府',msgTimer,storeFailure=false;
try{const raw=localStorage.getItem(SAVE);if(raw)s=migrate(JSON.parse(raw))||s}catch{}
function save(){capQi(s);try{localStorage.setItem(SAVE,JSON.stringify(s))}catch{if(!storeFailure){storeFailure=true;note('浏览器无法保存，请在行囊导出存档。')}}}
function note(t){$('notice').textContent=t;clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('notice').textContent='',3400)}
function record(t){s.journal.unshift(t);s.journal=s.journal.slice(0,30);note(t)}
function requirement(state=s){return 20+10*state.level}
function qiCap(state=s){return Math.floor(1.5*requirement(state))}
function capQi(state){const over=Math.max(0,state.qi-qiCap(state));if(over){state.intent+=over/10;state.qi=qiCap(state)}}
function hpMax(){return 55+s.level*6+(s.school==='体修'?20:0)}
function attackPower(){return 6+s.weapon*3+s.level+(s.letter&&s.route==='救助'?3:0)+(s.pet?2+s.foxBond:0)}
function rating(){return attackPower()*3+hpMax()+s.mind*4}
function towerGate(){return 65+s.tower*12}
function forgePrice(){return 6+s.weapon*4-(s.origin==='铁匠'?2:0)}
function mindPrice(){return 10+s.mind*5}
function battleHeavy(turn){return (turn+1)%3===0}
function battleHint(turn){return battleHeavy(turn)?'重击来袭 · 现在护身或打断':(turn+2)%3===0?'下回合重击，可护身化解':'第 '+(turn+1)+' 回合'}
function train(){const amount=(4+s.mind)*(s.injured?.7:1),hurt=s.injured;s.injured=false;s.qi+=amount;capQi(s);note((hurt?'带伤吐纳':'凝神吐纳')+' · 获得 '+Number(amount.toFixed(1))+' 修行值（溢出转剑意）');return amount}

function accrue(){let seconds=Math.floor(Math.max(0,Date.now()-s.stamp)/1000);if(!seconds)return;let dt=Math.min(seconds,28800);s.stamp+=seconds*1000;if(!s.school)return;
 s.qi+=dt*(s.work==='吐纳'?1+s.mind*.4+s.farm*.35:.35);capQi(s);
 if(s.work==='采药')s.grass+=dt*(1+s.farm*.25)/45;if(s.work==='采矿')s.ore+=dt/55}
const escapeText=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const action=(label,id,primary=false)=>'<button class="'+(primary?'primary':'')+'" data-act="'+id+'">'+label+'</button>';
const row=(title,desc,buttons)=>'<article><h3>'+title+'</h3><p>'+desc+'</p><div class="actions">'+buttons+'</div></article>';
const buttons=(choices,prefix)=>Object.keys(choices).map(k=>action(k,prefix+k)).join('');
function goal(){if(!s.route)return '去人间，在青石桥边遇见沈砚。';if(!s.moon&&!s.pills&&!s.letter)return '去云雾山走一趟，寻得月露草，再拆故人的来信。';if(!s.letter)return '人间有一封回信，桥头的旧事有了下文。';if(!s.sect)return '去宗门决定拜师，或以散修身份赴约。';if(s.level===9)return '第一卷已完。可挑战镇妖塔、经营洞府，或翻阅旧事。';return '炼气九层、备好一枚筑基丹，即可筑基。'}
function home(){return '<div class="eyebrow">洞府手记</div><h2>'+ (s.level?titles[s.level]:'炼气一层')+' · '+s.school+'</h2><p>'+goal()+'</p><div id="live"></div>'+row('蒲团与灵田','当前安排：'+s.work+'。离线最多结算八小时，采药和采矿期间仍会缓慢积累修为。',action('凝神打坐','sit',true)+action(s.level===8?'筑基':'突破小境','rise')+buttons({吐纳:1,采药:1,采矿:1},'work:'))+row('丹炉','回春散可在斗法中回复气血。筑基丹需月露草一株、药草三株。',action('炼回春散 · 2 草','tonic')+action('炼筑基丹','brew'))+row('工坊与灵田','淬器增加每招伤害，参悟提升修炼速度与流派技，开垦灵田提高采药和吐纳收益。',action('淬器 · 2 矿 '+forgePrice()+' 石','forge')+action('参悟 · '+mindPrice()+' 石','mind')+action('开田 · 8 石','farm'))}
function people(){let content='<div class="eyebrow">青石镇 · 人间</div><h2>桥头故人</h2>';
 if(!s.route)return content+row('湿透的剑谱','沈砚捧着残页：“道友，借个火。再湿一会儿，我这一脉就只剩剑柄了。”',action('替他烘书','route:救助',true)+action('查验旧印','route:查证')+action('用干粮换剑招','route:交易'));
 content+=row('你与沈砚',routes[s.route],'');
 if(!s.letter)content+=row('月下之约',s.visits?'一封带着松香的信已经送到。':'去云雾山完成一次寻药，回来再续前缘。',s.visits?action('拆开来信','letter',true):'');
 else content+=row('江湖故交',{救助:'沈砚愿意与你同行。他会指点你的剑路，每次攻击额外造成 3 点伤害。',查证:'陆微已把药方交给你。她会以三枚灵石的价格收购每株药草。',交易:'你已记全两式残剑。斗法时第一招威力更强。'}[s.route],s.route==='查证'?action('出售药草 · 3 石','sell'):'');
 return content+row('坊市药铺','药师收药，也备有矿砂与月露草。',action('卖一株药草','sell')+action('买矿 · 3 石','buyore')+action('买月露草 · 18 石','buymoon'))}
function mountain(){let h='<div class="eyebrow">山河游记</div><h2>云雾山</h2>';if(s.battle)return h+battleView();
 if(s.trek===1)return h+row('山腰 · 两条旧径','溪边有灵狐的足迹，栈道另一头传来妖兽低吼。',action('循溪采药','stream',true)+action('迎战山狼','wolf')+action('回镇','retreat'));
 if(s.trek===2)return h+row('寒潭 · 灵狐守药','月露草生在泉眼边。一只伤了腿的幼狐守在那里。',action('取月露草下山','harvest',true)+action('用回春散救灵狐','fox')+action('回镇','retreat'));
 return h+row('云雾采药径','走溪边可寻草药，走栈道可取矿砂。带一包回春散，也许能结一段灵兽缘。',action('上山寻药','trek',true))+row('青石岭','石猿力大，第三回合会重击。击败它得 10 灵石、3 矿砂。',action('挑战石猿','ape'))+row('镇妖塔 · 第 '+(s.tower+1)+' 层','塔灵逐层变强，每胜一层获得灵石。',action('挑战塔灵','tower'))}
function sect(){return '<div class="eyebrow">青岚山门</div><h2>'+(s.sect||'山门初开')+'</h2>'+(!s.letter?row('山门前的约定','走完沈砚的桥头旧事，故人会为你引见执事。',action('去见故人','people')):!s.sect?row('你愿意走哪条路？','拜入青岚宗，获赠矿砂与同门试剑资格。保留散修身份，得行囊灵石，可自由赴散修论剑。',action('拜入青岚宗','sect:青岚宗',true)+action('做一名散修','sect:散修')):row(s.sect==='散修'?'散修论剑':'同门试剑','切磋取胜可得 8 灵石，检验自己的功法。',action('赴约切磋','duel')))+row('人物纪事','你走过的路，记在此处。','<div>'+s.journal.slice(0,8).map(t=>'<p class="hint">'+escapeText(t)+'</p>').join('')+'</div>')}
function battleView(){const b=s.battle;return row(b.name+' · 第 '+(b.turn+1)+' 回合','自身气血 '+b.hp+'　对手气血 '+b.enemy+'/'+b.max+'<br>'+escapeText(b.log)+'<br><b>'+((b.turn+1)%3===0?'敌人正在蓄力，下一击极重。':'敌势平稳，可尝试抢攻。')+'</b>',action('普通出招','hit',true)+action(schools[s.school]+(b.charge?' · 可用':' · 调息中'),'skill')+action('护身卸力','guard')+action('回春散 ×'+s.tonic,'heal')+action('撤离','flee'))}
function setup(){return '<div class="eyebrow">第一卷 · 初入青山</div><h2>'+(!s.origin?'你从何处来？':'你想修哪一道？')+'</h2>'+(!s.origin?Object.entries(origins).map(([k,v])=>row(k,v,action('以'+k+'入世','origin:'+k))).join(''):Object.entries({剑修:'积剑意，破锋专斩蓄势之敌。',法修:'缚水诀能封住对手本回合的攻击。',体修:'铁衣护身并反震，基础气血更高。'}).map(([k,v])=>row(k,v,action('选'+k,'school:'+k))).join(''))}
function spend(cost){for(const [k,n] of Object.entries(cost))if(s[k]<n){note('材料不足，看看行囊与坊市。');return false}for(const [k,n] of Object.entries(cost))s[k]-=n;return true}
function gather(fox){if(fox&&!spend({tonic:1}))return;s.moon++;s.visits++;s.trek=0;if(fox)s.pet=true;record(fox?'你包好了狐爪，灵狐衔着月露草跟你下山。':'月露草已收入行囊，山下有人等你回信。')}
function startBattle(name){if(s.battle){tab='山河';return}if(name==='塔灵'&&rating()<towerGate())return note('战力 '+rating()+' / '+towerGate()+'，先去淬器或参悟。');let enemy={山狼:28,石猿:77,试剑:64,塔灵:Math.round((32+s.tower*12)*1.6)}[name];s.battle={name,max:enemy,enemy,hp:hpMax(),healAt:0,foxUsed:false,turn:0,charge:1,log:'敌人已入场。'};tab='山河'}
function turn(move){
 const b=s.battle;if(!b)return;
 if(move==='flee'){s.battle=null;record('你遁出战圈，回到山道。');return}
 if(move==='skill'&&!b.charge)return note('先出招或护身，调息一回合。');
 if(move==='heal'&&((b.healAt||0)>b.turn||!spend({tonic:1})))return;
 const heavy=battleHeavy(b.turn), skill=move==='skill';
 let damage=attackPower();
 if(!b.turn&&s.route==='交易'&&s.letter)damage+=8;
 if(!b.turn&&s.origin==='猎户')damage+=4;
 let incoming=({石猿:25,塔灵:Math.round((7+s.tower)*2.5),山狼:9,试剑:15}[b.name])*(heavy?2:1);
 if(skill){damage+=s.mind+3;if(s.school==='剑修')damage+=heavy?16:7;if(s.school==='法修')incoming=0;if(s.school==='体修'){damage+=Math.ceil(incoming/2);incoming=2}}
 if(move==='guard'){damage=Math.ceil(damage/2);incoming=Math.ceil(incoming*.45)}
 if(move==='heal'){b.hp=Math.min(hpMax(),b.hp+24);b.healAt=b.turn+4;damage=0}
 b.enemy=Math.max(0,b.enemy-damage);b.charge=skill?0:1;b.turn++;
 if(!b.enemy){s.wins++;let reward={山狼:6,石猿:10,试剑:8,塔灵:10+s.tower}[b.name];s.coin+=reward;s.qi+=6;if(b.name==='山狼'){s.ore+=2;s.trek=2}if(b.name==='石猿')s.ore+=3;if(b.name==='塔灵')s.tower++;s.battle=null;return record('胜过'+b.name+'，得 '+reward+' 灵石。')}
 const foxAid=s.pet&&s.foxGuard&&s.foxBond>=2&&heavy&&incoming>0&&!b.foxUsed;if(foxAid){incoming=Math.ceil(incoming*.55);b.foxUsed=true}
 b.hp=Math.max(0,b.hp-incoming);b.log='你造成 '+damage+' 点伤害，承受 '+incoming+' 点伤害。'+(foxAid?' 灵狐替你挡下部分重击。':'');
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
 case 'rise':if(s.level===9)return note('已完成第一卷筑基。');if(s.qi<requirement())return note('修为尚未圆满。');if(s.level===8&&(!s.sect||!s.pills))return note('筑基需要筑基丹，并完成山门选择。');s.qi-=requirement();s.level++;s.coin+=4;if(s.level===9){s.pills--;record('筑基功成。沈砚来信：沉星古墟的封印松动了。第一卷圆满，境界与行囊可用本存档继续。')}else record('灵息贯通，踏入'+titles[s.level]+'。');break;
 case 'tonic':if(spend({grass:2})){s.tonic++;note('炼成一包回春散。')}break;
 case 'brew':if(spend({moon:1,grass:3})){s.pills++;record('月华凝结，筑基丹已成。')}break;
 case 'forge':if(spend({ore:2,coin:forgePrice()})){s.weapon++;record('兵器淬炼至 '+s.weapon+' 阶。')}break;
 case 'mind':if(spend({coin:mindPrice()})){s.mind++;note('功法参悟提升。')}break;
 case 'farm':if(spend({coin:8})){s.farm++;note('灵田扩建完成。')}break;
 case 'buyore':if(spend({coin:3})){s.ore++;note('矿砂 +1')}break;
 case 'buymoon':if(spend({coin:18})){s.moon++;note('月露草 +1')}break;
 case 'sell':if(spend({grass:1})){let n=s.letter&&s.route==='查证'?3:2;s.coin+=n;note('卖出药草，灵石 +'+n)}break;
 case 'trek':s.trek=1;break;case 'retreat':s.trek=0;break;
 case 'stream':s.grass+=s.origin==='郎中'?3:2;s.trek=2;note('采得药草，已至寒潭。');break;
 case 'harvest':gather(false);break;case 'fox':gather(true);break;
 case 'wolf':startBattle('山狼');break;case 'ape':startBattle('石猿');break;case 'duel':startBattle('试剑');break;case 'tower':startBattle('塔灵');break;
 default:turn(op)
 }}
$('archive').onclick=()=>{accrue();$('inventory').textContent='灵石 '+s.coin+' · 药草 '+Math.floor(s.grass)+' · 矿砂 '+Math.floor(s.ore)+' · 月露草 '+s.moon+' · 回春散 '+s.tonic+' · 筑基丹 '+s.pills+'。兵器 '+s.weapon+' 阶，功法 '+s.mind+' 阶，灵田 '+s.farm+' 阶。随行灵兽：'+(s.pet?'寒潭灵狐':'暂无')+'。';$('filemsg').textContent='存档保存在本浏览器。可导出后在另一设备导入。';$('bag').showModal()};
$('close').onclick=()=>$('bag').close();
$('export').onclick=()=>{accrue();save();const url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='青云问道-初入青山.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)};
$('import').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>100000)throw Error();let v=migrate(JSON.parse(await f.text()));if(!v)throw Error();if(confirm('用这份角色存档替换当前第一卷进度？')){s=v;accrue();save();tab=s.battle?'山河':'洞府';$('bag').close();note('存档已恢复。')}}catch{$('filemsg').textContent='无法读取这份第一卷存档。'}e.target.value=''};
document.addEventListener('visibilitychange',()=>{if(document.hidden){accrue();save()}});window.addEventListener('pagehide',()=>{accrue();save()});
if(s.battle)tab='山河';accrue();save();setInterval(()=>{accrue();save()},3000);
