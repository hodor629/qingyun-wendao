'use strict';

const provinces=[
 {name:'落霞渡',art:'wharf',sign:'渔火绕着一只空舟，水下传来钟鸣。',find:'沉舟丹匣',item:'moon',loot:'月露草',count:2},
 {name:'白鹿岭',art:'trail',sign:'山雨过后，白鹿衔着一枝赤色药藤。',find:'鹿王遗蜕',item:'grass',loot:'药草',count:8},
 {name:'星砂窟',art:'mine',sign:'矿井已封了十年，昨夜却有人听见凿石声。',find:'星髓石胎',item:'ore',loot:'矿砂',count:6}
];
const heirlooms=[
 {name:'听潮珠',effect:'闭关每季额外获得 12 修为'},
 {name:'长生藤',effect:'温养期间寿元上限增加 30 年'},
 {name:'破岳印',effect:'斗法攻击增加 6 点'}
];
const wanderers=[
 {name:'温照雪',trait:'药师',goal:'替师父寻一味续命药',age:26,pace:12},
 {name:'江鹤年',trait:'剑客',goal:'赶在胞弟之前结丹',age:42,pace:9},
 {name:'陶小满',trait:'寻宝客',goal:'攒够灵石，赎回渡口老宅',age:19,pace:15}
];
const requests=[
 {title:'师门急信',story:'“师父已不能下榻。可否匀我两株月露草？我愿把回春方留给你。”',price:'月露草 ×2',key:'moon',cost:2,perk:'闭关一整年，可多得一包回春散。'},
 {title:'雨夜试剑',story:'“明日比剑，我这把旧剑缺一块补刃的精铁。事后陪你拆几招如何？”',price:'矿砂 ×5',key:'ore',cost:5,perk:'斗法首回合额外造成 5 点伤害。'},
 {title:'渡口旧契',story:'“船行肯把祖宅留到明春，还差八枚灵石。宅子收回来，给你留间客房。”',price:'灵石 ×8',key:'coin',cost:8,perk:'在各地查证风声只需 1 灵石。'}
];
function requestOpen(w,i){
 const friend=w.people[i];
 return !friend.gone&&friend.bond>=2&&!friend.favor;
}
function inquiryCost(w){return w.people[2].favor==='help'?1:2}
const wanderingRanks=['炼气','筑基','结丹','元婴'];
const seasons=['春','夏','秋','冬'];
const worldDate=t=>'云历 '+(1+Math.floor(t/4))+' 年 · '+seasons[t%4];
const worldAge=w=>18+Math.floor(w.turn/4);
const lifeLimit=state=>(state.level<9?90:state.level<12?210:500)+state.world.extension+(state.world.owners[1]===3?30:0);
const realmName=state=>state.level?titles[state.level]:'炼气一层';
function restoreWorld(raw){
 const number=(v,max,fallback=0)=>Number.isSafeInteger(v)&&v>=0&&v<=max?v:fallback;
 const seed=number(raw?.seed,4294967295,crypto.getRandomValues(new Uint32Array(1))[0]);
 return {
  seed,turn:number(raw?.turn,1e7),extension:number(raw?.extension,1e7),
  insight:number(raw?.insight,1e7),essence:number(raw?.essence,1e7),
  known:number(raw?.known,7),
  owners:heirlooms.map((_,i)=>number(raw?.owners?.[i],4,4)),
  debts:wanderers.map((_,i)=>number(raw?.debts?.[i],1e7)),
  scouted:number(raw?.scouted,3,3),gifted:number(raw?.gifted,7),
  log:Array.isArray(raw?.log)?raw.log.filter(x=>typeof x==='string').slice(0,48).map(x=>x.slice(0,180)):[],
  people:wanderers.map((_,i)=>{
   const p=raw?.people?.[i];
   return {rank:number(p?.rank,3),bond:number(p?.bond,12),stock:number(p?.stock,1e7),
    practice:number(p?.practice,200),gone:p?.gone===true,helped:p?.helped===true,
    favor:['help','decline'].includes(p?.favor)?p.favor:''};
  })
 };
}
// Each season has stable rumours, even after exporting and reloading a save.
function omen(w,slot){
 let n=w.seed^Math.imul(w.turn+1,0x9e3779b9)^Math.imul(slot+1,0x85ebca6b);
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return (n^(n>>>16))>>>0;
}
function seasonPlan(w){
 const falseLead=omen(w,1)%3;
 const living=w.people.map((p,i)=>p.gone?-1:i).filter(i=>i>=0);
 const rival=living.length?living[omen(w,2)%living.length]:-1;
 const target=omen(w,3)%3;
 const eligible=w.owners.map((owner,i)=>owner===4&&i!==falseLead?i:-1).filter(i=>i>=0);
 const rare=w.turn%4===0&&eligible.length?eligible[omen(w,4)%eligible.length]:-1;
 return {falseLead,rival,target,rare};
}
function remember(w,line){
 w.log.unshift(worldDate(w.turn)+'｜'+line);
 w.log.length=Math.min(48,w.log.length);
}
function remainingSeasons(state){
 return (lifeLimit(state)-18)*4-state.world.turn;
}
function advanceSeason(state,claimed=-1){
 const w=state.world;
 const {rival,target,falseLead,rare}=seasonPlan(w);
 if(rival>=0&&target===falseLead)remember(w,wanderers[rival].name+'也听信了假消息，在'+provinces[target].name+'空等一季。');
 if(rival>=0&&target!==claimed&&target!==falseLead){
  if(target===rare){
   w.owners[target]=rival;
   remember(w,heirlooms[target].name+'现世，落入'+wanderers[rival].name+'手中。');
  }
  w.people[rival].stock++;
  remember(w,wanderers[rival].name+'抢先取走了'+provinces[target].find+'，可前去商谈。');
 }
 w.turn++;
 w.known=w.gifted=0;
 w.scouted=3;
 if(w.turn%4===0){
  const spring=seasonPlan(w);
  if(spring.rare!==-1)remember(w,provinces[spring.rare].name+'有异光冲天。');
 }
 w.people.forEach((p,i)=>{
  if(p.gone)return;
  const npc=wanderers[i];
  if(w.debts[i]&&w.debts[i]<=w.turn){
   w.debts[i]=0;
   w.essence+=2;
   remember(w,npc.name+'寄来两缕灵髓。信里只写着：“那年分宝的情，我还记得。”');
  }
  const potential=1+((w.seed+i)%3);
  if(p.rank<potential)p.practice+=1+(omen(w,i+6)%3)+(p.stock?1:0);
  const need=npc.pace*(p.rank+1)*2;
  if(p.rank<potential&&p.practice>=need){
   p.practice-=need;
   if(omen(w,i+12)%5===0){
    remember(w,npc.name+'冲关受挫，在山门外独坐了一夜。');
   }else{
    p.rank++;
    remember(w,npc.name+'踏入'+wanderingRanks[p.rank]+'，遣人送来一封报喜帖。');
   }
  }
  if(p.rank===3)p.practice=0;
  if(npc.age+Math.floor(w.turn/4)>=[85,200,480,950][p.rank]){
   p.gone=true;
   w.owners.forEach((owner,index)=>{
    if(owner!==i)return;
    w.owners[index]=p.bond>=4?3:4;
    remember(w,heirlooms[index].name+(p.bond>=4?'由你承继。':'从此下落不明。'));
   });
   remember(w,npc.name+'寿尽坐化。'+(p.bond?'遗书里仍提到与你同行的旧事。':''));
  }
 });
}
const worldCosts=[[3,2],[6,4],[10,6]];
function worldChecks(state){
 const w=state.world;
 const [practice,essence]=worldCosts[state.level-9];
 return [
  {label:'闭关心得',met:w.insight>=practice,detail:w.insight+' / '+practice+'，每闭关一季得 1 点。',target:['云州','retreat','入洞府闭关']},
  {label:'灵髓',met:w.essence>=essence,detail:w.essence+' / '+essence+'，寻访真机缘或向持宝修士换取。',target:['云州','map','探听云州风声']}
 ];
}
function retreatGain(state){
 return 24+state.mind*2+(state.world.owners[0]===3?12:0);
}
function worldAction(state,op,i){
 const w=state.world;
 const {falseLead,rival,target,rare}=seasonPlan(w);
 const person=w.people[i],bit=1<<i;
 const result=line=>{remember(w,line);return line};
 if(op==='extend'&&state.moon>=2){
  state.moon-=2;w.extension+=5;
  return result('服下月露，延寿五载。');
 }
 if(op==='rest'&&[1,4,12].includes(i)&&remainingSeasons(state)>i){
  const gain=i*retreatGain(state);
  for(let j=0;j<i;j++)advanceSeason(state);
  state.qi+=gain;
  capQi(state);
  w.insight+=i;
  if(w.people[0].favor==='help')state.tonic+=Math.floor(i/4);
  state.injured=false;
  return result('出关。修为 +'+gain+'，心得 +'+i+'。'+(i>1?'翻阅见闻可查闭关期间的变故。':''));
 }
 if(!person)return;
 const name=wanderers[i].name;
 if((op==='help'||op==='decline')&&requestOpen(w,i)){
  const request=requests[i];
  if(op==='help'){
   if(state[request.key]<request.cost)return;
   state[request.key]-=request.cost;
   person.bond=Math.min(12,person.bond+3);
   person.favor=op;
   return result(name+'记下了这份人情。'+request.perk);
  }
  person.favor=op;
  person.stock++;
  return result(name+'独自去寻别的办法，临行托你代售藏品。可按交情换取灵髓。');
 }
 if(op==='gift'&&!person.gone&&person.bond<12&&!(w.gifted&bit)&&state.grass>=2){
  state.grass-=2;w.gifted|=bit;person.bond++;
  return result(name+'收下药草，与你的交情深了一分。');
 }
 if(op==='trade'&&!person.gone&&person.stock){
  const cost=person.bond>=2?4:10;
  if(state.coin<cost)return;
  state.coin-=cost;person.stock--;w.essence++;
  return result('你用 '+cost+' 灵石换得'+name+'藏品中的一缕灵髓。');
 }
 if(op==='redeem'&&w.owners[i]<3){
  const owner=w.people[w.owners[i]];
  if(owner.gone||owner.bond<3||state.coin<12)return;
  state.coin-=12;
  w.owners[i]=3;
  return result('故人割爱，'+heirlooms[i].name+'归你温养。');
 }
 const site=provinces[i];
 if(op==='ask'&&!(w.known&bit)&&state.coin>=inquiryCost(w)){
  state.coin-=inquiryCost(w);w.known|=bit;
  return result(site.name+(i===falseLead?'的传言是假的。':'确有灵迹。'));
 }
 if(op==='scout'&&state.pet&&!(w.known&bit)&&w.scouted===3){
  w.scouted=i;w.known|=bit;
  return result('灵狐归来，'+site.name+(i===falseLead?'只有旧足印。':'有灵气残留。'));
 }
 if(!['seek','join'].includes(op)||remainingSeasons(state)<=1)return;
 if(op==='join'&&(i!==target||rival<0))return;

 let message;
 if(i===falseLead){
  state.grass+=2;
  message='传闻落空，归途采得药草 2 株。';
 }else{

  const shared=op==='join';
  const gain=shared?1:2;
  w.essence+=gain;
  state[site.item]+=site.count;
  message=site.find+'入手，灵髓 +'+gain+'，'+site.loot+' +'+site.count+'。';
  if(i===rare){
   w.owners[i]=shared?rival:3;
   message+=heirlooms[i].name+'归'+(shared?wanderers[rival].name:'你')+'所有。';
  }
  if(shared){
   if(!w.people[rival].helped)w.debts[rival]=w.turn+8;
   const friend=w.people[rival];
   friend.bond=Math.min(12,friend.bond+2);
   friend.stock++;
   friend.helped=true;
   message+=wanderers[rival].name+'与你分宝，交情 +2。';
  }else if(i===target&&rival>=0){
   const other=w.people[rival];
   other.bond=Math.max(0,other.bond-1);
   message+=wanderers[rival].name+'晚到一步，与你疏远了。';
  }
 }
 const line=worldDate(w.turn)+' · '+site.name+'，'+message;
 remember(w,site.name+'，'+message);
 advanceSeason(state,i);
 return line;
}

function createWorldView(refresh){
 const dialog=document.createElement('dialog');
 dialog.id='cloudAtlas';
 dialog.setAttribute('aria-label','云州山河志');
 document.body.append(dialog);
 const tabs={map:'山河',people:'道友',relics:'异宝',retreat:'闭关',log:'见闻'};
 let page='map',feedback='',selected=-1;
 function button(label,op,i,enabled=true){
  return '<button type="button" data-action="'+op+'" data-index="'+i+'" '+(enabled?'':'disabled')+'>'+label+'</button>';
 }
 function map(w){
  const {falseLead,rival,target,rare}=seasonPlan(w);
  const canTravel=remainingSeasons(s)>1;
  const index=selected<0?target:selected;
  const site=provinces[index];
  const pins=provinces.map((place,i)=>{
   const visitor=rival>=0&&target===i?wanderers[rival].name+'在途':'';
   const message=w.known&(1<<i)?(i===falseLead?'空消息':'确有灵迹'):i===rare?'异光现世':visitor;
   return '<button data-region="'+i+'" aria-pressed="'+(i===index)+'">'+place.name+
    (message?'<small>'+message+'</small>':'')+'</button>';
  }).join('');
  const known=w.known&(1<<index);
  const competing=rival>=0&&target===index;
  const scout=s.pet&&w.scouted===3;
  const hint=known?(index===falseLead?'已查证 · 空消息':'已查证 · 确有灵迹'):index===rare?'异光冲天':'尚未查证';
  const company=competing? '<p>'+wanderers[rival].name+'也正赶往此地。结伴可得 1 灵髓与 2 点交情，异宝归同行者。抢先独取会损失 1 点交情。</p>':'';
  const inspect=known||index===rare?'':scout?button('灵狐探路','scout',index):
   button('查证 · '+inquiryCost(w)+' 灵石','ask',index,s.coin>=inquiryCost(w));
  return '<div class="atlasJourney"><div class="provinceMap">'+pins+'</div>'+
   '<section class="regionDetail"><small>'+hint+'</small><h3>'+site.name+'</h3><p>'+site.sign+
   (index===rare?' 此地有异光，疑是'+heirlooms[index].name+'。':'')+'</p>'+company+
   '<footer>'+button('独行寻宝','seek',index,canTravel)+(competing?button('结伴分宝','join',index,canTravel):'')+inspect+
   '</footer><p>'+(canTravel?'出行一季 · 独得 2 灵髓。三处传闻中有一处为假。':'寿元将尽，请先在闭关页延寿。')+'</p></section></div>';
 }
 function relics(w){
  return '<p>每年春季留意山河异光。每件异宝世间仅有一件，入手后自动生效。</p>'+heirlooms.map((relic,i)=>{
   const owner=w.owners[i];
   const status=owner===4?'下落未明':owner===3?'随身温养':wanderers[owner].name+'收藏 · 交情 '+w.people[owner].bond+' / 3';
   return '<section class="friend"><div><small>'+status+'</small><h3>'+relic.name+'</h3><p>'+relic.effect+'</p></div>'+
    (owner<3?button('求让 · 12 灵石','redeem',i,w.people[owner].bond>=3&&s.coin>=12):'')+'</section>';
  }).join('');
 }
 function people(w){
  return '<p>每季可给每位道友送一次药。交情达到 2 点，换取灵髓只需 4 灵石。</p><div class="companions">'+w.people.map((p,i)=>{
   const npc=wanderers[i],cost=p.bond>=2?4:10;
   const title=p.gone?'已坐化':wanderingRanks[p.rank]+' · '+(npc.age+Math.floor(w.turn/4))+' 岁';
   const request=requests[i];
   const greeting=p.favor==='help'?request.perk:p.favor==='decline'?'此后再未提起那桩旧事。':p.gone?'故人已远。':p.helped?'“那次同行的事，我一直记得。”':s.level>=12&&p.rank<2?'“前辈，久仰。”':npc.goal+'。';
   return '<section class="friend"><div class="portrait" style="--npc:'+i*50+'%"></div><div><small>'+npc.trait+'　'+title+'</small><h3>'+npc.name+'</h3><p>'+greeting+'</p></div><div><p>交情 '+p.bond+' / 12　藏品 '+p.stock+'</p><footer>'+
   (p.gone?'':button(w.gifted&(1<<i)?'本季已赠':'赠药草 ×2','gift',i,s.grass>=2&&!(w.gifted&(1<<i))&&p.bond<12)+button('换灵髓 · '+cost+' 灵石','trade',i,p.stock&&s.coin>=cost))+'</footer></div>'+
    (requestOpen(w,i)?'<aside class="favor"><small>'+request.title+'</small><p>'+request.story+'</p><p>'+request.perk+'</p><footer>'+
     button('相助 · '+request.price,'help',i,s[request.key]>=request.cost)+button('婉拒 · 新增可换藏品','decline',i)+'</footer></aside>':'')+'</section>';
  }).join('')+'</div>';
 }
 function retreat(w){
  return '<section class="hermit"><small>'+realmName(s)+' · '+s.school+'</small><h3>松风入定</h3><p>每季得 '+retreatGain(s)+' 修为、1 点心得，伤势痊愈。溢出修为转为剑意。</p><footer>'+
   [1,4,12].map((n,i)=>button(['一季','一年','三年'][i],'rest',n,remainingSeasons(s)>n)).join('')+'</footer></section>'+
   '<p>闭关期间，道友会自行修炼和取宝。离线不消耗寿元，余寿不足时停止远行和闭关。</p>'+
   '<section class="friend"><div><h3>延寿</h3><p>月露草 '+s.moon+' 株 · 可在探山的寒潭采集</p></div>'+button('服用两株 · 延寿五年','extend',0,s.moon>=2)+'</section>'+
   '<p>'+(s.level>=9&&s.level<12?'下一境 · '+titles[s.level+1]+'　'+worldChecks(s).map(c=>c.label+' '+c.detail.split('，')[0]).join('　'):breakthroughBlocker()||'修行有成，可回洞府突破。')+'</p>';
 }
 function render(){
  const w=s.world;
  const content=page==='map'?map(w):page==='people'?people(w):page==='relics'?relics(w):page==='retreat'?retreat(w):
   '<ol>'+(w.log.map(line=>'<li>'+escapeText(line)+'</li>').join('')||'<li>初到云州，尚无见闻。</li>')+'</ol>';
  dialog.innerHTML='<div class="atlasHead"><div><small>'+worldDate(w.turn)+'</small><h2>云州山河志</h2></div><button data-close>返回</button></div>'+
   '<div class="atlasStats"><span>寿元 '+worldAge(w)+' / '+lifeLimit(s)+'</span><span>灵髓 '+w.essence+'</span><span>心得 '+w.insight+'</span><span>灵石 '+Math.floor(s.coin)+'</span><span>药草 '+Math.floor(s.grass)+'</span></div>'+
   '<nav>'+Object.entries(tabs).map(([id,label])=>'<button aria-pressed="'+(id===page)+'" data-tab="'+id+'">'+label+(id==='people'&&w.people.some((_,i)=>requestOpen(w,i))?' •':'')+'</button>').join('')+'</nav>'+
   '<div class="atlasBody">'+(feedback?'<div role="status">'+escapeText(feedback)+'</div>':'')+content+'</div>';
 }
 dialog.onclick=e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  if(b.hasAttribute('data-close'))return dialog.close();
  if(b.hasAttribute('data-region')){
   selected=Number(b.dataset.region);
   feedback='';
  }else if(b.dataset.tab){page=b.dataset.tab;feedback=''}
  else if(b.dataset.action){
   accrue();
   const oldTurn=s.world.turn;
   feedback=worldAction(s,b.dataset.action,Number(b.dataset.index))||'条件已变化，请重新选择。';
   if(s.world.turn!==oldTurn)selected=-1;
   save();
   refresh();
  }
  render();
  dialog.scrollTop=0;
 };
 return (destination='map')=>{
  if(!s.school||s.battle)return;
  selected=-1;
  page=destination;
  feedback='';
  render();
  dialog.showModal();
  dialog.scrollTop=0;
 };
}
