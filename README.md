# 🗺️ population-crisis — 지역 소멸위험지수 시각화

시도별 **지방소멸위험지수**가 2015년부터 2023년까지 어떻게 변했는지 네 가지 방식으로 보여주는 데이터 시각화 웹앱입니다.
같은 데이터를 2D 지도, 3D 압출, 파티클, 지구본으로 각각 표현하면서 시각화 라이브러리별 장단점을 비교해 봤습니다.

![React](https://img.shields.io/badge/React_19-000?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-000?style=flat-square&logo=typescript&logoColor=3178C6)
![Vite](https://img.shields.io/badge/Vite-000?style=flat-square&logo=vite&logoColor=646CFF)
![D3](https://img.shields.io/badge/D3-000?style=flat-square&logo=d3.js&logoColor=F9A03C)
![deck.gl](https://img.shields.io/badge/deck.gl-000?style=flat-square)
![Three.js](https://img.shields.io/badge/Three.js-000?style=flat-square&logo=three.js&logoColor=white)

---

## 소멸위험지수란

```
소멸위험지수 = 20~39세 여성 인구 ÷ 65세 이상 인구
```

| 지수 | 단계 |
|---|---|
| 1.5 이상 | 안전 |
| 1.0 ~ 1.5 | 보통 |
| 0.5 ~ 1.0 | 주의 |
| 0.2 ~ 0.5 | 위험 |
| 0.2 미만 | 소멸위험 |

---

## 네 가지 뷰

| 경로 | 뷰 | 사용 기술 | 표현 방식 |
|---|---|---|---|
| `/` | **2D 지도** | D3 (`geoMercator`, `geoPath`) | 시도 경계를 SVG로 그리고 위험 단계별 색으로 채움. 지역 클릭 시 상세 패널 |
| `/deck` | **3D 압출** | deck.gl `GeoJsonLayer`, `TextLayer` | 지수를 높이로 바꿔 시도를 입체로 올리고 조명 효과 적용 |
| `/particles` | **파티클** | Three.js `Points`, `OrbitControls` | 인구 규모를 입자 수로, 위험도를 색으로 표현. 연도가 바뀌면 입자를 다시 구성 |
| `/globe` | **지구본** | globe.gl | 지구본 위에 한국 시도 폴리곤을 올리고 고위험 지역 강조 |

모든 뷰는 하단 **연도 슬라이더**와 **범례**를 공유하고, 선택 연도는 Zustand 스토어 하나로 관리합니다.

---

## 구조

```
src/
├─ pages/        MapPage · DeckMapPage · ParticlePage · GlobePage
├─ components/   KoreaMap, YearSlider, Legend, RankingList, RegionDetail, StatsSummary, Nav
├─ data/         시도별 연도 데이터
├─ utils/        extinction.ts — 지수 계산, 단계·색 매핑
├─ store/        useAppStore (선택 연도, 선택 지역)
└─ types/
public/
└─ korea-provinces.topo.json   시도 경계 TopoJSON (원본은 data-source/)
```

---

## 모바일 성능 개선 (2026.12)

| 항목 | 전 | 후 |
|---|---|---|
| 첫 지도가 보이기까지 | 17.2초 | 2.4초 |
| 첫 화면에서 받는 양 (gzip) | 2.94MB | 0.25MB |
| 연도를 바꿀 때 | 1,150ms | 47ms |
| 휴대폰(390px)의 2D 지도 | 보이지 않음 | 2.4초 |
| 파티클 한 프레임의 그리기 호출 | 35번 | 19번 |

- **지도 파일:** 시도 경계의 꼭짓점을 183,701개에서 13,981개로 줄이고 TopoJSON으로 바꿨습니다 (`npm run map`). 2D 지도, 3D 지도, 지구본이 한 번 받은 파일을 함께 씁니다.
- **연도 변경:** 지역 모양은 한 번만 계산하고 색만 다시 칠합니다.
- **파티클:** 시도별로 나뉜 17개 묶음을 하나로 합치고, 흔들림 계산을 셰이더로 옮겼습니다. 화면 선명도는 2배까지만 씁니다.
- **휴대폰:** 메뉴를 지도 아래로 옮겼습니다.

측정: Chrome 모바일 에뮬레이션, 1.6Mbps·지연 150ms, CPU 4배 느리게, 5번의 중앙값. 실제 휴대폰에서 잰 값은 아닙니다. 측정과 수정은 AI(Claude)와 함께 했습니다.

---

## 실행하기

```bash
npm install
npm run dev
```

---

## 데이터 안내

시도별 인구 데이터는 통계청 KOSIS 주민등록 인구를 바탕으로 시각화 연습용으로 정리해 코드에 넣은 값입니다.
정확한 통계는 [KOSIS 국가통계포털](https://kosis.kr)에서 확인해 주세요.
