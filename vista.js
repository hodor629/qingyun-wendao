'use strict';

// Keep the light effects registered to the painted terrace as the viewport crops.
function createTerrace(root){
 const canvas=root.querySelector('canvas');
 const ctx=canvas.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const lanterns=[[.956,.161,100],[.815,.231,59],[.928,.558,34],[.525,.203,155]];
 const dust=Array.from({length:92},()=>({
  x:Math.random(),y:Math.random(),speed:Math.random()+.45,phase:Math.random()*Math.PI*2
 }));
 let width,height,scale,left,top,frame,previous=0,pulse=-5000,ascend=false;
 function resize(){
  width=root.clientWidth;
  height=root.clientHeight;
  if(!width||!height)return;
  const ratio=Math.min(devicePixelRatio,1.5);
  canvas.width=width*ratio;
  canvas.height=height*ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  scale=Math.max(width/1672,height/941);
  left=(width-1672*scale)*(width<760?.755:width/height<=1.2?.68:.5);
  top=(height-941*scale)*.5;
 }
 function glow(x,y,r,intensity){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba(255,212,112,'+intensity+')');
  g.addColorStop(1,'rgba(255,134,33,0)');
  ctx.fillStyle=g;
  ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 const leaf=new Path2D('M0 11 L-2 4 L-10 3 L-7 0 L-11 -5 L-4 -3 L-3 -7 L0 -14 L3 -6 L3 -2 L10 -6 L8 0 L11 2 L1 5Z');
 function draw(now){
  frame=requestAnimationFrame(draw);
  if(now-previous<32)return;
  previous=now;
  const t=now/1000;
  ctx.clearRect(0,0,width,height);
  ctx.globalCompositeOperation='screen';
  for(const [x,y,r] of lanterns)glow(left+1672*scale*x,top+941*scale*y,r*scale,.28+.07*Math.sin(t*3+x*14));
  const progress=(now-pulse)/(ascend?1900:1100);
  const cx=left+1147*scale,cy=top+550*scale;
  for(const [i,p] of dust.entries()){
   const x=(p.x+1-(t*.018*p.speed)%1)%1*width;
   const y=(p.y+1-(t*.03*p.speed)%1)%1*height;
   if(i<13){
    ctx.save();
    ctx.globalCompositeOperation='source-over';
    ctx.translate(x+Math.sin(t+p.phase)*32,height-y);
    ctx.rotate(p.phase+Math.sin(t*p.speed)*2);
    ctx.scale(.68*p.speed,.6*p.speed*Math.sin(t+p.phase));
    ctx.fillStyle=i%2?'#b52a0ddb':'#ef692bbb';
    ctx.fill(leaf);
    ctx.restore();
   }else{
    ctx.fillStyle='rgba(255,226,150,'+(.5+.44*Math.sin(p.phase+2*t))+')';
    ctx.beginPath();ctx.arc(x,y,p.speed*1.25,0,Math.PI*2);ctx.fill();
   }
   if(progress>=0&&progress<1){
    const radius=scale*(ascend?progress:1-progress)*(240+125*p.speed);
    const angle=p.phase+progress*4;
    glow(cx+Math.cos(angle)*radius,cy+Math.sin(angle)*radius*.45-progress*70,9*scale,.9*Math.sin(progress*Math.PI));
   }
  }
  if(progress>=0&&progress<1){
   ctx.save();
   ctx.translate(cx,cy+73*scale);
   ctx.scale(scale,scale*.2);
   ctx.lineWidth=4;
   ctx.strokeStyle='rgba(255,225,125,'+Math.sin(progress*Math.PI)+')';
   for(let i=0;i<3;i++){
    ctx.beginPath();
    ctx.arc(0,0,(ascend?510:250)*progress+35*i,0,Math.PI*2);
    ctx.stroke();
   }
   ctx.restore();
   glow(cx,cy,scale*(ascend?470:180),.55*Math.sin(progress*Math.PI));
  }
 }
 function sync(){
  cancelAnimationFrame(frame);
  if(root.hidden||document.hidden||reduced.matches||document.querySelector('dialog[open]')){
   ctx.clearRect(0,0,width,height);
   return;
  }
  resize();
  frame=requestAnimationFrame(draw);
 }
 new ResizeObserver(resize).observe(root);
 const visibility=new MutationObserver(sync);
 visibility.observe(root,{attributes:true,attributeFilter:['hidden']});
 document.querySelectorAll('dialog').forEach(d=>visibility.observe(d,{attributes:true,attributeFilter:['open']}));
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener('change',sync);
 sync();
 return isRise=>{pulse=performance.now();ascend=isRise};
}
