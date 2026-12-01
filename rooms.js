// Individual relief surfaces in image coordinates (origin at top left).
// Each feature adds depth around a painted object; geometry is shared only by topology.
const roomPlans={
 '委托':['board','听雨悬赏堂','dust',[[.47,.46,.32,.29,.55],[.06,.68,.16,.35,.8]], [['悬赏木榜',.48,.44],['交付委托',.7,.64]]],
 '探山':['trail','云雾山栈道','mist',[[.45,.65,.25,.14,.65],[.12,.55,.16,.44,.85]], [['山间小径',.44,.61],['登山行囊',.72,.67]]],
 '斗法':['arena','凌霄论剑台','spark',[[.48,.72,.42,.15,.65],[.13,.42,.09,.35,.8]], [['论剑阵心',.49,.63],['镇妖试炼',.72,.51]]],
 '百艺':['wharf','听溪渡','water',[[.62,.7,.3,.14,.7],[.12,.45,.18,.42,.65]], [['溪边抛竿',.36,.62],['辨矿寻宝',.7,.54]]],
 '丹器':['kiln','赤霞丹房','ember',[[.52,.47,.21,.32,.85],[.13,.85,.23,.18,.9]], [['开炉炼丹',.52,.53],['淬炼兵器',.72,.76]]],
 '故人':['tea','桃溪茶寮','petal',[[.31,.56,.18,.24,.8],[.8,.55,.16,.28,.83],[.53,.67,.18,.12,.65]], [['茶席叙旧',.49,.54],['药铺交易',.72,.67]]],
 '宗门':['sect','青岚朝天门','mist',[[.5,.4,.32,.28,.65],[.13,.62,.1,.31,.9]], [['拜访山门',.51,.53],['人物纪事',.72,.65]]],
 '修行':['cave','月华剑窟','qi',[[.51,.67,.29,.13,.8],[.12,.54,.18,.36,.95]], [['蒲团吐纳',.5,.66],['参悟心法',.51,.33]]]
};
function makeRooms(root,onAction,onBack){
 const stage=document.createElement('section');stage.id='rooms';stage.hidden=true;stage.innerHTML='<div class="roomPlate"><canvas class="relief"></canvas><canvas class="weather"></canvas><div class="roomPins"></div><img class="roomTraveler" src="art/walk.webp" alt="你的角色"><i class="floatBob" aria-hidden="true"></i><i class="roomVeil" aria-hidden="true"></i></div><div class="roomName"><small></small><h1></h1></div><button class="roomBack">回洞府</button>';root.append(stage);
 const plate=stage.querySelector('.roomPlate'),mesh=stage.querySelector('.relief'),weather=stage.querySelector('.weather'),pins=stage.querySelector('.roomPins'),ctx=weather.getContext('2d'),quiet=matchMedia('(prefers-reduced-motion: reduce)');
 stage.querySelector('.roomBack').onclick=onBack;
 let gl,program,vertices,texture,count=0,room='',raf=0,ready=false,token=0,px=0,py=0,prev=0,w=1,h=1,imgW=766,imgH=510;
 try{
 gl=mesh.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power'});
 if(gl){
 const compile=(kind,code)=>{const shader=gl.createShader(kind);gl.shaderSource(shader,code);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('shader');return shader};
 program=gl.createProgram();
 gl.attachShader(program,compile(gl.VERTEX_SHADER,'attribute vec3 point;uniform vec2 fit;uniform vec2 drift;varying vec2 uv;void main(){uv=point.xy;vec2 pos=(uv*2.-1.)*vec2(1.,-1.);gl_Position=vec4(pos*fit*1.035+drift*point.z,0.,1.);}'));
 gl.attachShader(program,compile(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D art;varying vec2 uv;void main(){gl_FragColor=texture2D(art,uv);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('program');gl.useProgram(program);
 vertices=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertices);const loc=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 }}catch{gl=null}
 function geometry(features){const data=[];function add(x,y){let z=y*y*.32;for(const [cx,cy,rx,ry,d] of features)z+=d*Math.exp(-2*((x-cx)**2/rx**2+(y-cy)**2/ry**2));data.push(x,y,z)}
 for(let j=0;j<24;j++)for(let i=0;i<36;i++){let l=i/36,r=(i+1)/36,t=j/24,b=(j+1)/24;add(l,t);add(l,b);add(r,t);add(r,t);add(l,b);add(r,b)}count=data.length/3;gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)}
 function resize(){const box=plate.getBoundingClientRect();w=Math.max(1,box.width);h=Math.max(1,box.height);let d=Math.min(devicePixelRatio||1,1.5);mesh.width=Math.ceil(w*d);mesh.height=Math.ceil(h*d);weather.width=Math.ceil(w);weather.height=Math.ceil(h);if(gl)gl.viewport(0,0,mesh.width,mesh.height);place()}
 function place(){if(!room)return;const scale=Math.max(w/imgW,h/imgH),dw=imgW*scale,dh=imgH*scale;[...pins.children].forEach((b,i)=>{let [_,x,y]=roomPlans[room][4][i];b.style.left=Math.max(56,Math.min(w-56,(w-dw)/2+x*dw))+'px';b.style.top=Math.max(70,Math.min(h-48,(h-dh)/2+y*dh))+'px'})}
 function frame(ms){if(!room||document.hidden)return;raf=requestAnimationFrame(frame);if(ms-prev<40)return;prev=ms;let t=quiet.matches?0:ms/1000;
 if(gl&&ready){const fit=(imgW/imgH)/(w/h);gl.uniform2f(gl.getUniformLocation(program,'fit'),Math.max(1,fit),Math.max(1,1/fit));gl.uniform2f(gl.getUniformLocation(program,'drift'),quiet.matches?0:(px*.018+Math.sin(t*.26)*.007),quiet.matches?0:py*.012);gl.drawArrays(gl.TRIANGLES,0,count)}
 ctx.clearRect(0,0,w,h);if(quiet.matches)return;
 const fx=roomPlans[room][2];for(let i=0;i<23;i++){let u=(i*.618+t*(fx==='mist'?.018:.09))%1;let x=((i*83.7)%100)/100*w,y=(1-u)*h;
 if(fx==='mist'){if(i>4)break;x=(u*1.6-.3)*w;y=h*(.38+i*.08);const g=ctx.createRadialGradient(x,y,0,x,y,w*.23);g.addColorStop(0,'#e6fff012');g.addColorStop(1,'#e6fff000');ctx.fillStyle=g;ctx.fillRect(x-w*.24,y-w*.24,w*.48,w*.48);continue}
 ctx.beginPath();ctx.fillStyle={dust:'#fce5af88',spark:'#c5dcffb0',water:'#c5ffef9a',ember:'#ffbb64cc',petal:'#ffd0cbb0',qi:'#a8ffdfbb'}[fx];
 if(fx==='water'){ctx.ellipse(x,h*(.67+.16*(i%7)/7),2+u*12,1,0,0,7)}else if(fx==='qi'){let a=t+i;x=w*.5+Math.cos(a)*w*.17*(1-u);y=h*.6+Math.sin(a)*h*.13*(1-u);ctx.arc(x,y,1+u,0,7)}else {if(fx==='ember'){x=w*(.5+.12*Math.sin(i+t*.6));y=h*(.66-.4*u)}if(fx==='petal')y=u*h;ctx.ellipse(x+Math.sin(i+t)*7,y,fx==='petal'?3:1.5,1.3,t+i,0,7)}ctx.fill()}
 }
 function start(){cancelAnimationFrame(raf);if(room&&!document.hidden)raf=requestAnimationFrame(frame)}
 new ResizeObserver(resize).observe(plate);plate.onpointermove=e=>{let b=plate.getBoundingClientRect();px=2*(e.clientX-b.left)/w-1;py=1-2*(e.clientY-b.top)/h};plate.onpointerleave=()=>{px=py=0};document.addEventListener('visibilitychange',start);
 return {enter(key){if(key===room)return;room=key;let seq=++token;ready=false;mesh.style.opacity=0;stage.hidden=false;const veil=stage.querySelector('.roomVeil');veil.classList.remove('veilFade');void veil.offsetWidth;veil.classList.add('veilFade');const [slug,name,,features,points]=roomPlans[key];let url='art/rooms/'+slug+'.webp';plate.style.backgroundImage='';plate.dataset.art=slug;stage.querySelector('small').textContent='云州 · '+key;stage.querySelector('h1').textContent=name;
 pins.replaceChildren();points.forEach(([label],i)=>{let b=document.createElement('button');b.textContent=label;b.onclick=()=>onAction(key,i);pins.append(b)});
 stage.querySelector('.roomTraveler').src=key==='修行'?'art/lotus.webp':'art/walk.webp';
 stage.querySelector('.floatBob').hidden=key!=='百艺';
 resize();if(gl)geometry(features);
 const im=new Image();im.onload=()=>{if(token!==seq)return;imgW=im.width;imgH=im.height;plate.style.backgroundImage='url('+url+')';if(gl){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);ready=true;requestAnimationFrame(()=>{if(token===seq)mesh.style.opacity=1})}place()};im.src=url;start()},
 exit(){room='';token++;cancelAnimationFrame(raf);stage.hidden=true},active(){return room}}
}

const warmRooms=()=>{const queue=Object.values(roomPlans).map(p=>p[0]);const next=()=>{const item=queue.shift();if(!item)return;const img=new Image();img.onload=img.onerror=()=>setTimeout(next,300);img.src='art/rooms/'+item+'.webp'};next()};
if('requestIdleCallback' in window)requestIdleCallback(warmRooms,{timeout:8000});else setTimeout(warmRooms,6000);
