// Each workspace has its own artwork and an in-flow scene viewport.
const SCENE_ART={
 sit:'art/scenes/hero-sit.webp',
 swords:'art/scenes/swords.webp'
};
// fy anchors the view to the main subject in the portrait artwork.
// focus：[素材, 图内 x, 图内 y, 屏高占比, 类型]
const scenePlans={
 '委托':{slug:'board',name:'听雨悬赏堂',fx:'dust',tint:'244,214,150',cam:{z:1.00,fy:.49,ay:.53},
  focus:[]},
 '探山':{slug:'trail',name:'云雾山栈道',fx:'mist',tint:'207,232,228',cam:{z:1.00,fy:.55,ay:.56},
  focus:[]},
 '斗法':{slug:'arena',name:'凌霄论剑台',fx:'spark',tint:'203,214,255',cam:{z:1.00,fy:.49,ay:.53},
  focus:[['swords',.50,.43,.11,'swords']]},
 '百艺':{slug:'wharf',name:'听溪渡',fx:'water',tint:'191,246,231',cam:{z:1.00,fy:.525,ay:.79},
  focus:[]},
 '丹器':{slug:'kiln',name:'赤霞丹房',fx:'ember',tint:'255,186,122',cam:{z:1.00,fy:.415,ay:.65},
  focus:[]},
 '故人':{slug:'tea',name:'桃溪茶寮',fx:'petal',tint:'255,214,207',cam:{z:1.00,fy:.57,ay:.58},
  focus:[]},
 '宗门':{slug:'sect',name:'青岚朝天门',fx:'mist',tint:'211,226,238',cam:{z:1.00,fy:.50,ay:.56},
  focus:[]},
 '修行':{slug:'cave',name:'月华剑窟',fx:'qi',tint:'168,255,224',cam:{z:1.00,fy:.55,ay:.64},
  focus:[['sit',.50,.565,.19,'sit']]}
};

const sceneVariants = {
 mine:{slug:'mine',name:'水边矿脉',fx:'mist',tint:'191,246,231',cam:{z:1,fy:.47,ay:.70},
  focus:[]},
 forge:{slug:'forge',name:'赤霞锻器坊',fx:'ember',tint:'255,175,105',cam:{z:1,fy:.47,ay:.72},
  focus:[]}
};

// Reuse the decoded image itself when returning to a recent scene.
const roomArt = new Map();
function loadRoomArt(slug, lowPriority = false){
 if(roomArt.has(slug)){
  const entry=roomArt.get(slug);
  roomArt.delete(slug);
  roomArt.set(slug,entry);
  if(!lowPriority)entry.image.fetchPriority='high';
  return entry;
 }
 const image=new Image();
 image.className='scBg';image.alt='';image.setAttribute('aria-hidden','true');
 image.decoding='async';image.draggable=false;
 image.fetchPriority=lowPriority?'low':'high';
 const entry={image,ready:false,loaded:null};
 entry.loaded=new Promise(resolve=>{
  image.onload=async()=>{
   await image.decode().catch(()=>{});
   entry.ready=true;
   resolve(image);
  };
  image.onerror=()=>{
   if(roomArt.get(slug)===entry)roomArt.delete(slug);
   resolve(null);
  };
 });
 roomArt.set(slug,entry);
 if(roomArt.size>6)roomArt.delete(roomArt.keys().next().value);
 image.src='art/rooms/'+slug+'.webp?v=16';
 return entry;
}

function makeScenes(root){
 const stage=document.createElement('section');stage.id='rooms';stage.hidden=true;
 stage.innerHTML='<div class="roomName"><small></small><h1 id="sceneTitle"></h1></div>'+
  '<div class="scStage">'+
  '<img class="scBg" alt="" aria-hidden="true">'+
  '<div class="scActors"></div>'+
  '<i class="scFog" aria-hidden="true"></i><i class="scLight" aria-hidden="true"></i>'+
  '<canvas class="weather"></canvas></div>';
 root.append(stage);

 let bg=stage.querySelector('.scBg');
 const weather=stage.querySelector('.weather'),
  viewport=stage.querySelector('.scStage'),actors=stage.querySelector('.scActors'),
  nameSmall=stage.querySelector('small'),nameH1=stage.querySelector('h1'),
  ctx=weather.getContext('2d'),quiet=matchMedia('(prefers-reduced-motion: reduce)');

 let room='',plan=null,raf=0,layoutFrame=0,token=0,prev=0,w=1,h=1;
 let imgW=860,imgH=1528, effectX=0,effectY=0;

 function view(){
  const cam=plan.cam;
  const s0=Math.max(w/imgW,h/imgH);
  const dw=imgW*s0*cam.z,dh=imgH*s0*cam.z;
  let ox=(w-dw)/2,oy=Math.min(.72,cam.ay)*h-cam.fy*dh;
  ox=Math.min(0,Math.max(w-dw,ox));
  oy=Math.min(0,Math.max(h-dh,oy));
  return {dw,dh,ox,oy};
 }

 function queueLayout(){
  if(!room||layoutFrame)return;
  layoutFrame=requestAnimationFrame(()=>{
   layoutFrame=0;
   if(!room)return;
   const bounds=viewport.getBoundingClientRect();
   w=Math.max(1,bounds.width);h=Math.max(1,bounds.height);
   const rasterW=Math.ceil(w*.7),rasterH=Math.ceil(h*.7);
   if(weather.width!==rasterW||weather.height!==rasterH){
    weather.width=rasterW;weather.height=rasterH;
   }
   ctx.setTransform(rasterW/w,0,0,rasterH/h,0,0);
   const v=view();
   bg.style.width=v.dw+'px';bg.style.height=v.dh+'px';bg.style.left=v.ox+'px';bg.style.top=v.oy+'px';
   const mx=x=>v.ox+x*v.dw,my=y=>v.oy+y*v.dh;
   effectX=w*.5;effectY=h*.72;
   [...actors.children].forEach((actor,i)=>{
    const [,x,y,height,kind]=plan.focus[i],actorHeight=Math.round(height*v.dh);
    actor.style.left=mx(x)+'px';actor.style.top=my(y)+'px';actor.style.height=actorHeight+'px';
    if(kind==='sit'){effectX=mx(x);effectY=my(y)-actorHeight*.14}
   });
  });
 }

 function frame(ms){
  if(!room||document.hidden)return;
  raf=requestAnimationFrame(frame);
  if(ms-prev<48)return;prev=ms;
  const t=ms/1000;
  ctx.clearRect(0,0,w,h);
  if(quiet.matches)return;
  const {fx,tint}=plan;
  const cx=effectX,cy=effectY;
  ctx.save();
  if(fx==='qi'){
   for(let i=0;i<3;i++){
    const u=(t*.16+i/3)%1,rr=w*.09+u*w*.20,a=1-u;
    ctx.strokeStyle='rgba(168,255,224,'+(a*.5)+')';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(cx,cy,rr,rr*.30,0,0,7);ctx.stroke();
   }
   for(let i=0;i<16;i++){
    const u=(i/16+t*.09)%1,ang=i*2.4+t,r=(1-u)*w*.19;
    ctx.fillStyle='rgba(200,255,236,'+(.15+u*.7)+')';ctx.shadowBlur=9;ctx.shadowColor='#7dffcf';
    ctx.beginPath();ctx.arc(cx+Math.cos(ang)*r,cy-h*.04-Math.sin(ang)*r*.42,1+u*1.7,0,7);ctx.fill();
   }
   ctx.restore();return;
  }
  const pal={dust:'244,214,150',spark:'203,214,255',water:'191,246,231',ember:'255,186,122',petal:'255,214,207'};
  const col=pal[fx]||tint;
  for(let i=0;i<18;i++){
   let u=(i*.618+t*(fx==='mist'?.022:.075))%1,x=((i*83.7)%100)/100*w,y=h*(.10+.90*(1-u));
   if(fx==='mist'){
    if(i>3)break;
    x=(u*1.6-.35)*w;y=h*(.24+i*.068);
    const g=ctx.createRadialGradient(x,y,0,x,y,w*.26);
    g.addColorStop(0,'rgba('+tint+',.10)');g.addColorStop(1,'rgba('+tint+',0)');
    ctx.fillStyle=g;ctx.fillRect(x-w*.27,y-w*.27,w*.54,w*.54);continue;
   }
   ctx.fillStyle='rgba('+col+','+(.45+u*.45)+')';
   if(fx==='water'){
    ctx.strokeStyle='rgba('+col+','+(.5-u*.35)+')';ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(x,h*(.52+.24*(i%7)/7),3+u*13,1.1,0,0,7);ctx.stroke();continue;
   }
   if(fx==='ember'){
    x=w*(.5+.10*Math.sin(i+t*.9))+Math.sin(t*1.7+i)*6;y=h*(.72-.48*u);
    ctx.shadowBlur=12;ctx.shadowColor='rgba(255,170,90,.9)';
    ctx.beginPath();ctx.arc(x,y,.9+u*2.1,0,7);ctx.fill();continue;
   }
   if(fx==='spark'){
    x=w*(.24+.52*((i*37)%100)/100)+Math.sin(t+i)*9;y=h*(.80-.60*u);
    ctx.beginPath();ctx.ellipse(x,y,.9,2.2+u*2,0,0,7);ctx.fill();continue;
   }
   if(fx==='petal'){
    y=u*h*.94;x=((i*61)%100)/100*w+Math.sin(t*1.3+i)*16;
    ctx.beginPath();ctx.ellipse(x,y,2.6,1.1,t+i,0,7);ctx.fill();continue;
   }
   ctx.beginPath();ctx.arc(x,y,.8+u*1.6,0,7);ctx.fill();
  }
  ctx.restore();
 }

 function start(){
  cancelAnimationFrame(raf);prev=0;
  if(room&&!document.hidden&&!quiet.matches)raf=requestAnimationFrame(frame);
  else ctx.clearRect(0,0,w,h);
 }

 const observer=new ResizeObserver(queueLayout);
 observer.observe(viewport);
 quiet.addEventListener('change',start);
 document.addEventListener('visibilitychange',start);

 return {
  enter(key,page){
   const next=sceneVariants[page]||scenePlans[key];
   if(key===room&&next===plan){queueLayout();return}
   room=key;plan=next;
   const seq=++token;
   stage.hidden=false;
   stage.dataset.sys=key;stage.dataset.art=plan.slug;stage.style.setProperty('--tint',plan.tint);
   nameSmall.textContent='云州 · '+key;nameH1.textContent=plan.name;
   actors.replaceChildren();
   plan.focus.forEach(([artKey,x,y,hgt,kind])=>{
    const im=new Image();im.className='scAct '+kind;
    im.src=SCENE_ART[artKey];im.alt='';im.decoding='async';im.draggable=false;actors.append(im);
   });
   const art=loadRoomArt(next.slug);
   const useArt=image=>{
    if(token!==seq)return;
    if(image){
     imgW=image.naturalWidth;imgH=image.naturalHeight;
     if(image!==bg){bg.replaceWith(image);bg=image}
    }
    stage.removeAttribute('data-loading');
    queueLayout();
   };
   if(art.ready)useArt(art.image);
   else {
    stage.setAttribute('data-loading','');
    queueLayout();
    art.loaded.then(useArt);
   }
   start();
  },
  exit(){
   room='';token++;
   cancelAnimationFrame(raf);cancelAnimationFrame(layoutFrame);layoutFrame=0;
   stage.hidden=true;
  },
  active(){return room}
 };
}

function warmScenes(){
 const queue=['board','trail','arena','wharf','kiln'];
 const schedule=callback=>{
  if('requestIdleCallback' in window)requestIdleCallback(callback);
  else setTimeout(callback,700);
 };
 const next=()=>{
  const slug=queue.shift();
  if(slug)loadRoomArt(slug,true).loaded.then(()=>schedule(next));
 };
 schedule(next);
}
warmScenes();

window.makeRooms=makeScenes;
