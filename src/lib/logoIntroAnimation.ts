/**
 * 'Found It.' 로고 등장 애니메이션 (home_logo_anim_v2.html 을 옮긴 것)
 * 1) 글자가 한 글자씩 스프링처럼 튀어나오고
 * 2) 마지막 점(.)이 꾸욱 눌렸다가 뿅 튀어 올라 지도 핀으로 변해 착지한다.
 * 색은 stage 요소의 CSS color(currentColor)를 따른다.
 */

type Letter = { ch: string; w: number; h: number; d: string; fr?: 'evenodd' };

export const LETTERS: Letter[] = [
  { ch: 'F', w: 52, h: 74, d: 'M0.5 0.5H51V16H20V29H48V44.5H20V72.8704H0.5V0.5Z' },
  { ch: 'o', w: 58, h: 57, d: 'M28.5 0.5C9 0.5 0.499985 14.5 0.5 28.7503C0.500015 43.0005 8.99998 56 28.5 56C48 56 56 43.0005 56.5 28.7503C57 14.5 48 0.5 28.5 0.5ZM37 28.7503C37 22.8575 34.967 14.5 28.5 14.5C22.033 14.5 19.9999 22.8575 20 28.7503C20.0001 34.6431 23 42.5 28.5 42.5C34 42.5 37 34.6431 37 28.7503Z', fr: 'evenodd' },
  { ch: 'u', w: 56, h: 57, d: 'M0.51384 0.5H20.0138V32.5C20.0138 32.5 20.0138 40 28.0138 40C36.0138 40 36.0138 32.5 36.0138 32.5V0.5H55.0138V55H36.0138V44.5C36.0138 44.5 29.5138 58.5 14.5138 55C-0.486139 51.5 0.51384 32.5 0.51384 32.5V0.5Z' },
  { ch: 'n', w: 56, h: 56, d: 'M0.5 0.866466V55.3665H19.5V23.3665C19.5 23.3665 20 15.8665 28 15.8665C36 15.8665 36 23.3665 36 23.3665V55.3665H55V23.3665C55 23.3665 56.5 5.86643 41.5 1.36642C26.5 -3.13359 19.5 11.3665 19.5 11.3665V0.866466H0.5Z' },
  { ch: 'd', w: 57, h: 74, d: 'M37.5 0.5H56.5V73H37.5V64C37.5 64 30.5 76 17 73C3.49999 70 0.5 53.5 0.5 44C0.5 34.5 3 21 17 18.5C31 16 37.5 28 37.5 28V0.5ZM20 45C20 43 20.5 32.5 29 32.5C37.5 32.5 38 43 38 45C38 47 38 59 29 59C20 59 20 47 20 45Z', fr: 'evenodd' },
  { ch: ' ', w: 20, h: 0, d: '' },
  { ch: 'I', w: 20, h: 74, d: 'M0.5 0.5H19.5V73H0.5V0.5Z' },
  { ch: 't', w: 39, h: 69, d: 'M7.5 0.5H27V13.5H36.5V27.5H27V50.5C27 50.5 27.0678 51.8208 27.5 52.5C28.1113 53.4606 28.8614 54 30 54C31.5 54 34.5 53.5 34.5 53.5L37.5 67C37.5 67 30.5 68.5 27 68.5C23.5 68.5 18.5 68.5 13 65.5C7.5 62.5 7.5 54 7.5 54V27.5H0.5V13.5H7.5V0.5Z' },
  { ch: '.', w: 21, h: 21, d: 'M10.0033 0.503169C4.61849 0.64124 0.365198 5.11839 0.503269 10.5032C0.637755 15.7482 4.75829 19.8687 10.0033 20.0032C15.388 20.1412 19.8652 15.8879 20.0033 10.5032C20.1448 4.98214 15.5243 0.361604 10.0033 0.503169Z' },
];

export const BASE_H = 74;
const NS = 'http://www.w3.org/2000/svg';
const FILL = 'currentColor';

const SPRING_DURATION_MS = 570; // 글자 하나가 나타나 착지하는 시간
const SPRING_STAGGER_MS = 100; // 한 글자씩 이어지는 간격

// 정확한 Figma SVG 원본의 시작점(점)과 마지막 핀. 중간 형태는 매 화면마다 계산.
export const PIN_FRAMES = [
  { w: 21, h: 21, d: 'M10.0033 0.503169C4.61849 0.64124 0.365198 5.11839 0.503269 10.5032C0.637755 15.7482 4.75829 19.8687 10.0033 20.0032C15.388 20.1412 19.8652 15.8879 20.0033 10.5032C20.1448 4.98214 15.5243 0.361604 10.0033 0.503169Z', tipX: 10.0033, tipY: 20.0032 },
  { w: 21, h: 26, d: 'M10.0033 0.503169C4.61849 0.64124 0.365198 5.11839 0.503269 10.5032C0.568306 13.0396 1.56555 15.3131 3.17135 17L10.0033 24.5L17.2965 17C18.918 15.3083 19.9385 13.0303 20.0033 10.5032C20.1448 4.98214 15.5243 0.361604 10.0033 0.503169ZM6.0033 10.5C6.0033 8.29087 7.79414 6.50002 10.0033 6.5C12.2133 6.49998 14.005 8.29315 14.0033 10.5032C14.0015 12.7114 12.2115 14.5 10.0033 14.5C7.79414 14.5 6.0033 12.7091 6.0033 10.5Z', tipX: 10.0033, tipY: 24.5 },
];

type Pt = [number, number];
const DOT_OUTER: Pt[] = [[10.003,0.503],[9.251,0.551],[8.504,0.657],[7.768,0.82],[7.047,1.039],[6.345,1.314],[5.667,1.643],[5.016,2.024],[4.396,2.454],[3.811,2.93],[3.265,3.449],[2.76,4.009],[2.3,4.607],[1.887,5.237],[1.524,5.898],[1.213,6.585],[0.957,7.294],[0.756,8.021],[0.613,8.761],[0.528,9.51],[0.5,10.264],[0.529,11.017],[0.615,11.766],[0.756,12.507],[0.954,13.234],[1.208,13.944],[1.516,14.633],[1.877,15.295],[2.288,15.927],[2.748,16.524],[3.253,17.084],[3.8,17.603],[4.386,18.077],[5.007,18.504],[5.66,18.881],[6.34,19.206],[7.044,19.477],[7.766,19.693],[8.503,19.853],[9.25,19.956],[10.003,20.003],[10.78,19.993],[11.555,19.921],[12.321,19.787],[13.074,19.592],[13.809,19.338],[14.521,19.025],[15.206,18.657],[15.859,18.235],[16.477,17.762],[17.056,17.243],[17.591,16.678],[18.08,16.074],[18.52,15.432],[18.907,14.757],[19.238,14.054],[19.512,13.326],[19.727,12.579],[19.882,11.816],[19.975,11.044],[20.006,10.267],[19.976,9.49],[19.882,8.718],[19.726,7.956],[19.508,7.209],[19.231,6.482],[18.897,5.78],[18.508,5.107],[18.067,4.466],[17.578,3.861],[17.043,3.297],[16.466,2.775],[15.85,2.3],[15.198,1.875],[14.516,1.502],[13.806,1.185],[13.072,0.926],[12.321,0.727],[11.555,0.589],[10.781,0.515]];
const PIN_OUTER: Pt[] = [[10.003,0.503],[9.189,0.558],[8.382,0.68],[7.588,0.869],[6.813,1.124],[6.062,1.444],[5.341,1.825],[4.654,2.266],[4.006,2.763],[3.402,3.311],[2.846,3.908],[2.341,4.55],[1.891,5.231],[1.5,5.947],[1.17,6.693],[0.904,7.465],[0.704,8.256],[0.572,9.062],[0.507,9.875],[0.51,10.691],[0.578,11.504],[0.713,12.309],[0.913,13.101],[1.179,13.872],[1.509,14.619],[1.901,15.335],[2.351,16.015],[2.858,16.655],[3.407,17.259],[3.957,17.862],[4.507,18.466],[5.056,19.069],[5.606,19.673],[6.156,20.276],[6.706,20.88],[7.255,21.483],[7.805,22.087],[8.355,22.69],[8.905,23.294],[9.454,23.897],[10.003,24.5],[10.587,23.9],[11.17,23.3],[11.753,22.7],[12.337,22.101],[12.92,21.501],[13.503,20.901],[14.086,20.302],[14.669,19.702],[15.252,19.102],[15.835,18.503],[16.418,17.903],[17.002,17.303],[17.576,16.696],[18.102,16.045],[18.569,15.352],[18.976,14.621],[19.318,13.859],[19.594,13.069],[19.8,12.259],[19.935,11.434],[20.0,10.6],[19.994,9.764],[19.914,8.931],[19.762,8.109],[19.539,7.303],[19.247,6.52],[18.888,5.764],[18.467,5.042],[17.986,4.358],[17.449,3.717],[16.86,3.123],[16.224,2.58],[15.545,2.092],[14.827,1.664],[14.076,1.298],[13.295,0.998],[12.492,0.766],[11.671,0.606],[10.839,0.518]];
const PIN_INNER: Pt[] = [[6.003,10.5],[6.063,9.805],[6.244,9.132],[6.539,8.5],[6.939,7.929],[7.432,7.436],[8.003,7.035],[8.635,6.74],[9.309,6.56],[10.003,6.5],[10.698,6.56],[11.372,6.74],[12.003,7.035],[12.574,7.436],[13.067,7.929],[13.468,8.5],[13.763,9.132],[13.943,9.805],[14.003,10.5],[13.943,11.195],[13.763,11.869],[13.468,12.5],[13.068,13.071],[12.575,13.564],[12.004,13.965],[11.372,14.26],[10.698,14.44],[10.003,14.5],[9.309,14.44],[8.635,14.26],[8.003,13.965],[7.432,13.564],[6.939,13.071],[6.539,12.5],[6.244,11.868],[6.063,11.195]];

const DOT_INDEX = LETTERS.length - 1;
export const DOT_X = 10.0033;
export const DOT_ANCHOR_Y = BASE_H - 1;
export const PIN_VISUAL_SCALE = 1.16; // 점은 그대로 두고 최종 핀만 조금 더 크게
const PAUSE_AFTER_DOT_MS = 240; // 마지막 점까지 등장한 뒤 쉬는 시간

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (p: number) => {
  p = clamp(p);
  return p * p * (3 - 2 * p);
};
const outCubic = (p: number) => 1 - Math.pow(1 - clamp(p), 3);
const range = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const holeCenter = PIN_INNER.reduce<Pt>(
  (p, v) => [p[0] + v[0] / PIN_INNER.length, p[1] + v[1] / PIN_INNER.length],
  [0, 0],
);

/**
 * 점이 꾹 눌릴 때의 모양: 완전히 둥근 원.
 * 애니메이션의 가로·세로 눌림(sx/sy)이 적용되면 납작한 타원이 된다.
 * DOT_OUTER 샘플 순서(위 → 왼쪽 → 아래 → 오른쪽)에 맞춰 점을 만든다. (핀 끝 기준 좌표)
 */
function contactPoint(index: number): Pt {
  const theta = (index / DOT_OUTER.length) * Math.PI * 2;
  const r = 10.0; // 원본 점과 비슷한 반지름
  return [-r * Math.sin(theta), -r * (1 + Math.cos(theta))];
}

function buildMorphPath(morph: number, contact = 0): string {
  let d = '';
  for (let i = 0; i < DOT_OUTER.length; i++) {
    const dotX = DOT_OUTER[i][0] - PIN_FRAMES[0].tipX;
    const dotY = DOT_OUTER[i][1] - PIN_FRAMES[0].tipY;
    const pinX = (PIN_OUTER[i][0] - PIN_FRAMES[1].tipX) * PIN_VISUAL_SCALE;
    const pinY = (PIN_OUTER[i][1] - PIN_FRAMES[1].tipY) * PIN_VISUAL_SCALE;
    const pressed = contactPoint(i);
    const x = lerp(lerp(dotX, pressed[0], contact), pinX, morph);
    const y = lerp(lerp(dotY, pressed[1], contact), pinY, morph);
    d += (i ? 'L' : 'M') + x.toFixed(3) + ' ' + y.toFixed(3);
  }
  d += 'Z';
  // 핀 구멍이 갑자기 생기지 않도록 0에서 서서히 벌어진다
  const holeRatio = smooth(range(morph, 0.14, 0.82));
  if (holeRatio > 0.012) {
    const cx = lerp(0, (holeCenter[0] - PIN_FRAMES[1].tipX) * PIN_VISUAL_SCALE, morph);
    const cy = lerp(-10, (holeCenter[1] - PIN_FRAMES[1].tipY) * PIN_VISUAL_SCALE, morph);
    for (let i = 0; i < PIN_INNER.length; i++) {
      const dx = (PIN_INNER[i][0] - holeCenter[0]) * PIN_VISUAL_SCALE;
      const dy = (PIN_INNER[i][1] - holeCenter[1]) * PIN_VISUAL_SCALE;
      d += (i ? 'L' : 'M') + (cx + dx * holeRatio).toFixed(3) + ' ' + (cy + dy * holeRatio).toFixed(3);
    }
    d += 'Z';
  }
  return d;
}

// 꾸욱(410) -> 지글지글 -> 뿅! -> 부웅 -> 슉! -> 퐉! -> 와리가리
const PHASE = { press: 410, charge: 545, launch: 815, hover: 1015, land: 1185, impact: 1245, end: 1760 };
let morphPathCache: string[] | null = null;
const morphPaths = () => (morphPathCache ??= Array.from({ length: 121 }, (_, i) => buildMorphPath(i / 120)));

function poseAt(t: number) {
  const v = { jump: 0, sx: 1, sy: 1, morph: 0, contact: 0, tipX: 0, tilt: 0 };
  if (t < PHASE.press) {
    const p = smooth(range(t, 0, PHASE.press));
    v.contact = smooth(range(t, 80, PHASE.press));
    v.sx = 1 + 0.36 * p;
    v.sy = 1 - 0.53 * p;
    v.tipX = 0.26 * Math.sin(t * 0.05) * p;
  } else if (t < PHASE.charge) {
    const p = range(t, PHASE.press, PHASE.charge);
    v.contact = 1;
    v.sx = 1.36 + 0.03 * Math.sin(p * 13 * Math.PI);
    v.sy = 0.47 - 0.02 * Math.sin(p * 13 * Math.PI + 0.8);
    v.tipX = 0.6 * Math.sin(p * 16 * Math.PI) * Math.sin(Math.PI * p);
  } else if (t < PHASE.launch) {
    const p = range(t, PHASE.charge, PHASE.launch);
    v.contact = 1 - smooth(range(p, 0, 0.25));
    v.jump = -145 * (1 - Math.pow(1 - p, 2.7));
    v.morph = smooth(range(p, 0.05, 0.77));
    const st = smooth(range(p, 0, 0.28));
    const unst = smooth(range(p, 0.28, 1));
    v.sx = p < 0.28 ? lerp(1.36, 0.69, st) : lerp(0.69, 1, unst);
    v.sy = p < 0.28 ? lerp(0.47, 1.65, st) : lerp(1.65, 1, unst);
  } else if (t < PHASE.hover) {
    const p = range(t, PHASE.launch, PHASE.hover);
    v.jump = -145 - 3 * Math.sin(Math.PI * p);
    v.morph = 1;
  } else if (t < PHASE.land) {
    const p = range(t, PHASE.hover, PHASE.land);
    v.jump = -145 * (1 - Math.pow(p, 2.7));
    v.morph = 1;
    const stretch = smooth(p);
    v.sx = 1 - 0.2 * stretch;
    v.sy = 1 + 0.3 * stretch;
  } else if (t < PHASE.impact) {
    const p = outCubic(range(t, PHASE.land, PHASE.impact));
    v.morph = 1;
    v.sx = lerp(0.8, 1.32, p);
    v.sy = lerp(1.3, 0.72, p);
  } else if (t < PHASE.end) {
    const p = range(t, PHASE.impact, PHASE.end);
    const envelope = Math.pow(1 - p, 2.1);
    v.morph = 1;
    v.tilt = 4.1 * envelope * Math.sin(p * 5.3 * Math.PI);
    v.sx = 1 + 0.32 * envelope * Math.cos(p * 5.4 * Math.PI);
    v.sy = 1 - 0.28 * envelope * Math.cos(p * 5.4 * Math.PI);
  } else {
    v.morph = 1;
  }
  return v;
}

const SPRING_KEYS = [
  { t: 0.0, y: 24, sx: 0.8, sy: 0.68, rot: -4.0, opacity: 0 },
  { t: 0.18, y: -8, sx: 0.96, sy: 1.13, rot: 2.6, opacity: 1 },
  { t: 0.43, y: -24, sx: 0.99, sy: 1.03, rot: 1.2, opacity: 1 },
  { t: 0.68, y: 0, sx: 1.1, sy: 0.88, rot: -1.8, opacity: 1 },
  { t: 0.84, y: -6, sx: 0.98, sy: 1.04, rot: 0.6, opacity: 1 },
  { t: 1.0, y: 0, sx: 1, sy: 1, rot: 0, opacity: 1 },
];
type SpringKey = (typeof SPRING_KEYS)[number];

function setSpringTransform(el: HTMLElement, progress: number) {
  const p = clamp(progress);
  let i = 0;
  while (i < SPRING_KEYS.length - 2 && p > SPRING_KEYS[i + 1].t) i++;
  const a = SPRING_KEYS[i], b = SPRING_KEYS[i + 1];
  let u = (p - a.t) / (b.t - a.t);
  u = u * u * (3 - 2 * u);
  const k = (key: keyof SpringKey) => a[key] + (b[key] - a[key]) * u;
  el.style.opacity = k('opacity').toFixed(3);
  el.style.transform = `translateY(${k('y').toFixed(2)}px) rotate(${k('rot').toFixed(2)}deg) scale(${k('sx').toFixed(3)},${k('sy').toFixed(3)})`;
}

/**
 * stage 요소 안에 로고를 그리고 애니메이션을 재생한다.
 * reducedMotion이면 애니메이션 없이 완성된 로고(핀)만 보여준다.
 * 반환값: 정리 함수 (애니메이션 중단)
 */
export function playLogoIntro(
  stage: HTMLElement,
  { reducedMotion = false } = {},
): () => void {
  let alive = true;
  const timers: number[] = [];
  const wraps: HTMLDivElement[] = [];
  let dotSvg!: SVGSVGElement;
  let dotPath!: SVGPathElement;
  let liveGroup: SVGGElement | null = null;

  // 글자 만들기
  stage.innerHTML = '';
  LETTERS.forEach((info, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'logo-anim__letter';
    wraps[i] = wrap;
    if (info.ch === ' ') {
      wrap.style.width = info.w + 'px';
      stage.appendChild(wrap);
      return;
    }
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', String(info.w));
    svg.setAttribute('height', String(info.h));
    svg.setAttribute('viewBox', `0 0 ${info.w} ${info.h}`);
    svg.setAttribute('fill', 'none');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', info.d);
    path.setAttribute('fill', FILL);
    if (info.fr) {
      path.setAttribute('fill-rule', info.fr);
      path.setAttribute('clip-rule', info.fr);
    }
    svg.appendChild(path);
    if (info.ch === '.') {
      wrap.classList.add('logo-anim__dot');
      wrap.style.width = '21px';
      wrap.style.height = BASE_H + 'px';
      dotSvg = svg;
      dotPath = path;
    } else if (BASE_H - info.h > 0) {
      wrap.style.paddingTop = BASE_H - info.h + 'px';
    }
    wrap.appendChild(svg);
    stage.appendChild(wrap);
  });

  /** 점(0) 또는 완성된 핀(1)을 원본 SVG 형태로 표시 */
  function showPinFrame(frameIndex: 0 | 1) {
    const data = PIN_FRAMES[frameIndex];
    if (dotPath.parentNode !== dotSvg) {
      dotSvg.appendChild(dotPath);
      liveGroup?.remove();
    }
    liveGroup = null;
    const finalPin = frameIndex === 1;
    const scale = finalPin ? PIN_VISUAL_SCALE : 1;
    const w = data.w * scale, h = data.h * scale;
    dotSvg.setAttribute('width', String(w));
    dotSvg.setAttribute('height', String(h));
    dotSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    dotSvg.style.left = DOT_X - data.tipX * scale + 'px';
    dotSvg.style.top = DOT_ANCHOR_Y - data.tipY * scale + 'px';
    dotPath.setAttribute('d', data.d);
    if (finalPin) {
      dotPath.setAttribute('fill-rule', 'evenodd');
      dotPath.setAttribute('clip-rule', 'evenodd');
      dotPath.setAttribute('stroke', FILL);
      dotPath.setAttribute('stroke-width', '1');
      dotPath.setAttribute('transform', `scale(${PIN_VISUAL_SCALE})`);
    } else {
      ['fill-rule', 'clip-rule', 'stroke', 'stroke-width', 'transform'].forEach((a) => dotPath.removeAttribute(a));
    }
  }

  /** 점이 튀어 오를 공간이 있는 넉넉한 캔버스로 바꾼다. (0,0) = 점 바닥 = 핀 끝 */
  function setupMorphCanvas() {
    dotSvg.setAttribute('width', '145');
    dotSvg.setAttribute('height', '235');
    dotSvg.setAttribute('viewBox', '-72 -190 145 235');
    dotSvg.style.left = DOT_X - 72 + 'px';
    dotSvg.style.top = DOT_ANCHOR_Y - 190 + 'px';
    const g = document.createElementNS(NS, 'g');
    dotSvg.removeChild(dotPath);
    g.appendChild(dotPath);
    dotSvg.appendChild(g);
    liveGroup = g;
  }

  function renderPinPose(elapsed: number) {
    if (!liveGroup) return;
    const pose = poseAt(elapsed);
    dotPath.setAttribute(
      'd',
      pose.contact > 0.001 ? buildMorphPath(pose.morph, pose.contact) : morphPaths()[Math.round(pose.morph * 120)],
    );
    dotPath.setAttribute('fill-rule', 'evenodd');
    dotPath.setAttribute('clip-rule', 'evenodd');
    dotPath.setAttribute('stroke', FILL);
    dotPath.setAttribute('stroke-width', (pose.morph * 0.8).toFixed(2));
    liveGroup.setAttribute(
      'transform',
      `translate(${pose.tipX.toFixed(3)} ${pose.jump.toFixed(3)}) rotate(${pose.tilt.toFixed(3)}) scale(${pose.sx.toFixed(3)} ${pose.sy.toFixed(3)})`,
    );
  }

  function playDotToPin() {
    setupMorphCanvas();
    let started: number | null = null;
    const tick = (ts: number) => {
      if (!alive) return;
      started ??= ts;
      const elapsed = ts - started;
      if (elapsed < PHASE.end) {
        renderPinPose(elapsed);
        requestAnimationFrame(tick);
      } else {
        showPinFrame(1);
      }
    };
    requestAnimationFrame(tick);
  }

  function animateSpringLetter(el: HTMLElement, startDelay: number) {
    let origin: number | null = null;
    const tick = (ts: number) => {
      if (!alive) return;
      origin ??= ts;
      const elapsed = ts - origin - startDelay;
      if (elapsed < 0) {
        requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min(1, elapsed / SPRING_DURATION_MS);
      setSpringTransform(el, progress);
      if (progress < 1) requestAnimationFrame(tick);
      else {
        el.style.opacity = '1';
        el.style.transform = 'none';
      }
    };
    requestAnimationFrame(tick);
  }

  if (reducedMotion) {
    showPinFrame(1);
    return () => {
      alive = false;
    };
  }

  // 시작 상태: 점 모양 + 모든 글자 숨김
  showPinFrame(0);
  LETTERS.forEach((info, i) => {
    if (info.ch === ' ') return;
    wraps[i].style.transformOrigin = 'center bottom';
    setSpringTransform(wraps[i], 0);
  });

  // 한 글자씩 등장 → 점까지 착지하면 잠깐 쉬었다가 점이 핀으로 변신
  timers.push(
    window.setTimeout(() => {
      LETTERS.forEach((info, i) => {
        if (info.ch !== ' ') animateSpringLetter(wraps[i], i * SPRING_STAGGER_MS);
      });
      const dotIntroEnd = DOT_INDEX * SPRING_STAGGER_MS + SPRING_DURATION_MS;
      timers.push(
        window.setTimeout(() => {
          if (!alive) return;
          wraps[DOT_INDEX].style.opacity = '1';
          wraps[DOT_INDEX].style.transform = 'none';
          playDotToPin();
        }, dotIntroEnd + PAUSE_AFTER_DOT_MS),
      );
    }, 300),
  );

  return () => {
    alive = false;
    timers.forEach(clearTimeout);
  };
}

/** 애니메이션 전체 길이(ms) — 안내 문구를 띄우는 시점 계산용 */
export const LOGO_INTRO_TOTAL_MS = 300 + DOT_INDEX * SPRING_STAGGER_MS + SPRING_DURATION_MS + PAUSE_AFTER_DOT_MS + PHASE.end;
