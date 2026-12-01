'use strict';

const marketFirstChoices = {
 pay: {
  label: '付双倍价，先拿到药',
  outcome: '你交出两袋灵石。执事方谨收价的时候没有看你。你让他写了收据，折好塞进袖里。'
 },
 bargain: {
  label: '等散市再谈，赌他急着脱手',
  outcome: '方谨果然不想带着药过夜，肯按旧价卖。临走前他低声说，那笔加价是山门摊给他的。'
 },
 surety: {
  label: '请沈砚作保，留下人情',
  outcome: '沈砚替你垫了差价。方谨按规矩开了收据。沈砚没催你还钱，只说下次要你帮个忙。'
 }
};
const marketSecondChoices = {
 reveal: {
  label: '亮出修为，请他交出账册',
  outcome: '方谨认出你已结丹，当众交出了账册。但山门的人也知道你回来了。药铺伙计孟禾从此不敢再和你私下说话。'
 },
 conceal: {
  label: '藏住修为，从伙计口中打听',
  outcome: '你照旧坐在门外。孟禾认出了你，悄悄塞来账册抄本。她说真正决定涨价的人一直躲在山门里。'
 }
};

function restoreMarketStory(raw) {
 const story = {first:'', second:'', ending:''};
 if (!raw || !Object.hasOwn(marketFirstChoices, raw.first)) return story;
 story.first=raw.first;
 if (!Object.hasOwn(marketSecondChoices, raw.second)) return story;
 story.second=raw.second;
 if (Object.hasOwn(marketEndings(story), raw.ending)) story.ending=raw.ending;
 return story;
}

function marketEndings(story) {
 const oldDebt = {
  pay:'你摊开当年的收据，方谨照原数退回差价，并向被他抬过价的人逐一赔礼。',
  bargain:'你提起散市那天的约定。方谨承认自己明知谁定价却装作无能为力。他当众说出了山门的名字。',
  surety:'你请沈砚到场，把方谨欠坊市的账与当年沈砚替你付的钱一笔笔分开。沈砚收回了垫款。'
 }[story.first];
 return {
  account:{
   label:'先清旧账，再替他作证',
   outcome:oldDebt+'你将账目交给三家商铺共同见证，山门没能把账全推到他一个人头上。方谨留下来清账。'
  },
  ...(story.second==='conceal'?{
   shelter:{
    label:'用抄本追查山门，护住孟禾',
    outcome:'你借抄本找到原始账页，让上门查账的人无法追出消息来源。孟禾带人另开了一间小铺。她仍用当年在门外与人说话的口气招呼你。'
   }
  }:{
   witness:{
    label:'亮明身份，让账册在众人面前打开',
    outcome:'山门来人原想带走方谨，看见你坐在药柜旁，转而答应让商户一起查账。坊市从此知道是谁作保，几家商户慕名来找你主持公道。'
   }
  }),
  leave:{
   label:'收下赔礼，把这桩事留给他们',
   outcome:'你没有接下这场争执。方谨当夜离开坊市，药铺次日依旧开门。你走过门口时，新掌柜正低声问孟禾为什么不肯交出旧账。'
  }
 };
}

function chooseMarketStory(story, choice) {
 const stage = !story.first?'first':!story.second?'second':!story.ending?'ending':null;
 if (!stage) return null;
 const options = stage==='first'?marketFirstChoices:stage==='second'?marketSecondChoices:marketEndings(story);
 if (!Object.hasOwn(options, choice)) return null;
 story[stage]=choice;
 return options[choice].outcome;
}

function marketScene(story, reading) {
 if (!reading) return row('坊市旧账','一株药、一本账，和三次重回同一家药铺。独立故事，从炼气一路演到结婴，随时可以回来接着玩。',
  activityButton(story.ending?'回看坊市旧账':story.first?'继续坊市旧账':'开始坊市旧账','market:open'));

 if (story.ending) {
  const ending=marketEndings(story)[story.ending];
  return row('坊市旧账 · 你的结局',ending.outcome,'')+
   row('炼气 · '+marketFirstChoices[story.first].label,marketFirstChoices[story.first].outcome,'')+
   row('结丹 · '+marketSecondChoices[story.second].label,marketSecondChoices[story.second].outcome,'')+
   row('结婴 · '+ending.label,'',activityButton('回到药铺','market:close'));
 }

 const select=options=>Object.entries(options).map(([id,choice])=>activityButton(choice.label,'market:'+id)).join('');
 if (!story.first) return row('炼气 · 一株救命药',
  '天快黑了。你手里只有两袋灵石，方谨却临柜把价翻了一倍。他指了指门外的队伍，说还有人等着买。',
  select(marketFirstChoices));
 if (!story.second) {
  const recognition = {
   pay:'他摸出一本账册，说药价从来是山门定的，实在怪不得他。',
   bargain:'他竟还认得你，提起那回散市时说过的话，说山门今年又在催价。',
   surety:'他先问起沈砚。他还记得你买药那天是谁替你付的差价。'
  }[story.first];
  return row('炼气 · 当年留在坊市的事',marketFirstChoices[story.first].outcome,'')+
   row('二十年后 · 结丹重回药铺','柜台还是老样子。方谨起初没认出你，照旧请你在门外等。'+recognition,select(marketSecondChoices));
 }
 return row('结丹 · 当年留下的证据',marketSecondChoices[story.second].outcome,'')+
  row('四十年后 · 结婴归来',
   '山门来人要带走方谨，把多年的药价旧账全记在他头上。他远远认出你，推开椅子站了起来，请你留下听他说完。门外也站着几位当年买过药的人。',
   select(marketEndings(story)));
}
