/** 빛 하나의 자리: 지도 → 줄 세우기(uLine) → 두 무더기(uTwo) */
export const vertexShader = /* glsl */`
attribute vec4 card; // 순번, 전국 순번, 시군구, 0 여성 1 노인
uniform float uYear, uLine, uTwo, uRise, uTime, uIn, uTall, uSize, uMin, uFocus, uDim;
uniform float uSpot; uniform vec3 uPointer; uniform sampler2D uTable, uHeight;
varying vec3 vColor; varying float vAlpha;
const float GOLD = 2.39996;
float ease(float t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
void main() {
  float seed = position.z, y0 = min(floor(uYear), 7.0), f = uYear - y0;
  vec4 now = mix(texelFetch(uTable, ivec2(int(card.z), int(y0)), 0), texelFetch(uTable, ivec2(int(card.z), int(y0) + 1), 0), f);
  float count = card.w < 0.5 ? now.x : now.y;
  float lit = clamp((count - card.x) / max(1.0, count * 0.012) + 0.5, 0.0, 1.0);

  vec3 map = vec3(position.xy, seed * seed * texelFetch(uHeight, ivec2(int(card.z), 0), 0).x * uRise);
  vec2 away = map.xy - uPointer.xy; float d = length(away);
  map.xy += away / max(d, 0.001) * uPointer.z * 0.09 * exp(-d * d * 90.0);

  float order = card.w < 0.5 ? card.x : now.x + card.x, turn = order * GOLD;
  vec2 clump = now.zw + vec2(cos(turn), sin(turn)) * sqrt(order + 0.5) * uSpot;
  if (uTall > 0.5) clump = vec2(clump.y, clump.x);
  float spin = card.y * GOLD;
  vec2 pile = vec2(cos(spin), sin(spin)) * sqrt(card.y + 0.5) * uSpot;
  pile += (uTall > 0.5 ? vec2(0.0, 0.92) : vec2(-0.82, 0.0)) * (card.w < 0.5 ? 1.0 : -1.0);

  float a = ease(clamp(uLine * 1.7 - seed * 0.7, 0.0, 1.0)), b = ease(clamp(uTwo * 1.7 - fract(seed * 7.31) * 0.7, 0.0, 1.0));
  vec3 p = mix(map, vec3(clump, 0.0), a);
  p = mix(p, vec3(pile, 0.0), b);
  float fly = a * (1.0 - a) + b * (1.0 - b);                       // 옮겨 가는 동안 살짝 휘어 난다
  p += vec3(sin(seed * 40.0), cos(seed * 57.0), sin(seed * 23.0) + 1.0) * fly * 0.34;
  float drop = ease(clamp(uIn * 1.6 - seed * 0.6, 0.0, 1.0));       // 처음에는 위에서 내려앉는다
  p.z += (1.0 - drop) * (0.7 + seed);
  p.z += (1.0 - lit) * (card.w < 0.5 ? 0.10 : 0.0);                 // 꺼지는 빛은 떠오르며 사라진다

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float twinkle = 0.86 + 0.14 * sin(uTime * (0.6 + seed) + seed * 80.0);
  float mine = uFocus < 0.0 ? 1.0 : 1.0 - step(0.5, abs(card.z - uFocus));
  gl_PointSize = max(uMin, uSize / -mv.z) * (1.0 + (1.0 - lit) * 0.8) * (card.w < 0.5 ? 1.12 : 1.0) * 2.4;
  vColor = card.w < 0.5 ? vec3(1.0, 0.40, 0.29) : vec3(0.50, 0.75, 0.93);
  vAlpha = lit * drop * twinkle * mix(1.0, mix(0.10, 1.0, mine), uDim);
  if (vAlpha < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

export const fragmentShader = /* glsl */`
varying vec3 vColor; varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float core = 1.0 - smoothstep(0.30, 0.44, r), halo = exp(-r * r * 5.0) * (1.0 - smoothstep(0.8, 1.0, r)) * 0.11;
  gl_FragColor = vec4(vColor * (core * 0.92 + halo) * vAlpha, core * 0.92 * vAlpha);
}`;
