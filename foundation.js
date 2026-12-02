'use strict';
const herbSources={pool:'寒潭亲采',loan:'沈砚相借',trade:'药铺换得',legacy:'早年筑基'};
const replies={
 sign:'你落笔作保，押下四枚灵石。散修许芦领了药，答应在寒潭替你采一株月露草。',
 teach:'你画下鳗巢的位置。许芦收起纸，决定自己上山。方谨把未签的保书投入炉中。',
 refuse:'你推回保书。许芦收起药方，去柜前问起了收鱼的价钱。'
};
function restoreFoundation(raw,level){
 const source=level>=8&&['pool','loan','trade'].includes(raw?.source)?raw.source:level===9?'legacy':'';
 const dawn=level===9&&(source==='legacy'||raw?.dawn===true);
 const escort=dawn&&source==='loan'&&['walking','done'].includes(raw?.escort)?raw.escort:'';
 const reply=dawn&&(source!=='loan'||escort==='done')&&Object.keys(replies).includes(raw?.reply)?raw.reply:'';
 return {source,dawn,escort,reply,returned:reply==='sign'&&raw?.returned===true};
}
function foundationVisit(){
 const f=s.foundation;
 if(f.escort==='walking'){
  f.escort='done';
  record('你护着沈砚取回父亲留在寒潭的药匣。他撕了借条，邀你回坊市喝茶。');
 }else if(f.reply==='sign'&&!f.returned){
  f.returned=true;
  s.coin+=4;
  s.moon++;
  record('许芦在寒潭等你。她还清了账，带回押金 4 灵石，另赠月露草 1 株。');
 }
}
function foundationPanel(place,launch,choice){
 const f=s.foundation;
 const actions=new Map();
 function button(id,label,run){
  actions.set(id,run);
  return activityButton(label,'foundation:'+id);
 }
 function acquire(source){
  f.source=source;
  record(herbSources[source]+' · 寒潭草入袋，冲击筑基时使用。');
 }
 const mountain=()=>launch('探山','trail');
 const shop=()=>launch('故人','shop');
 const knows=fishCaught(s,'eel')>0;
 let html='';
 if(place==='trail'){
  if(s.level===8&&!f.source&&knows){
   html=row('鳗巢旁的寒潭草','上山后循溪到寒潭，在下山前采下主药。',s.trek===2?button('pick','沿石缝采草',()=>acquire('pool')):'');
  }
  if(f.escort==='walking'||(f.reply==='sign'&&!f.returned))
   html=row(f.escort==='walking'?'沈砚随行':'许芦之约','循溪抵达寒潭，采月露草下山即可赴约。','');
  if(f.escort==='done'&&!f.reply)html=row('借条已销','沈砚请你回药铺喝茶。',button('back','回药铺',shop));
 }else if(s.level===8){
  if(f.source)html=row('寒潭草已备',herbSources[f.source]+' · 冲关时消耗一株。',button('practice','去修行',()=>launch('修行','meditate')));
  else{
   html=row('筑基主药 · 三选一',knows?'紫纹鳗在寒潭草间产卵。循溪至寒潭，采草后再下山。':'去深潭钓获紫纹鳗，可从图鉴得知采草位置。',button('find',knows?'去探山':'去钓台',knows?mountain:()=>launch('百艺','wharf')));
   html+=row('沈砚的药匣','“这株你先拿去。筑基后陪我走一趟寒潭，可好？”',button('borrow','应约借药',()=>acquire('loan')));
   const stock=fishSpecies.filter(x=>fishCount(s,x.id)>=2);
   html+=row('药铺收鱼 · 一次委托','同种灵鱼两尾换一株，不占每日悬赏次数。'+(stock.length?'选中即交付。':'鱼篓中尚无成对灵鱼。'),button('fish','去钓台',()=>launch('百艺','wharf')));
   for(const fish of stock)html+=row(fish.name,'现有 '+fishCount(s,fish.id)+' 尾',button('trade-'+fish.id,'交付两尾',()=>{
    changeFishCount(s,fish.id,-2);
    acquire('trade');
   }));
  }
 }else if(s.level===9){
  if(!f.dawn)html=row('筑基当晚','药铺已打烊，方谨留话请你明早再来。',button('sleep','歇至次日',()=>{f.dawn=true;record('翌日清晨，坊市开门了。')}));
  else if(f.source==='loan'&&f.escort!=='done')html=row('沈砚来赴约','“父亲的药匣还在潭边。我想取回来。”陪他循溪采药下山，再回药铺。',button('escort','一同上山',()=>{f.escort='walking';mountain()}));
  else if(f.reply)html=row('药铺内堂',f.returned?'许芦已还清药账，押金已退。':replies[f.reply],f.reply==='sign'&&!f.returned?button('meet','去寒潭赴约',mountain):'');
  else{
   const greeting={pool:'方谨认出了你袖上的潭泥。',loan:'沈砚把撕开的借条放在桌上。',trade:'方谨还记得你送来的两尾鱼。',legacy:'方谨听闻你早已筑基。'};
   function answer(id){
    f.reply=id;
    if(id==='sign')s.coin-=4;
    record(replies[id]);
   }
   html=row('药铺内堂',greeting[f.source]+' 掌柜起身让座。“前辈，许芦也缺一株寒潭草。您肯替她作保么？”','');
   html+=row('具名作保','押 4 灵石，现有 '+Math.floor(s.coin)+'。下次寒潭采药时结账。',s.coin>=4?button('sign','签保书',()=>answer('sign')):button('earn','去接悬赏',()=>launch('委托','jobs')));
   if(knows||f.source==='pool')html+=row('指路','把鳗巢的位置告诉她。',button('teach','画下草图',()=>answer('teach')));
   html+=row('婉拒','你与许芦素不相识。',button('refuse','推回保书',()=>answer('refuse')));
  }
 }
 if(actions.has(choice))actions.get(choice)();
 return html;
}
