function makeFishingScene(root, {count, catchFish, onExit, onHome, openCollection, sound}) {
 const stage = document.createElement('section');
 stage.id = 'fishingScene';
 stage.hidden = true;
 stage.setAttribute('aria-labelledby', 'fishingTitle');
 stage.innerHTML = `
  <div class="fishing-view" aria-hidden="true">
   <img class="fishing-hero" src="art/scenes/hero-stand.webp" alt="">
   <canvas></canvas>
  </div>
  <header class="fishing-heading">
   <div><h1 id="fishingTitle">碧溪钓台</h1><p class="fishing-inventory"></p></div>
   <div class="fishing-links"><button type="button" class="fishing-book">图鉴</button><button type="button" class="fishing-back">返回听溪渡</button></div>
  </header>
  <div class="fishing-controls">
   <div class="fishing-catch" hidden></div>
   <div class="fishing-spots" role="group" aria-label="钓点">
    ${Object.entries(fishingSpots).map(([id,{name}])=>`<button type="button" data-fishing-spot="${id}">${name}</button>`).join('')}
   </div>
   <p class="fishing-status" role="status"></p>
   <div class="fishing-meters" hidden>
    <label>鱼线张力 <progress max="1"></progress></label>
    <label>收线进度 <progress max="1"></progress></label>
   </div>
   <div class="fishing-bite" aria-hidden="true" hidden><i></i></div>
   <button type="button" class="fishing-action">挥竿</button>
   <button type="button" class="fishing-home">回洞府</button>
  </div>`;
 root.append(stage);

 const hero = stage.querySelector('.fishing-hero');
 const canvas = stage.querySelector('canvas');
 const ctx = canvas.getContext('2d');
 const action = stage.querySelector('.fishing-action');
 const status = stage.querySelector('.fishing-status');
 const inventory = stage.querySelector('.fishing-inventory');
 const reward = stage.querySelector('.fishing-catch');
 const biteMeter = stage.querySelector('.fishing-bite');
 const meters = stage.querySelector('.fishing-meters');
 const spotButtons = stage.querySelectorAll('[data-fishing-spot]');
 const [lineMeter, reelMeter] = meters.querySelectorAll('progress');
 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 let phase = 'ready', since = 0, deadline = 0, last = 0, frameId = 0;
 let tension = 0, reeled = 0, lastPull = -Infinity, surgeAt = Infinity;
 let fish, grade, pausedAt = 0, spotId = 'bank';
 let width = 1, height = 1;
 const prompts = {
  ready: ['挥竿入水，等浮标沉下再提竿。', '挥竿'],
  cast: ['鱼线飞向钓点。', '挥竿中'],
  wait: ['浮标漂在水面，静候鱼讯。', '提竿'],
  bite: ['浮标下沉了，提竿！', '立即提竿'],
  hook: ['鱼钩挂稳了，鱼正在往外游。', '提竿中'],
  fight: ['分次收线，张力变红时先松一松。', '收一段线'],
  caught: ['', '再挥一竿'],
  lost: ['', '再挥一竿']
 };

 function canChangeSpot(phase) {
  return ['ready','caught','lost'].includes(phase);
 }

 function updateSpots() {
  for (const button of spotButtons) {
   button.disabled = !canChangeSpot(phase);
   button.setAttribute('aria-pressed', String(button.dataset.fishingSpot === spotId));
  }
 }

 for (const button of spotButtons) {
  button.onclick = () => {
   if (!canChangeSpot(phase)) return;
   spotId = button.dataset.fishingSpot;
   enter('ready', performance.now());
  };
 }

 function enter(next, now, duration = 0, message = prompts[next][0]) {
  phase = next;
  since = now;
  deadline = now + duration;
  stage.dataset.phase = next;
  status.textContent = next === 'ready' ? fishingSpots[spotId].hint + '等浮标沉下再提竿。' : message;
  updateSpots();
  action.textContent = prompts[next][1];
  const busy = next === 'cast' || next === 'hook';
  action.setAttribute('aria-disabled', String(busy));
  meters.hidden = next !== 'fight';
  biteMeter.hidden = next !== 'bite';
  reward.hidden = next !== 'caught';
  if (next === 'caught') inventory.textContent = '鱼篓 · '+ count()+' 尾';
 }

 function tick(now) {
  if (phase === 'cast' && now >= deadline) enter('wait', now, 1050 + Math.random() * 1500);
  else if (phase === 'wait' && now >= deadline) {
   enter('bite', now, grade.bite, '浮标下沉了，' + grade.name + '鱼讯！');
   biteMeter.firstElementChild.style.transform = 'scaleX(1)';
   sound('bite');
  } else if (phase === 'bite' && now >= deadline) {
   enter('lost', now, 0, '鱼松了口，再挥一竿。');
  } else if (phase === 'bite') {
   biteMeter.firstElementChild.style.transform = 'scaleX('+((deadline-now)/grade.bite)+')';
  } else if (phase === 'hook' && now >= deadline) {
   tension = grade.floor;
   reeled = 0;
   reelMeter.max = fish.pulls;
   reelMeter.value = 0;
   lineMeter.value = tension;
   lineMeter.classList.remove('danger');
   surgeAt = grade.surge ? now+3200 : Infinity;
   enter('fight', now, grade.fight, grade.name+'鱼上钩了。分次收线，张力变红时先松一松。');
  } else if (phase === 'fight') {
   tension = Math.max(grade.floor, tension - (now - last) / 1000 * grade.calm);
   if (now >= surgeAt) {
    tension = Math.min(.95, tension + grade.surge);
    surgeAt = now + 3200;
    status.textContent = '鱼在猛冲！等张力回落再收线。';
    sound('bite');
   }
   lineMeter.value = tension;
   lineMeter.classList.toggle('danger', tension >= .76);
   reelMeter.value = reeled;
   if (now >= deadline) enter('lost', now, 0, '鱼挣脱了，再挥一竿。');
  }
  last = now;
 }

 action.onclick = () => {
  const now = performance.now();
  const previous = phase;
  tick(now);
  if (phase !== previous && phase !== 'bite') return;
  switch (phase) {
   case 'ready':
   case 'caught':
   case 'lost':
    fish = drawFish(spotId);
    grade = fishGrades[fish.grade];
    sound('ui');
    enter('cast', now, 650);
    break;
   case 'wait':
    sound('deny');
    enter('lost', now, 0, '提竿太早，鱼被惊走了。等浮标下沉再提。');
    break;
   case 'bite':
    sound('skill');
    enter('hook', now, 450);
    break;
   case 'fight':
    if (now - lastPull < 100) break;
    lastPull = now;
    tension += grade.pull;
    if (tension >= 1) {
     sound('deny');
     enter('lost', now, 0, '鱼线拉断了。下次张力变红时先停一停。');
     break;
    }
    reeled++;
    sound('ui');
    if (reeled >= fish.pulls) {
     const discovered = catchFish(fish);
     reward.innerHTML = fishIcon(fish)+'<div><span class="item-grade">'+grade.name+'</span><strong>'+fish.name+' ×1</strong></div>';
     reward.style.setProperty('--item-color',grade.color);
     sound('win');
     enter('caught', now, 0, '修为 +'+fish.qi+'。'+(discovered?' 已解锁「'+fish.name+'」图鉴。':' 鱼已入篓。'));
    }
    break;
  }
 };
 action.onkeydown = event => {
  if (event.repeat && (event.key === ' ' || event.key === 'Enter')) event.preventDefault();
 };
 stage.querySelector('.fishing-back').onclick = onExit;
 stage.querySelector('.fishing-home').onclick = onHome;
 stage.querySelector('.fishing-book').onclick = () => {
  pausedAt = performance.now();
  openCollection();
 };
 $('fishBook').addEventListener('close', () => {
  if (!pausedAt || stage.hidden) return;
  const pause = performance.now() - pausedAt;
  since += pause;
  deadline += pause;
  surgeAt += pause;
  last = performance.now();
  pausedAt = 0;
 });
 stage.onkeydown = event => {
  if (event.key === 'Escape') onExit();
 };

 // Match the cover crop so the angler stays on the bank in both tall and short viewports.
 const artwork = {width: 1024, height: 1536, feetX: .27, feetY: .69};
 function resize() {
  const bounds = canvas.getBoundingClientRect();
  width = Math.max(1, bounds.width);
  height = Math.max(1, bounds.height);
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
 }
 new ResizeObserver(resize).observe(canvas);

 function draw(now) {
  const elapsed = now - since;
  const t = reducedMotion.matches ? 0 : now / 1000;
  const scale = Math.max(width / artwork.width, height / artwork.height);
  const imageWidth = artwork.width * scale, imageHeight = artwork.height * scale;
  const feetX = width / 2 + (artwork.feetX - .5) * imageWidth;
  const feetY = height / 2 + (artwork.feetY - .5) * imageHeight;
  const heroHeight = Math.min(imageHeight * .24, width * .48);
  const gripX = feetX + heroHeight * .14, gripY = feetY - heroHeight * .49;
  hero.style.left = feetX + 'px';
  hero.style.top = feetY + 'px';
  hero.style.height = heroHeight + 'px';

  ctx.clearRect(0, 0, width, height);
  const rodLength = heroHeight * .85;
  let angle = -.68, bend = 0;
  const [targetX,targetY] = fishingSpots[spotId].target;
  let bobX = width * targetX, bobY = height * targetY + Math.sin(t * 3) * 2;
  if (phase === 'cast') angle -= 2.3 * Math.sin(Math.PI * Math.min(1, elapsed / 650));
  if (phase === 'bite') bobY += 6 + Math.abs(Math.sin(t * 9)) * 5;
  if (phase === 'hook') angle -= .9 * Math.sin(Math.PI * Math.min(1, elapsed / 650));
  if (phase === 'fight') {
   angle -= .16 + (reducedMotion.matches ? 0 : Math.max(0, 1 - (now - lastPull) / 260) * .34);
   bend = tension * 18;
   bobX = width * (targetX + (.49 - targetX) * reeled / fish.pulls) + Math.sin(t * 5) * 10;
   bobY = height * targetY + Math.sin(t * 6) * 5;
  }
  const tipX = gripX + Math.cos(angle) * rodLength;
  const tipY = gripY + Math.sin(angle) * rodLength + bend;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripX - heroHeight * .065, gripY + heroHeight * .07);
  ctx.lineTo(gripX, gripY);
  ctx.quadraticCurveTo((gripX + tipX) / 2, (gripY + tipY - bend) / 2, tipX, tipY);
  ctx.strokeStyle = '#231c10';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.strokeStyle = '#dfbf7a';
  ctx.lineWidth = 1.7;
  ctx.stroke();

  if (phase === 'cast') {
   const flight = Math.min(1, elapsed / 650);
   bobX = tipX + (bobX - tipX) * flight;
   bobY = tipY + (bobY - tipY) * flight - Math.sin(Math.PI * flight) * height * .14;
  }
  if (['cast', 'wait', 'bite', 'hook', 'fight'].includes(phase)) {
   ctx.beginPath();
   ctx.moveTo(tipX, tipY);
   ctx.quadraticCurveTo((tipX + bobX) / 2, (tipY + bobY) / 2 + (phase === 'fight' ? 4 : 16), bobX, bobY);
   ctx.strokeStyle = '#edf7ddc7';
   ctx.lineWidth = 1;
   ctx.stroke();
   if (phase !== 'cast') ripple(bobX, bobY, t, phase === 'bite' || phase === 'fight');
   ctx.fillStyle = '#b43528';
   ctx.fillRect(bobX - 1.5, bobY - 8, 3, 7);
   ctx.fillStyle = '#fff1a8';
   ctx.fillRect(bobX - 1.5, bobY - 9, 3, 3);
  }
  if (phase === 'caught' && elapsed < 1100) {
   const progress = Math.min(1, elapsed / 1100);
   const x = width * (.49 - progress * .16), y = height * targetY - Math.sin(progress * Math.PI) * height * .21;
   ripple(width * .49, height * targetY, progress, true);
   ctx.save();
   ctx.translate(x, y);
   ctx.rotate(-.6 + progress * .9);
   ctx.fillStyle = grade.color;
   ctx.beginPath();
   ctx.ellipse(0, 0, 15, 6, 0, 0, Math.PI * 2);
   ctx.moveTo(10, 0);
   ctx.lineTo(23, -7);
   ctx.lineTo(22, 7);
   ctx.closePath();
   ctx.fill();
   ctx.fillStyle = '#284746';
   ctx.fillRect(-9, -2, 2.5, 2.5);
   ctx.restore();
  }
 }

 function ripple(x, y, time, strong) {
  for (let i = 0; i < 3; i++) {
   const wave = (time * (strong ? 1.8 : .65) + i / 3) % 1;
   const radius = 3 + wave * (strong ? 33 : 20);
   ctx.beginPath();
   ctx.ellipse(x, y + 1, radius, radius * .29, 0, 0, Math.PI * 2);
   ctx.strokeStyle = 'rgba(210, 246, 223, ' + ((1 - wave) * .7) + ')';
   ctx.stroke();
  }
 }

 function frame(now) {
  if (!pausedAt) {
   tick(now);
   draw(now);
  }
  frameId = requestAnimationFrame(frame);
 }

 return {
  open() {
   stage.hidden = false;
   root.classList.add('fishingOpen');
   const now = performance.now();
   enter('ready', now);
   last = now;
   lastPull = -Infinity;
   pausedAt = 0;
   inventory.textContent = '鱼篓 · '+ count()+' 尾';
   resize();
   cancelAnimationFrame(frameId);
   frameId = requestAnimationFrame(frame);
   action.focus({preventScroll: true});
  },
  close() {
   cancelAnimationFrame(frameId);
   stage.hidden = true;
   root.classList.remove('fishingOpen');
  },
  active() { return !stage.hidden; }
 };
}
