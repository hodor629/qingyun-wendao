'use strict';

const activityTabs = {
 委托: [['board','悬赏木榜'],['jobs','手中委托']],
 探山: [['trail','寻药径'],['ridge','青石岭'],['tower','镇妖塔'],['ruins','沉星古墟']],
 斗法: [['arena','论剑台'],['ape','石猿试炼'],['tower','镇妖塔']],
 百艺: [['wharf','垂钓'],['mine','辨矿'],['marks','寻宝'],['fishmonger','鱼贩']],
 丹器: [['kiln','炼丹炉'],['forge','锻器坊']],
 故人: [['story','茶席叙旧'],['shop','坊市药铺'],['fox','灵狐']],
 宗门: [['gate','拜访山门'],['journal','人物纪事']],
 修行: [['meditate','蒲团吐纳'],['mind','剑意参悟'],['fields','洞府灵田']]
};

function availableActivities(mode) {
 return activityTabs[mode].filter(([key]) => ({
  ruins: s.level>=9 && !s.trek,
  fox: s.pet,
  ridge: mode!=='探山'||!s.trek,
  tower: mode!=='探山'||!s.trek
 }[key] ?? true));
}

function cultivationActivity(page) {
 if(page==='mind')return '<div class="quiet-stat">'+entranceIcon('mind')+'<div><h2>心法 '+s.mind+' 阶</h2><p>可用 '+Math.floor(s.intent)+' 剑意</p></div></div><div class="actions">'+
  action('耗 '+mindPrice()+' 灵石参悟','mind')+activityButton('耗 12 剑意参悟','intent')+'</div>';
 if(page==='fields')return '<div class="quiet-stat">'+entranceIcon('fields')+'<div><h2>灵田 '+s.farm+' 阶</h2><p>扩建提高采药和吐纳收益。</p></div>'+action('开田 · 8 灵石','farm')+'</div>'+
  '<fieldset class="field-work"><legend>离线安排 · 最多八小时</legend><div class="actions">'+
  ['吐纳','采药','采矿'].map(name=>'<button data-act="work:'+name+'" aria-pressed="'+(s.work===name)+'">'+name+'</button>').join('')+'</div></fieldset>';
 const title=s.level?titles[s.level]:'炼气一层';
 return '<div class="cultivation-console"><div class="console-realm">'+entranceIcon('meditate')+'<div><h2>'+title+' · '+s.school+'</h2><p>剑意 '+Math.floor(s.intent)+'</p></div></div>'+
  '<div class="activity-meter"><label>修为 <span id="roomQiValue">'+Math.floor(s.qi)+' / '+requirement()+'</span><progress id="roomQi" max="'+requirement()+'" value="'+s.qi+'"></progress></label></div>'+
  '<div class="actions">'+action('凝神吐纳','sit',true)+action(s.level===8?'冲击筑基':s.level===11?'冲击结丹':'突破境界','rise')+activityButton('云州山河志','world')+'</div>'+
  '<p id="roomRiseHint" class="rise-hint">'+breakthroughBlocker()+'</p></div>';
}

const craftRecipes = {
 tonic: {label:'回春散', cost:()=>({grass:2}), steps:[['点燃炉火','炉火已起，把药材炼成药液。','kindle'],['温火炼药','药香已透出炉盖，准备收药。','stoke'],['揭盖收药','','tonic']]},
 brew: {label:'筑基丹', cost:()=>({grass:3, moon:1}), steps:[['点燃炉火','炉火已起，月露草入炉。','kindle'],['调火凝丹','炉中丹光已经凝成，准备开炉。','stoke'],['开炉取丹','','brew']]},
 ward: {label:'护脉丹', fish:'eel', cost:()=>({grass:2}), steps:[['点燃炉火','紫纹鳗与药草一同入炉。','kindle'],['温火凝丹','丹纹已成，可以开炉。','stoke'],['开炉取丹','','ward']]},
 moonward: {label:'月华护脉丹方', fish:'eel', minFloor:towerRecipeFloor, cost:()=>({moon:1}), steps:[['点燃炉火','以月露草凝聚丹气。','kindle'],['温火凝丹','炉中凝出两枚护脉丹。','stoke'],['开炉取丹','','moonward']]},
 forge: {label:'淬炼兵器', cost:()=>({ore:2, coin:forgePrice()}), steps:[['入炉烧刃','刃尖已经烧红，可以落锤。','heat'],['挥锤锻打','锤落火星四溅，准备淬火。','strike'],['入水淬刃','','forge']]}
};

function canCraft(recipe) {
 return s.tower>=(recipe.minFloor||0)
  && (!recipe.fish||fishCount(s,recipe.fish)>0)
  && Object.entries(recipe.cost()).every(([id,count]) => s[id] >= count);
}

function craftActivity(page, task) {
 if(!task){
  if(page==='forge')return '<div class="forge-console"><div class="quiet-stat">'+entranceIcon('forge')+
   '<div><h2>兵器 '+s.weapon+' 阶</h2><p>现有 '+Math.floor(s.ore)+' 矿砂、'+s.coin+' 灵石</p></div></div>'+
   '<p>淬炼需要 2 矿砂和 '+forgePrice()+' 灵石。</p>'+activityButton('备料淬炼','craft:forge')+'</div>';
  return '<p class="ingredient-stock">药草 '+Math.floor(s.grass)+' · 月露草 '+s.moon+
   ' · 紫纹鳗 '+fishCount(s,'eel')+' · 护脉丹 '+s.ward+'</p><div class="recipe-book">'+
   [['回春散','2 药草','tonic',4],['筑基丹','3 药草 + 1 月露草','brew',5],['护脉丹','2 药草 + 1 紫纹鳗','ward',5],
    ['月华护脉丹方','1 月露草 + 1 紫纹鳗，可炼 2 枚护脉丹','moonward',5]].map(([label,cost,id,sprite])=>
    '<article>'+atlasIcon(sprite,'supply-icon')+'<h2>'+label+'</h2><p>'+cost+'</p>'+(id==='moonward'&&s.tower<towerRecipeFloor?'<p>首通镇妖塔第 3 层解锁。</p>':activityButton(id==='moonward'?'用月华丹方炼药':'备料炼'+label,'craft:'+id))+
    '</article>').join('')+'</div>'+row('护脉丹材料','紫纹鳗可在深潭钓获，也可用 1 点委托功绩兑换。当前功绩 '+bountyCredit()+'。',
    activityButton('前往钓台','nav:百艺')+activityButton('去接委托','nav:委托')+activityButton('换一尾紫纹鳗','wardtrade'));
 }
 const recipe=craftRecipes[task.id];
 const phase=recipe.steps[task.step];
 return '<div class="craft-console"><h2>'+recipe.label+'</h2><ol class="craft-steps">'+
  recipe.steps.map(([label],i)=>'<li'+(i===task.step?' aria-current="step"':i<task.step?' class="done"':'')+'>'+label+'</li>').join('')+
  '</ol><p>完成最后一道工序后扣除材料。</p><div class="actions">'+activityButton(phase[0],'craftstep')+activityButton('取消','craftcancel')+'</div></div>';
}

function activityButton(label,id) {
 return '<button data-hub="'+id+'">'+label+'</button>';
}

const activityIconKeys = {
 委托:'board', 探山:'trail', 斗法:'arena', 百艺:'wharf',
 丹器:'kiln', 故人:'story', 宗门:'gate', 修行:'meditate'
};
const entranceIcons = {
 board:['main',0], trail:['main',1], arena:['main',2], wharf:['main',3],
 kiln:['main',4], story:['main',5], gate:['main',6], meditate:['main',7],
 mine:['tools',0], marks:['tools',1], fishmonger:['tools',2], forge:['tools',3],
 ape:['tools',4], tower:['tools',5], journal:['tools',6], fields:['tools',7],
 letter:['extras',0], shop:['extras',1], fox:['extras',2], ridge:['extras',3],
 ruins:['extras',4], mind:['extras',5], jobs:['extras',6], seal:['extras',7]
};

function entranceIcon(id) {
 const [sheet,index]=entranceIcons[id];
 return atlasIcon(index,'entrance-icon entrance-'+sheet);
}

function activityTile(label,id,icon) {
 return '<button type="button" class="activity-tile" data-hub="'+id+'">'+entranceIcon(icon)+
  '<span><strong>'+label+'</strong></span></button>';
}
