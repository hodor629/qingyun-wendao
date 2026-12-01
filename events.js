/* Artwork-space cues. Canvas is mounted only when a gameplay action fires. */
const SceneEvents = (() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const palette={fire:'#ffb064',jade:'#86f2cf',water:'#9beeff',gold:'#ffd492',rose:'#ffbdc8',stone:'#e3c0a2'};
 const cues={
  origin:['scroll','gold','身世入卷'],school:['seal','jade','道途初定'],
  accept:['scroll','gold','揭下委托'],drop:['scroll','stone','归还委托'],claim:['coins','gold','交差结赏'],
  trek:['walk','jade','循栈道入山'],retreat:['walk','stone','踏上归途'],stream:['leaf','jade','采下药草'],
  harvest:['leaf','jade','拾得月露'],fox:['paw','rose','灵狐获救'],feed:['paw','rose','灵狐亲近'],foxguard:['seal','jade','灵狐改阵'],
  cast:['cast','water','抛竿入水'],bite:['splash','water','鱼讯'],reel:['fish','water','银鳞出水'],miss:['splash','water','涟漪散去'],sellfish:['coins','gold','鱼篓易主'],
  dig:['hammer','stone','敲开石脉'],empty:['hammer','stone','石屑落下'],trail:['seal','jade','藏印响应'],treasure:['chest','gold','宝匣开启'],
  kindle:['brew','fire','点燃炉火'],stoke:['brew','gold','温养丹炉'],
  heat:['brew','fire','刃尖烧红'],strike:['hammer','fire','金铁相击'],
  tonic:['brew','fire','回春散成'],brew:['brew','gold','筑基丹成'],forge:['quench','water','兵器淬成'],
  route:['scroll','gold','剑谱有续'],dry:['brew','fire','烘去书页湿气'],letter:['scroll','rose','展开来信'],sect:['gate','gold','山门开礼'],wander:['walk','stone','踏上散修之路'],
  buyore:['coins','gold','换得矿砂'],buymoon:['leaf','jade','月露入囊'],sell:['coins','gold','药材成交'],
  sit:['orbit','jade','引气入体'],rise:['seal','gold','破境成功'],mind:['scroll','jade','心法参悟'],intent:['seal','jade','剑意凝神'],farm:['leaf','jade','灵田新垦'],work:['scroll','gold','修行安排已记'],
  ruinStart:['gate','stone','古墟现门'],ruin:['seal','jade','机关应声'],ruinDone:['scroll','gold','取得古墟地图'],
  blocked:['seal','stone','条件不足'],wrong:['seal','stone','机关未响应'],hit:['slash','gold','挥刃'],skill:['slash','jade','神通出手'],guard:['seal','jade','护身'],heal:['orbit','jade','回春'],win:['coins','gold','斗法获胜'],lose:['slash','rose','斗法落败'],flee:['walk','stone','退离战场']
 };
 const anchors={委托:[.43,.49],探山:[.46,.57],斗法:[.52,.56],百艺:[.73,.525],丹器:[.17,.415],故人:[.47,.58],宗门:[.5,.54],修行:[.5,.57]};
 let playing,frame=0,labelTimer=0;
 function trace(ctx,points){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}
 function ring(c,x,y,r,flat=1){c.beginPath();c.ellipse(x,y,Math.max(.1,r),Math.max(.1,r*flat),0,0,Math.PI*2);c.stroke()}
 function draw(c,kind,p){
  const q=1-p, lift=-38*p;
  switch(kind){
   case 'cast':c.beginPath();c.moveTo(-65,26);c.quadraticCurveTo(-25,-75,38*p,lift+32);c.stroke();c.fillRect(38*p-2,lift+27,4,9);break;
   case 'fish':c.save();c.translate(0,-63*Math.sin(p*Math.PI));c.rotate(-.5+p*1.3);ring(c,0,0,23,.36);trace(c,[[19,0],[35,-11],[33,11],[19,0]]);c.fillRect(-13,-2,3,3);c.restore();ring(c,0,0,8+p*45,.23);break;
   case 'splash':case 'miss':for(let i=0;i<3;i++)ring(c,0,0,5+(p+i*.15)*60,.24);break;
   case 'brew':{const glow=c.createRadialGradient(0,0,2,0,0,58);glow.addColorStop(0,'#ffe69eb0');glow.addColorStop(1,'#ff5e1800');c.fillStyle=glow;c.fillRect(-58,-58,116,116);c.beginPath();c.moveTo(-23,12);c.quadraticCurveTo(-38,-4,-7,-37);c.quadraticCurveTo(-5,-12,7,-20);c.quadraticCurveTo(37,1,20,16);c.stroke();ring(c,0,-44*p,4+3*Math.sin(Math.PI*p));break}
   case 'quench':for(let i=0;i<4;i++)ring(c,0,0,5+(p+i*.13)*48,.23);for(let i=0;i<4;i++)ring(c,(i-1.5)*13,-p*(48+i%2*21),5+p*9,.72);break;
   case 'hammer':c.save();c.rotate(-1.25+Math.min(1,p*3)*1.65);c.strokeRect(-8,-56,31,12);c.fillRect(4,-45,4,41);c.restore();trace(c,[[-26,12],[0,5],[25,12]]);break;
   case 'scroll':{const size=9+54*Math.min(1,p*3);c.fillStyle='#ebd498';c.fillRect(-size/2,-19,size,37);c.strokeStyle='#805c3e';for(let i=0;i<3;i++)trace(c,[[-size*.32,-9+i*9],[size*.25,-9+i*9]]);break}
   case 'coins':for(let i=0;i<6;i++){let x=(i-2.5)*13, y=-Math.sin(p*Math.PI)*(18+i%3*14);ring(c,x,y,6,.45+.5*Math.abs(Math.sin(i+p*9)));c.fillRect(x-1,y-1,2,2)}break;
   case 'leaf':for(let i=0;i<4;i++){c.save();c.translate((i-1.5)*14,lift+i*2);c.rotate(i*1.8+p);ring(c,0,0,9,.37);trace(c,[[-10,0],[9,0]]);c.restore()}break;
   case 'paw':c.fillRect(-2,6,4,2);ring(c,0,7,10,.65);for(let i=0;i<4;i++)ring(c,(i-1.5)*8,-7-Math.sin(i)*4,3,1.2);break;
   case 'gate':c.strokeRect(-27,-29,54,59);c.strokeRect(-24-p*12,-25,23*q+2,50);c.strokeRect(1+p*12,-25,23*q+2,50);break;
   case 'walk':for(let i=0;i<4;i++)if(p>i*.16){c.save();c.rotate(-.27);ring(c,(i-1.5)*12,17-i*10,3,1.8);c.restore()}break;
   case 'chest':c.strokeRect(-25,-4,50,21);c.save();c.translate(0,-p*21);c.strokeRect(-25,-13,50,9);c.restore();ring(c,0,4,3);break;
   case 'slash':c.beginPath();c.moveTo(-52+38*p,22);c.quadraticCurveTo(4,-38,55,-14-20*p);c.stroke();break;
   case 'orbit':case 'seal':ring(c,0,0,13+39*p,.69);ring(c,0,0,12+25*p,.36);c.save();c.rotate(p*2);trace(c,[[-14,0],[0,-15],[14,0],[0,15],[-14,0]]);c.restore();break;
  }
 }
 function play(key,mode,options={}){
  const entry=cues[key];if(!entry)return;
  const [kind,color,text]=entry;
  const root=document.querySelector('#crossing');if(!root||root.hidden)return;
  if(playing)playing.remove();cancelAnimationFrame(frame);clearTimeout(labelTimer);
  const layer=document.createElement('div');layer.className='eventLayer';layer.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.textContent=text;layer.append(label);
  const room=root.querySelector('#rooms:not([hidden])'),art=room?.querySelector('.scBg');
  const viewport=mode&&!options.center?room?.querySelector('.scStage'):null;
  (viewport||root).append(layer);playing=layer;
  const board=(viewport||root).getBoundingClientRect();
  const onObject=viewport&&art?.naturalWidth;
  let [ax,ay]=anchors[mode]||[.5,.53];
  if(mode==='百艺'&&['dig','empty'].includes(key)){ax=.55;ay=.47}
  if(mode==='百艺'&&['trail','treasure'].includes(key)){ax=.64;ay=.225}
  if(mode==='丹器'&&room?.dataset.art==='forge'){ax=.62;ay=.47}
  if(options.impact){ax=options.impact==='left'?.25:.73;ay=.49}
  const rect=onObject?art.getBoundingClientRect():board;
  const roof=board.height-(viewport?42:92);
  const floor=viewport?38:110;
  const x=Math.max(46,Math.min(board.width-46,rect.left-board.left+rect.width*ax));
  const y=Math.max(floor,Math.min(roof,rect.top-board.top+rect.height*ay));
  layer.style.left=x+'px';layer.style.top=y+'px';
  if(reduced.matches){labelTimer=setTimeout(()=>layer.remove(),1000);return}
  const canvas=document.createElement('canvas');canvas.width=224;canvas.height=224;layer.prepend(canvas);
  const c=canvas.getContext('2d');if(!c){labelTimer=setTimeout(()=>layer.remove(),1000);return}
  const start=performance.now(), duration=options.short?640:1050;
  function paint(time){
   const p=Math.min(1,Math.max(0,(time-start)/duration));c.clearRect(0,0,224,224);c.save();c.translate(112,112);
   c.globalAlpha=Math.min(1,p*12)*(1-Math.max(0,p-.66)/.34);c.strokeStyle=palette[color];c.fillStyle=palette[color];
   c.shadowColor=palette[color];c.shadowBlur=9;c.lineWidth=2;
   draw(c,kind,p);if(!['scroll','walk'].includes(kind))for(let i=0;i<11;i++){const a=i*2.4;c.fillRect(Math.cos(a)*p*(24+i%3*9),Math.sin(a)*p*30-12*p,2,2)}
   c.restore();if(p<1&&layer.isConnected)frame=requestAnimationFrame(paint);else layer.remove();
  }
  frame=requestAnimationFrame(paint);
 }
 function clear(){if(playing)playing.remove();cancelAnimationFrame(frame);clearTimeout(labelTimer)}
 return {play,clear};
})();
