'use strict';

const supplies = [
 ['coin','灵石'], ['grass','药草'], ['ore','矿砂'],
 ['moon','月露草'], ['tonic','回春散'], ['pills','筑基丹']
];

function openBag() {
 accrue();
 const slots = supplies.map(([id, name],index) => itemSlot(name, Math.floor(s[id]), atlasIcon(index,'supply-icon')));
 for (const fish of fishSpecies) {
  const quantity = fishCount(s, fish.id);
  if (quantity) slots.push(itemSlot(fish.name, quantity, fishIcon(fish), fishGrades[fish.grade].color));
 }
 if(s.level===8&&s.foundation.source)slots.push(itemSlot('寒潭草',1,atlasIcon(3,'supply-icon'),'#88eddf'));
 if (s.ward) slots.push(itemSlot('护脉丹', s.ward, atlasIcon(5,'supply-icon')));
 if (s.ruins === 4) slots.push(itemSlot('古墟地图', 1, atlasIcon(6,'supply-icon')));
 const size = Math.max(12, Math.ceil(slots.length / 4) * 4);
 while (slots.length < size) slots.push('<li class="bag-empty" aria-hidden="true"></li>');
 $('inventory').innerHTML = slots.join('');
 $('equipment').textContent = '兵器 '+s.weapon+' 阶 · 功法 '+s.mind+' 阶 · 灵田 '+s.farm+' 阶'+(s.pet?' · 寒潭灵狐随行':'');
 $('bag').showModal();
}

function itemSlot(name, quantity, icon, color = '#ead6a8') {
 return `<li style="--item-color:${color}">${icon}<span>${name}</span><b>×${quantity}</b></li>`;
}

function openFishBook() {
 const discovered = fishSpecies.filter(({id}) => fishCaught(s, id)).length;
 $('collectionProgress').textContent = '已收录 '+discovered+' / '+fishSpecies.length;
 $('fishCollection').innerHTML = fishSpecies.map(fish => {
  const count = fishCaught(s, fish.id);
  const grade = fishGrades[fish.grade];
  return `<li class="${count ? 'discovered' : ''}" style="--item-color:${grade.color}">${fishIcon(fish, !count)}
    <div><span class="item-grade">${grade.name}</span>
    <h3>${count ? fish.name : '未发现'}</h3>
    <p>${count ? fish.detail : '钓获后解锁鱼种名称。'}</p>
    <p class="fish-habitat">栖息地 · ${fishHabitats(fish.id)}</p>
    ${count ? '<small>累计钓获 '+count+' · 可售 '+fish.price+' 灵石</small>' : ''}</div></li>`;
 }).join('');
 $('fishBook').showModal();
}

function openSave() {
 $('saveDialog').returnValue = '';
 $('filemsg').textContent = '进度自动保存在本浏览器。可导出后在另一台设备导入。';
 $('saveDialog').showModal();
}
