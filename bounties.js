'use strict';

const dailyBountyLimit = 3;
const bounties = [
 {id:'catch', name:'渔家晚炊', desc:'给炊烟巷的婆婆送一条银鳞鱼。', mode:'百艺', page:'wharf', icon:'wharf', fish:'silver', amount:1, reward:12},
 {id:'mine', name:'旧渡口修缆', desc:'给船工送两份矿砂，修好渡船的铁环。', mode:'百艺', page:'mine', icon:'mine', item:'ore', amount:2, reward:14},
 {id:'hunt', name:'石岭除患', desc:'接单后赢一场斗法，让商队安心过山。', mode:'斗法', page:'ape', icon:'arena', metric:'wins', reward:18},
 {id:'maps', name:'山神旧藏', desc:'接单后循着残图，找到三处藏印并打开宝匣。', mode:'百艺', page:'marks', icon:'marks', metric:'finds', reward:25},
 {id:'herbs', name:'药寮补给', desc:'给桃溪药师送三株药草。', mode:'探山', page:'trail', icon:'shop', item:'grass', amount:3, reward:16},
 {id:'pond', name:'寒潭访踪', desc:'接单后去寒潭采一次月露草，把见闻报给悬赏堂。', mode:'探山', page:'trail', icon:'trail', metric:'visits', reward:18},
 {id:'crucian', name:'溪桥鱼羹', desc:'给溪桥的厨娘送一尾苔背鲫。', mode:'百艺', page:'wharf', icon:'fishmonger', fish:'crucian', amount:1, reward:13},
 {id:'tonic', name:'行商备药', desc:'给远行的商队送一包回春散。', mode:'丹器', page:'kiln', icon:'kiln', item:'tonic', amount:1, reward:17}
];
const bountyById = new Map(bounties.map(bounty=>[bounty.id,bounty]));

function bountyDay(time = Date.now()){
 return new Date(time+8*60*60*1000).toISOString().slice(0,10);
}

function restoreBountyBoard(raw){
 if(!raw||typeof raw.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(raw.day))return;
 const ids=(values)=>Array.isArray(values)?[...new Set(values.filter(id=>bountyById.has(id)))].slice(0,dailyBountyLimit):[];
 const offers=ids(raw.offers);
 if(offers.length!==dailyBountyLimit)return;
 return {day:raw.day,offers,taken:ids(raw.taken).filter(id=>offers.includes(id))};
}

function drawBountyBoard(active,day=bountyDay(),random=Math.random){
 const pool=bounties.filter(bounty=>bounty.id!==active).map(bounty=>bounty.id);
 const offers=[];
 while(offers.length<dailyBountyLimit)offers.push(pool.splice(Math.floor(random()*pool.length),1)[0]);
 return {day,offers,taken:[]};
}

function bountyMetric(bounty,state){
 if(bounty.metric==='finds')return state.bridgeHub.finds||0;
 return state[bounty.metric]||0;
}

function bountyReady(bounty,state){
 if(bounty.metric)return bountyMetric(bounty,state)>(state.bridgeHub.base||0);
 if(bounty.fish)return fishCount(state,bounty.fish)>=bounty.amount;
 return state[bounty.item]>=bounty.amount;
}

function turnInBounty(bounty,state){
 if(!bountyReady(bounty,state))return false;
 if(bounty.fish)changeFishCount(state,bounty.fish,-bounty.amount);
 if(bounty.item)state[bounty.item]-=bounty.amount;
 state.bridgeHub.done++;
 state.bridgeHub.job='';
 state.coin+=bounty.reward;
 state.qi+=bounty.reward;
 return true;
}
