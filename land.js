// Effects use coordinates in the painting, so they follow the artwork as it crops.
const scenery = {
 人间: ['town','青石镇灯市，桥畔少年捧着剑谱'],
 洞府: ['studio','松风小筑中炉火微明，窗外群瀑飞流'],
 山河: ['pool','云雾山月光下的灵狐与寒潭'],
 宗门: ['gate','云海之上的青岚宗金顶山门']
};
const backdrop = document.querySelector('.scene-art');
const layer = document.querySelector('#land');
const brush = layer.getContext('2d');
const quiet = matchMedia('(prefers-reduced-motion: reduce)');
let current, frame, lastDraw = 0, view;
function resizePainting(){
 const box=layer.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.6);
 layer.width=Math.max(1,Math.round(box.width*ratio));layer.height=Math.max(1,Math.round(box.height*ratio));
 const scale=Math.max(layer.width/768,layer.height/512);
 view={scale,x:(layer.width-768*scale)/2,y:(layer.height-512*scale)/2};
}
function oval(x,y,rx,ry,color){
 brush.fillStyle=color;brush.beginPath();brush.ellipse(x,y,rx,ry,0,0,Math.PI*2);brush.fill();
}
function mist(x,y,width,height,alpha){
 brush.save();brush.translate(x,y);brush.scale(width,height);
 const g=brush.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(231,242,219,'+alpha+')');g.addColorStop(1,'rgba(231,242,219,0)');
 oval(0,0,1,1,g);brush.restore();
}
function draw(t){
 brush.setTransform(1,0,0,1,0,0);brush.clearRect(0,0,layer.width,layer.height);
 brush.setTransform(view.scale,0,0,view.scale,view.x,view.y);
 if(current==='人间'){
  brush.strokeStyle='rgba(221,237,241,.35)';brush.lineWidth=.8;brush.beginPath();
  for(let i=0;i<100;i++){let x=(i*197.9+820-(t*24)%820)%820,y=(i*73+t*(195+i%7*8))%545-15;brush.moveTo(x,y);brush.lineTo(x-1.6,y+9)}
  brush.stroke();for(let i=0;i<12;i++){let a=(t*.65+i*.37)%1;brush.strokeStyle='rgba(242,223,202,'+(.45*(1-a))+')';brush.beginPath();brush.ellipse(60+(i*113)%650,389+(i*37)%110,1+13*a,.5+2*a,0,0,Math.PI*2);brush.stroke()}
 }else if(current==='洞府'){
  for(let i=0;i<16;i++){let a=(t*.18+i/16)%1;mist(649+Math.sin(a*8+t*.6)*11,205-a*93,3+a*10,5+a*11,.13*(1-a))}
  oval(650,300,10+Math.sin(t*3)*2,7,'rgba(255,171,55,.28)');
 }else if(current==='山河'){
  for(let i=0;i<32;i++){let x=115+(i*83)%530+Math.sin(t*.5+i)*11,y=210+(i*61)%190+Math.cos(t*.7+i)*9;oval(x,y,1.6,1.6,'rgba(170,255,213,'+(.4+.35*Math.sin(t*1.4+i))+')')}
  for(let i=0;i<22;i++){let y=365+(i*37)%125;oval(180+(i*71)%430+Math.sin(t+i)*7,y,5+4*Math.sin(t*2+i),.85,'rgba(188,255,240,.48)')}
 }else{
  for(let i=0;i<7;i++){let x=((i*174+t*(6+i%3))%1100)-155;mist(x,160+i*47,110,17,.48)}
  for(let i=0;i<4;i++){let x=(t*12+i*19)%880-50,y=91+i%2*9+Math.sin(t*.4+i)*3;brush.strokeStyle='#405650aa';brush.beginPath();brush.moveTo(x-4,y-Math.sin(t*4+i)*2);brush.lineTo(x,y+1);brush.lineTo(x+4,y-Math.sin(t*4+i)*2);brush.stroke()}
 }
}
function animate(ms){if(ms-lastDraw>=40){draw(ms/1000);lastDraw=ms}frame=requestAnimationFrame(animate)}
function resumePainting(){cancelAnimationFrame(frame);if(!view||!brush)return;if(document.hidden||quiet.matches){brush.setTransform(1,0,0,1,0,0);brush.clearRect(0,0,layer.width,layer.height);return}frame=requestAnimationFrame(animate)}
function paint(scene){const [name,description]=scenery[scene];if(current!==scene){current=scene;backdrop.src='art/'+name+'.webp';backdrop.alt=description}resizePainting();resumePainting()}
document.addEventListener('visibilitychange',resumePainting);quiet.addEventListener('change',resumePainting);
