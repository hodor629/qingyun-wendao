'use strict';

const fishGrades = {
 common: {name:'凡品', color:'#d0dacd', bite:2800, fight:16000, pull:.28, calm:.37, floor:.15, surge:0},
 fine: {name:'良品', color:'#a9e299', bite:2350, fight:18500, pull:.31, calm:.35, floor:.20, surge:0},
 rare: {name:'珍品', color:'#c6b4ff', bite:1750, fight:20500, pull:.34, calm:.34, floor:.22, surge:.13},
 spirit: {name:'灵品', color:'#ffcf7d', bite:1350, fight:24000, pull:.37, calm:.33, floor:.25, surge:.19}
};

const fishSpecies = [
 {id:'silver', name:'银鳞鱼', grade:'common', pulls:6, qi:3, price:5, detail:'常在钓台近岸成群游动，鳞片在晨雾里泛银。'},
 {id:'crucian', name:'苔背鲫', grade:'common', pulls:7, qi:3, price:6, detail:'沿石缝啄食水苔，浮标沉得慢。'},
 {id:'trout', name:'青溪鳟', grade:'fine', pulls:8, qi:5, price:9, detail:'喜欢溪心的急流，挂钩后会横向游动。'},
 {id:'koi', name:'赤尾锦鲤', grade:'fine', pulls:9, qi:6, price:11, detail:'尾鳍如橘火，提竿后会朝下游挣扎。'},
 {id:'eel', name:'紫纹鳗', grade:'rare', pulls:10, qi:8, price:17, detail:'在寒潭草间产卵。炼气九层时去探山，循溪至寒潭，沿石缝采草。发力时先等鱼线松下来。'},
 {id:'perch', name:'凝霜鳜', grade:'rare', pulls:11, qi:10, price:21, detail:'背鳍像薄冰，转身猛冲时会猛然拉紧鱼线。'},
 {id:'dragon', name:'赤鳞龙鲤', grade:'spirit', pulls:13, qi:15, price:34, detail:'跃水时露出赤鳞，短促的鱼讯需要及时提竿。'},
 {id:'star', name:'玄星灵鲤', grade:'spirit', pulls:14, qi:20, price:50, detail:'身带金星，鱼讯最短，遛鱼时会反复猛冲。'}
];

const fishingSpots = {
 bank: {name:'近岸', hint:'水浅流缓，常见银鳞鱼与苔背鲫。', target:[.63,.63],
  weights:{silver:34,crucian:24,trout:8,koi:4}},
 current: {name:'急流', hint:'溪心水急，多见青溪鳟与赤尾锦鲤。', target:[.76,.55],
  weights:{silver:6,trout:24,koi:18,perch:5,dragon:2}},
 pool: {name:'深潭', hint:'潭底藏着鳗、鳜，也是寻觅灵鲤的地方。', target:[.86,.60],
  weights:{koi:8,eel:22,perch:14,dragon:7,star:3}}
};
const fishById = new Map(fishSpecies.map(fish=>[fish.id,fish]));
const fishingPools = Object.fromEntries(Object.entries(fishingSpots).map(([id,spot])=>{
 const entries=Object.entries(spot.weights);
 return [id,{entries,total:entries.reduce((sum,[,weight])=>sum+weight,0)}];
}));

function drawFish(spotId='bank',random=Math.random){
 const {entries,total}=fishingPools[spotId];
 let ticket=random()*total;
 for(const [id,weight] of entries){
  ticket-=weight;
  if(ticket<0)return fishById.get(id);
 }
 return fishById.get(entries.at(-1)[0]);
}

function fishHabitats(id){
 return Object.values(fishingSpots).filter(spot=>spot.weights[id]).map(spot=>spot.name).join('、');
}

function fishCount(state, id) {
 return state.bridgeHub.fishBag?.[id] || 0;
}

function fishCaught(state, id) {
 return state.bridgeHub.fishRecord?.[id] || 0;
}

function changeFishCount(state, id, difference) {
 const bag = state.bridgeHub.fishBag ??= {};
 bag[id] = fishCount(state, id) + difference;
}

function fishIcon(fish, locked = false) {
 const index = fishSpecies.indexOf(fish);
 return atlasIcon(index,'fish-icon'+(locked?' fish-locked':''));
}

function atlasIcon(index, type) {
 const x = index % 4 * 100 / 3;
 const y = index < 4 ? 0 : 100;
 return `<i class="game-icon ${type}" style="--fish-x:${x}%;--fish-y:${y}%" aria-hidden="true"></i>`;
}
