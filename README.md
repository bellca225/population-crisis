# 🗺️ population-crisis — 지역 소멸위험지수 시각화

전국 시군구 229곳의 **지방소멸위험지수**가 2015년부터 2023년까지 어떻게 변했는지 보고, 내 고향과 내 나이에 맞춰 읽고, 사람을 직접 옮겨 보는 웹앱입니다.

**바로 보기:** https://bellca225.github.io/population-crisis/

![사람이 빛이라면: 200명을 빛 하나로 바꾼 한국](docs/story-open.jpg)

| 2023년 | 시군구 229곳을 줄 세운 모습 |
|---|---|
| ![](docs/story-2023.jpg) | ![](docs/story-line.jpg) |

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
| 1.5 이상 | 저위험 |
| 1.0 ~ 1.5 | 보통 |
| 0.5 ~ 1.0 | 주의 |
| 0.2 ~ 0.5 | 위험 |
| 0.2 미만 | 고위험 |

---

## 화면

| 경로 | 화면 | 사용 기술 | 내용 |
|---|---|---|---|
| `/` | **빛** | Three.js, D3 | 200명을 빛 하나로 바꾼 약 8만 개의 빛(휴대폰은 400명, 약 4만 개). 스크롤하면 지도, 줄 세우기, 두 무더기로 헤쳐 모이고, 끝에서 동네를 골라 가까이 봄 |
| `/map` | **자세히 보기** | D3 (`geoMercator`, `geoPath`) | 시군구 229곳의 단계. 지역을 누르면 여성과 65세 이상 인구의 변화 |
| `/home` | **내 고향** | React | 고향과 태어난 해를 고르면, 20~39세 여성 1명당 65세 이상이 몇 명인지 내 나이와 함께 표시. 주소에 선택이 남아 그대로 공유할 수 있음 |
| `/move` | **옮겨 보기** | React, D3 | 20~39세 여성을 옮겨 시도 17곳을 모두 0.5 이상으로 만드는 시뮬레이션 |
| `/deck` | **3D 기둥** | deck.gl | 지수를 높이로 표현 |
| `/particles` | **점** | Three.js | 인구를 점의 수로, 단계를 색으로 표현 |
| `/globe` | **지구본** | globe.gl | 지구본 위의 시도 |

---

### 색의 뜻

20~39세 여성은 붉은 빛, 65세 이상은 푸른 빛입니다. 지도의 단계 색도 같은 기준이라, 따뜻할수록 지수가 높고 차가울수록 위험한 곳입니다.

### 빛을 그리는 방법

- **한 번에 그립니다.** 빛은 `Points` 하나이고, 세 가지 배치 사이를 옮겨 가는 계산은 셰이더가 합니다. 시군구의 연도별 인구와 자리는 텍스처 한 장에 담았습니다.
- **빛의 자리는 실제 사는 곳이 아닙니다.** 시군구 경계 안에 고르게 흩뿌렸습니다. 기둥의 높이는 빛이 빽빽한 정도입니다.
- **줄 세우기의 자리는 어림입니다.** 지수의 자리에 놓은 뒤, 서로 겹치지 않을 만큼 밀어냈습니다.
- 움직임 줄이기를 켜면 흔들림 없이 장면만 바뀝니다.

---

## 데이터에서 본 것

- 위험 단계(0.5 미만)인 시군구가 2015년 80곳에서 2023년 126곳으로 늘었습니다.
- 같은 기간 전국의 20~39세 여성은 12% 줄고, 65세 이상은 44% 늘었습니다. 지수가 떨어진 데는 65세 이상이 늘어난 영향이 더 큽니다.
- 20~39세 여성이 늘어난 시군구가 28곳 있지만, 지수가 오른 곳은 대구 중구와 경북 예천군뿐입니다.
- 2023년에 시도 17곳을 모두 0.5로 맞추려면 약 28만 7천 명이 옮겨야 합니다.

`/home`의 미래 값은 최근 5년의 변화율을 그대로 늘린 단순 계산이고, 정식 인구 추계가 아닙니다.

---

## 구조

```
src/
├─ story/        첫 화면의 빛 (자료 읽기, 셰이더, 장면)
├─ pages/        StoryPage · MapPage · HomePage · MovePage · DeckMapPage · ParticlePage · GlobePage
├─ components/   KoreaMap, Timeline, Panel, Legend, RankingList, RegionDetail, RegionPicker, Tooltip, Nav
├─ data/         population.json(npm run data로 생성), 인구와 경계를 읽는 코드
├─ utils/        단계와 색, 숫자 표기
└─ store/        선택 연도, 선택 지역
scripts/build-data.mjs     data-source의 원자료로 인구와 경계 파일을 만듭니다
scripts/build-lights.mjs   인구와 경계로 빛의 자리를 만듭니다
```

---

## 모바일 성능 개선 (2026.12)

첫 화면이 색 지도였을 때, 지금의 `/map`에서 잰 값입니다. 새 첫 화면은 아직 재지 않았습니다.

| 항목 | 전 | 후 |
|---|---|---|
| 첫 지도가 보이기까지 | 17.2초 | 2.0초 |
| 첫 화면에서 받는 양 (gzip) | 2.94MB | 0.20MB (글꼴 일부 제외) |
| 연도를 바꿀 때 | 1,150ms | 약 85ms |
| 휴대폰(390px)의 2D 지도 | 보이지 않음 | 1.9초 |
| 파티클 한 프레임의 그리기 호출 | 35번 | 19번 |

- **지도 파일:** 시도 17곳 GeoJSON을 시도와 시군구 229곳이 함께 든 TopoJSON(152KB)으로 바꿨습니다. 모든 화면이 한 번 받은 파일을 함께 씁니다.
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

- **인구:** 행정안전부·통계청 KOSIS 「행정구역(읍면동)별/5세별 주민등록인구」, 2015~2023년. 원자료 파일은 공개 저장소 [chance6269/Local_Extinction](https://github.com/chance6269/Local_Extinction)에 올라온 KOSIS 내려받기 파일을 썼고, 시군구의 65세 이상을 더한 값이 시도 값과 같은지 확인했습니다. 계산한 지수는 한국고용정보원의 2024년 3월 발표와 이어집니다 (부산 2023년 12월 0.500, 2024년 3월 발표 0.490).
- **경계:** 통계청 통계지리정보서비스 2018년 경계(공공누리 제1유형), [southkorea-maps](https://github.com/southkorea/southkorea-maps). 군위군은 모든 해에 대구로, 인천 남구는 미추홀구로 표시합니다.
- **글꼴:** Pretendard, Hahmlet (OFL-1.1)
