{
// 공간을 더하거나 순서를 바꾸려면 이 목록만 고치면 됩니다. (이름, 사진, 배경색, 설명, 사진 설명)
const rooms = [
  ['거실', 'rest', '#efe7dd', '벽을 합판으로 두른 거실입니다. 블라인드를 올리면 창 너머로 다랑쉬오름이 보입니다.', '스탠드 불빛 아래 소파와 둥근 탁자가 놓인 거실'],
  ['창밖', 'oreum-p', '#e2eadd', '‘오름의 여왕’이라 불리는 다랑쉬오름입니다. 돌담 너머 밭과 숲 뒤로 능선이 이어집니다.', '밭과 돌담 너머로 솟은 다랑쉬오름'],
  ['욕조', 'bath', '#e8eae6', '둥글게 미장한 욕실에 검은 욕조가 놓여 있습니다. 넉넉히 채우려면 두 시간쯤 걸리니 저녁 일찍 물을 틀어 두세요.', '미장 벽 아래 놓인 크고 검은 욕조'],
  ['영화', 'movie', '#ece2dc', '빔프로젝터와 벽 한 면을 채우는 스크린이 있습니다. 음악을 듣고 싶은 밤에는 LP를 골라 보세요.', '거실 벽을 채운 큰 스크린'],
  ['복층', 'loft', '#eaeaed', '미장 계단을 오르면 비스듬한 지붕 아래 침실이 나옵니다. 퀸 침대가 하나 있습니다.', '경사진 천장 아래 놓인 침대'],
  ['부엌', 'kitchen', '#f0ebd8', '토스터와 캡슐커피 머신으로 간단한 아침을 차릴 수 있습니다. 인덕션과 밥솥도 있습니다.', '흰 타일 조리대 위의 토스터와 커피 머신'],
  ['마당', 'yard', '#dfe8ee', '현무암 돌담을 지나 마당으로 들어옵니다. 현관 옆 포치에서는 바비큐를 할 수 있습니다.', '나무 우편함과 돌담 뒤로 보이는 집'],
];
const $ = s => document.querySelector(s);
const track = $('.track'), stage = $('.stage'), hero = $('.hero'), stack = $('.stack'), ctrl = $('.ctrl'), root = document.documentElement;
const N = rooms.length, calm = matchMedia('(prefers-reduced-motion: reduce)');
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const colors = rooms.map(r => rgb(r[2])), mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);

$('.cards').innerHTML = rooms.map((r, i) => `<div class="card" data-i="${i}"><img src="img/${r[1]}.webp" alt="${r[4]}" draggable="false"${i > 1 ? ' decoding="async"' : ''}></div>`).join('');
$('.panels').innerHTML = rooms.map((r, i) => `<div class="panel"${i ? '' : ' id="rooms"'}><h2>${r[0]}</h2><p>${r[3]}</p></div>`).join('');
const cards = [...document.querySelectorAll('.card')], panels = [...document.querySelectorAll('.panel')];

const words = [...hero.querySelectorAll('h1,p')];
let step, H, C, vw, now = null, goal = 0, frame = 0, shown = -2;
let drag = null, last = 0, spot = 0, lastX = null, tilt = 0, push = 0; // spot: 지금 가운데 있는 사진(소수), tilt: 사진이 기운 각도
// 요소의 위치를 stage 기준으로 잰다
const box = el => { const a = el.getBoundingClientRect(), b = stage.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };

function measure() {
  vw = stage.clientWidth;
  step = stage.clientHeight * .75;
  track.style.height = stage.clientHeight + step * N + 'px';
  // 글 아래에 남은 높이. 휴대폰에서는 사진 크기를 여기에 맞춘다
  const end = Math.max(...words.map(el => { const b = box(el); return b.y + b.h; }));
  stack.style.setProperty('--free', Math.floor(stage.clientHeight - end) + 'px');
  H = box($('.slot-hero')); C = box($('.slot-card'));
  read();
}
function read() {
  $('.top').classList.toggle('past', scrollY > track.offsetTop + track.offsetHeight - 70);
  goal = clamp((scrollY - track.offsetTop) / step, 0, N);
  if (now === null || calm.matches) now = goal;
  if (!frame) { last = performance.now() - 16.7; frame = requestAnimationFrame(draw); }
}
function draw(time) {
  frame = 0;
  const beat = clamp((time - last) / 16.7, .25, 3); last = time; // 화면 주사율이 달라도 같은 빠르기로
  now += (goal - now) * (calm.matches ? 1 : 1 - Math.pow(1 - (drag && drag.on ? .3 : .11), beat));
  if (Math.abs(goal - now) < .0008) now = goal;
  const open = ease(clamp(now, 0, 1));
  // 한 장마다 잠깐 머물도록 구간의 양끝을 평평하게
  const raw = clamp(now - 1, 0, N - 1), base = Math.floor(raw), idx = base + ease(clamp((raw - base - .15) / .7, 0, 1));
  const gap = C.w * (vw < 760 ? 1.2 : 1.42);
  spot = now < 1 ? now - 1 : idx;
  // 움직이는 빠르기만큼 기울고, 멈추면 용수철처럼 살짝 흔들리다 바로 선다
  const speed = lastX === null ? 0 : (spot - lastX) * gap / beat; lastX = spot;
  if (calm.matches) tilt = push = 0;
  else for (let k = beat; k > 0; k -= 1) {
    const t = Math.min(k, 1);
    push += ((clamp(speed * .3, -7, 7) - tilt) * .016 - push * .085) * t;
    tilt += push * t;
  }
  if (Math.abs(tilt) < .02 && Math.abs(push) < .01 && now === goal) tilt = push = 0;
  cards.forEach((el, i) => {
    const d = i - idx, s = 1 - .13 * Math.min(Math.abs(d), 1) - .04 * clamp(Math.abs(d) - 1, 0, 2);
    let w = C.w * s, h = C.h * s, x = C.x + C.w / 2 + d * gap - w / 2, y = C.y + (C.h - h) / 2;
    if (i === 0) { x = mix(H.x, x, open); y = mix(H.y, y, open); w = mix(H.w, w, open); h = mix(H.h, h, open); }
    else x += (1 - open) * vw;
    el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) skewX(${tilt.toFixed(2)}deg)`;
    el.style.width = w.toFixed(2) + 'px'; el.style.height = h.toFixed(2) + 'px';
    el.style.visibility = x > vw || x + w < 0 ? 'hidden' : 'visible';
  });
  const a = Math.floor(idx), b = Math.min(a + 1, N - 1);
  root.style.setProperty('--bg', `rgb(${colors[a].map((v, k) => Math.round(mix(v, colors[b][k], idx - a))).join()})`);
  hero.style.opacity = clamp(1 - now * 2.6, 0, 1);
  hero.style.visibility = now > .4 ? 'hidden' : 'visible';
  stack.style.opacity = hero.style.opacity; stack.style.visibility = hero.style.visibility;
  const cur = now < .6 ? -1 : Math.round(idx);
  if (cur !== shown) {
    shown = cur;
    panels.forEach((p, i) => p.classList.toggle('on', i === cur));
    ctrl.classList.toggle('hide', cur < 0);
    if (cur >= 0) $('.count').textContent = `${cur + 1} / ${N}`;
    $('#next').disabled = cur === N - 1;
  }
  $('.bar i').style.transform = `scaleX(${(idx + 1) / N})`;
  if (now !== goal || tilt || push) frame = requestAnimationFrame(draw);
}
// i번째 공간으로 이동. -1은 첫 화면
const go = i => scrollTo({ top: track.offsetTop + step * clamp(i + 1, 0, N), behavior: calm.matches ? 'auto' : 'smooth' });
$('#prev').onclick = () => go(shown - 1);
$('#next').onclick = () => go(shown + 1);
document.querySelectorAll('a[href="#rooms"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(0); }));
addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey || scrollY > track.offsetTop + step * N + 40) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.min(shown + 1, N - 1)); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(shown - 1); }
});

// 옆으로 끌거나 밀기: 끄는 동안 사진이 손을 따라오고, 놓으면 가까운 사진에서 멈춘다
const seek = p => { // 가운데 올 사진 번호(소수) → 스크롤 위치
  p = clamp(p, -1, N - 1);
  const b = Math.floor(p), u = p - b;
  const at = p < 0 ? p + 1 : u < .0001 ? b + 1 : b + 1 + .15 + .7 * (.5 - Math.sin(Math.asin(1 - 2 * u) / 3));
  scrollTo(0, track.offsetTop + step * at);
};
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('a,button') || e.button !== 0) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: shown, spot, on: false, card: e.target.closest('.card') };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  if (!drag.on) {
    if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
    drag.on = true; stage.classList.add('drag');
  }
  seek(drag.spot - dx / (C.w * (vw < 760 ? 1.2 : 1.42)));
});
const drop = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, d = drag; drag = null; stage.classList.remove('drag');
  if (d.on) {
    const near = Math.round(d.spot - dx / (C.w * (vw < 760 ? 1.2 : 1.42)));
    // 짧게 밀어도 한 장은 넘어간다
    go(clamp(Math.abs(dx) < 36 || e.type === 'pointercancel' ? near : dx < 0 ? Math.max(near, d.from + 1) : Math.min(near, d.from - 1), -1, N - 1));
  } else if (e.type === 'pointerup' && Math.abs(dx) < 6 && d.card) go(+d.card.dataset.i);
};
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);

addEventListener('scroll', read, { passive: true });
const sizes = new ResizeObserver(measure); sizes.observe(stage); words.forEach(el => sizes.observe(el));
measure();
}
