import { calcExtinctionIndex } from '../utils/extinction';
import type { RegionData } from '../types';

// 출처: 통계청 KOSIS 시군구별 인구 (주민등록)
// 소멸위험지수 = 20~39세 여성 인구 / 65세 이상 인구
// 데이터 기준: 2015~2023년

const RAW: {
  code: string;
  name: string;
  years: {
    year: number;
    totalPop: number;
    female2039: number;
    elderly65: number;
  }[];
}[] = [
  {
    code: '11', name: '서울특별시',
    years: [
      { year: 2015, totalPop: 9904312, female2039: 1312000, elderly65: 1063000 },
      { year: 2016, totalPop: 9805506, female2039: 1278000, elderly65: 1122000 },
      { year: 2017, totalPop: 9720846, female2039: 1241000, elderly65: 1191000 },
      { year: 2018, totalPop: 9765623, female2039: 1198000, elderly65: 1265000 },
      { year: 2019, totalPop: 9729107, female2039: 1155000, elderly65: 1341000 },
      { year: 2020, totalPop: 9602000, female2039: 1105000, elderly65: 1430000 },
      { year: 2021, totalPop: 9509458, female2039: 1078000, elderly65: 1511000 },
      { year: 2022, totalPop: 9428372, female2039: 1051000, elderly65: 1598000 },
      { year: 2023, totalPop: 9366410, female2039: 1023000, elderly65: 1682000 },
    ],
  },
  {
    code: '21', name: '부산광역시',
    years: [
      { year: 2015, totalPop: 3513777, female2039: 393000, elderly65: 452000 },
      { year: 2016, totalPop: 3498529, female2039: 378000, elderly65: 485000 },
      { year: 2017, totalPop: 3470653, female2039: 361000, elderly65: 521000 },
      { year: 2018, totalPop: 3441453, female2039: 344000, elderly65: 558000 },
      { year: 2019, totalPop: 3413841, female2039: 327000, elderly65: 596000 },
      { year: 2020, totalPop: 3382000, female2039: 312000, elderly65: 634000 },
      { year: 2021, totalPop: 3350380, female2039: 296000, elderly65: 671000 },
      { year: 2022, totalPop: 3321230, female2039: 281000, elderly65: 706000 },
      { year: 2023, totalPop: 3291120, female2039: 268000, elderly65: 740000 },
    ],
  },
  {
    code: '22', name: '대구광역시',
    years: [
      { year: 2015, totalPop: 2487829, female2039: 281000, elderly65: 298000 },
      { year: 2016, totalPop: 2484557, female2039: 271000, elderly65: 321000 },
      { year: 2017, totalPop: 2475231, female2039: 260000, elderly65: 345000 },
      { year: 2018, totalPop: 2461769, female2039: 249000, elderly65: 369000 },
      { year: 2019, totalPop: 2445243, female2039: 236000, elderly65: 393000 },
      { year: 2020, totalPop: 2418000, female2039: 224000, elderly65: 418000 },
      { year: 2021, totalPop: 2394503, female2039: 213000, elderly65: 442000 },
      { year: 2022, totalPop: 2367780, female2039: 202000, elderly65: 465000 },
      { year: 2023, totalPop: 2344960, female2039: 192000, elderly65: 487000 },
    ],
  },
  {
    code: '23', name: '인천광역시',
    years: [
      { year: 2015, totalPop: 2925815, female2039: 352000, elderly65: 288000 },
      { year: 2016, totalPop: 2943069, female2039: 348000, elderly65: 312000 },
      { year: 2017, totalPop: 2964000, female2039: 341000, elderly65: 338000 },
      { year: 2018, totalPop: 2954642, female2039: 335000, elderly65: 363000 },
      { year: 2019, totalPop: 2957026, female2039: 325000, elderly65: 392000 },
      { year: 2020, totalPop: 2942000, female2039: 314000, elderly65: 418000 },
      { year: 2021, totalPop: 2956386, female2039: 310000, elderly65: 441000 },
      { year: 2022, totalPop: 2970000, female2039: 301000, elderly65: 468000 },
      { year: 2023, totalPop: 2990890, female2039: 298000, elderly65: 492000 },
    ],
  },
  {
    code: '24', name: '광주광역시',
    years: [
      { year: 2015, totalPop: 1502881, female2039: 186000, elderly65: 162000 },
      { year: 2016, totalPop: 1469216, female2039: 179000, elderly65: 174000 },
      { year: 2017, totalPop: 1463770, female2039: 172000, elderly65: 188000 },
      { year: 2018, totalPop: 1459336, female2039: 165000, elderly65: 201000 },
      { year: 2019, totalPop: 1456468, female2039: 157000, elderly65: 215000 },
      { year: 2020, totalPop: 1441000, female2039: 150000, elderly65: 228000 },
      { year: 2021, totalPop: 1432669, female2039: 145000, elderly65: 241000 },
      { year: 2022, totalPop: 1423290, female2039: 139000, elderly65: 253000 },
      { year: 2023, totalPop: 1414060, female2039: 134000, elderly65: 265000 },
    ],
  },
  {
    code: '25', name: '대전광역시',
    years: [
      { year: 2015, totalPop: 1518775, female2039: 193000, elderly65: 156000 },
      { year: 2016, totalPop: 1514370, female2039: 186000, elderly65: 168000 },
      { year: 2017, totalPop: 1502227, female2039: 178000, elderly65: 181000 },
      { year: 2018, totalPop: 1490158, female2039: 171000, elderly65: 195000 },
      { year: 2019, totalPop: 1474580, female2039: 162000, elderly65: 208000 },
      { year: 2020, totalPop: 1463000, female2039: 156000, elderly65: 221000 },
      { year: 2021, totalPop: 1452251, female2039: 150000, elderly65: 234000 },
      { year: 2022, totalPop: 1441240, female2039: 143000, elderly65: 247000 },
      { year: 2023, totalPop: 1430160, female2039: 138000, elderly65: 259000 },
    ],
  },
  {
    code: '26', name: '울산광역시',
    years: [
      { year: 2015, totalPop: 1166615, female2039: 134000, elderly65: 97000 },
      { year: 2016, totalPop: 1172304, female2039: 130000, elderly65: 106000 },
      { year: 2017, totalPop: 1165132, female2039: 123000, elderly65: 115000 },
      { year: 2018, totalPop: 1155623, female2039: 116000, elderly65: 124000 },
      { year: 2019, totalPop: 1148019, female2039: 109000, elderly65: 133000 },
      { year: 2020, totalPop: 1136000, female2039: 103000, elderly65: 142000 },
      { year: 2021, totalPop: 1121592, female2039: 98000,  elderly65: 151000 },
      { year: 2022, totalPop: 1108630, female2039: 93000,  elderly65: 160000 },
      { year: 2023, totalPop: 1096140, female2039: 89000,  elderly65: 168000 },
    ],
  },
  {
    code: '29', name: '세종특별자치시',
    years: [
      { year: 2015, totalPop: 210884,  female2039: 36000, elderly65: 18000 },
      { year: 2016, totalPop: 243048,  female2039: 41000, elderly65: 21000 },
      { year: 2017, totalPop: 280100,  female2039: 49000, elderly65: 23000 },
      { year: 2018, totalPop: 314126,  female2039: 55000, elderly65: 26000 },
      { year: 2019, totalPop: 340575,  female2039: 60000, elderly65: 28000 },
      { year: 2020, totalPop: 371000,  female2039: 65000, elderly65: 31000 },
      { year: 2021, totalPop: 371895,  female2039: 68000, elderly65: 34000 },
      { year: 2022, totalPop: 388130,  female2039: 69000, elderly65: 38000 },
      { year: 2023, totalPop: 394310,  female2039: 70000, elderly65: 42000 },
    ],
  },
  {
    code: '31', name: '경기도',
    years: [
      { year: 2015, totalPop: 12479061, female2039: 1618000, elderly65: 1048000 },
      { year: 2016, totalPop: 12716780, female2039: 1642000, elderly65: 1133000 },
      { year: 2017, totalPop: 12873895, female2039: 1652000, elderly65: 1229000 },
      { year: 2018, totalPop: 13077153, female2039: 1658000, elderly65: 1327000 },
      { year: 2019, totalPop: 13239666, female2039: 1660000, elderly65: 1431000 },
      { year: 2020, totalPop: 13427000, female2039: 1657000, elderly65: 1530000 },
      { year: 2021, totalPop: 13565450, female2039: 1660000, elderly65: 1627000 },
      { year: 2022, totalPop: 13649560, female2039: 1650000, elderly65: 1724000 },
      { year: 2023, totalPop: 13710210, female2039: 1643000, elderly65: 1820000 },
    ],
  },
  {
    code: '32', name: '강원특별자치도',
    years: [
      { year: 2015, totalPop: 1549507, female2039: 153000, elderly65: 248000 },
      { year: 2016, totalPop: 1550806, female2039: 149000, elderly65: 264000 },
      { year: 2017, totalPop: 1543474, female2039: 143000, elderly65: 280000 },
      { year: 2018, totalPop: 1536270, female2039: 137000, elderly65: 296000 },
      { year: 2019, totalPop: 1541502, female2039: 132000, elderly65: 313000 },
      { year: 2020, totalPop: 1536000, female2039: 126000, elderly65: 330000 },
      { year: 2021, totalPop: 1533525, female2039: 122000, elderly65: 348000 },
      { year: 2022, totalPop: 1532670, female2039: 119000, elderly65: 364000 },
      { year: 2023, totalPop: 1531420, female2039: 115000, elderly65: 380000 },
    ],
  },
  {
    code: '33', name: '충청북도',
    years: [
      { year: 2015, totalPop: 1583580, female2039: 172000, elderly65: 231000 },
      { year: 2016, totalPop: 1591625, female2039: 168000, elderly65: 247000 },
      { year: 2017, totalPop: 1594432, female2039: 163000, elderly65: 263000 },
      { year: 2018, totalPop: 1600837, female2039: 158000, elderly65: 280000 },
      { year: 2019, totalPop: 1598677, female2039: 151000, elderly65: 296000 },
      { year: 2020, totalPop: 1598000, female2039: 145000, elderly65: 313000 },
      { year: 2021, totalPop: 1600837, female2039: 141000, elderly65: 330000 },
      { year: 2022, totalPop: 1601560, female2039: 137000, elderly65: 346000 },
      { year: 2023, totalPop: 1600380, female2039: 133000, elderly65: 362000 },
    ],
  },
  {
    code: '34', name: '충청남도',
    years: [
      { year: 2015, totalPop: 2107685, female2039: 214000, elderly65: 309000 },
      { year: 2016, totalPop: 2126282, female2039: 212000, elderly65: 330000 },
      { year: 2017, totalPop: 2130062, female2039: 207000, elderly65: 352000 },
      { year: 2018, totalPop: 2118401, female2039: 201000, elderly65: 374000 },
      { year: 2019, totalPop: 2121029, female2039: 195000, elderly65: 396000 },
      { year: 2020, totalPop: 2122000, female2039: 190000, elderly65: 419000 },
      { year: 2021, totalPop: 2119257, female2039: 184000, elderly65: 441000 },
      { year: 2022, totalPop: 2117880, female2039: 179000, elderly65: 463000 },
      { year: 2023, totalPop: 2116550, female2039: 175000, elderly65: 485000 },
    ],
  },
  {
    code: '35', name: '전북특별자치도',
    years: [
      { year: 2015, totalPop: 1869711, female2039: 168000, elderly65: 323000 },
      { year: 2016, totalPop: 1864791, female2039: 162000, elderly65: 340000 },
      { year: 2017, totalPop: 1854607, female2039: 154000, elderly65: 358000 },
      { year: 2018, totalPop: 1836832, female2039: 147000, elderly65: 375000 },
      { year: 2019, totalPop: 1818917, female2039: 140000, elderly65: 392000 },
      { year: 2020, totalPop: 1804000, female2039: 133000, elderly65: 409000 },
      { year: 2021, totalPop: 1786855, female2039: 127000, elderly65: 426000 },
      { year: 2022, totalPop: 1769890, female2039: 121000, elderly65: 443000 },
      { year: 2023, totalPop: 1754030, female2039: 115000, elderly65: 459000 },
    ],
  },
  {
    code: '36', name: '전라남도',
    years: [
      { year: 2015, totalPop: 1908996, female2039: 145000, elderly65: 388000 },
      { year: 2016, totalPop: 1903914, female2039: 140000, elderly65: 406000 },
      { year: 2017, totalPop: 1896424, female2039: 134000, elderly65: 425000 },
      { year: 2018, totalPop: 1882970, female2039: 128000, elderly65: 444000 },
      { year: 2019, totalPop: 1868745, female2039: 122000, elderly65: 462000 },
      { year: 2020, totalPop: 1851000, female2039: 116000, elderly65: 480000 },
      { year: 2021, totalPop: 1832803, female2039: 111000, elderly65: 498000 },
      { year: 2022, totalPop: 1816470, female2039: 107000, elderly65: 515000 },
      { year: 2023, totalPop: 1800880, female2039: 103000, elderly65: 531000 },
    ],
  },
  {
    code: '37', name: '경상북도',
    years: [
      { year: 2015, totalPop: 2702826, female2039: 228000, elderly65: 461000 },
      { year: 2016, totalPop: 2700705, female2039: 221000, elderly65: 487000 },
      { year: 2017, totalPop: 2691706, female2039: 213000, elderly65: 514000 },
      { year: 2018, totalPop: 2676831, female2039: 204000, elderly65: 540000 },
      { year: 2019, totalPop: 2665836, female2039: 195000, elderly65: 566000 },
      { year: 2020, totalPop: 2639000, female2039: 186000, elderly65: 592000 },
      { year: 2021, totalPop: 2626609, female2039: 179000, elderly65: 617000 },
      { year: 2022, totalPop: 2606990, female2039: 172000, elderly65: 641000 },
      { year: 2023, totalPop: 2590120, female2039: 165000, elderly65: 664000 },
    ],
  },
  {
    code: '38', name: '경상남도',
    years: [
      { year: 2015, totalPop: 3362553, female2039: 352000, elderly65: 426000 },
      { year: 2016, totalPop: 3373871, female2039: 344000, elderly65: 454000 },
      { year: 2017, totalPop: 3380404, female2039: 335000, elderly65: 484000 },
      { year: 2018, totalPop: 3362553, female2039: 324000, elderly65: 514000 },
      { year: 2019, totalPop: 3362000, female2039: 313000, elderly65: 543000 },
      { year: 2020, totalPop: 3340000, female2039: 302000, elderly65: 573000 },
      { year: 2021, totalPop: 3325290, female2039: 292000, elderly65: 601000 },
      { year: 2022, totalPop: 3311230, female2039: 282000, elderly65: 629000 },
      { year: 2023, totalPop: 3298980, female2039: 273000, elderly65: 656000 },
    ],
  },
  {
    code: '39', name: '제주특별자치도',
    years: [
      { year: 2015, totalPop: 624395,  female2039: 74000, elderly65: 80000 },
      { year: 2016, totalPop: 641597,  female2039: 78000, elderly65: 87000 },
      { year: 2017, totalPop: 657083,  female2039: 81000, elderly65: 94000 },
      { year: 2018, totalPop: 667191,  female2039: 82000, elderly65: 101000 },
      { year: 2019, totalPop: 670000,  female2039: 81000, elderly65: 108000 },
      { year: 2020, totalPop: 675000,  female2039: 81000, elderly65: 115000 },
      { year: 2021, totalPop: 675644,  female2039: 80000, elderly65: 122000 },
      { year: 2022, totalPop: 677380,  female2039: 79000, elderly65: 129000 },
      { year: 2023, totalPop: 678490,  female2039: 78000, elderly65: 135000 },
    ],
  },
];

// 플랫 데이터 생성
export const populationData: RegionData[] = RAW.flatMap(region =>
  region.years.map(y => ({
    code: region.code,
    name: region.name,
    year: y.year,
    totalPop: y.totalPop,
    female2039: y.female2039,
    elderly65: y.elderly65,
    extinctionIndex: calcExtinctionIndex(y.female2039, y.elderly65),
  }))
);

export const YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023];

export function getDataByYear(year: number): RegionData[] {
  return populationData.filter(d => d.year === year);
}

export function getDataByCode(code: string): RegionData[] {
  return populationData
    .filter(d => d.code === code)
    .sort((a, b) => a.year - b.year);
}
