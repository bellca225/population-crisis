import raw from './population.json';
import type { RegionData } from '../types';

// 출처: 행정안전부·통계청 KOSIS 주민등록인구(행정구역별, 5세별), 매년 12월 말
// 소멸위험지수 = 20~39세 여성 인구 / 65세 이상 인구

export interface Region {
  code: string;
  name: string;      // 강화군
  fullName: string;  // 인천광역시 강화군
  sido: string;      // 시도 코드
  women: number[];   // YEARS 순서
  elderly: number[];
}

export const YEARS: number[] = raw.years;
export const LAST_YEAR = YEARS[YEARS.length - 1];

export const provinces: Region[] = raw.provinces.map(p => ({ ...p, fullName: p.name, sido: p.code }));

const provinceName = new Map(provinces.map(p => [p.code, p.name]));

export const municipalities: Region[] = raw.municipalities.map(m => {
  const parent = provinceName.get(m.sido) ?? '';
  return { ...m, fullName: parent === m.name ? m.name : `${parent} ${m.name}` };
});

export const nation: Region = { code: '00', name: '전국', fullName: '전국', sido: '00', ...raw.nation };

const byCode = new Map([...provinces, ...municipalities].map(r => [r.code, r]));
export const getRegion = (code: string | null) => (code ? byCode.get(code) : undefined);

export function indexOf(region: Region, year: number): number {
  const i = YEARS.indexOf(year);
  return region.women[i] / region.elderly[i];
}

const totals = new Map(raw.provinces.map(p => [p.code, p.total]));

/** 3D 화면에서 쓰는 시도별 한 해 자료 */
export function getDataByYear(year: number): RegionData[] {
  const i = YEARS.indexOf(year);
  return provinces.map(p => ({
    code: p.code,
    name: p.name,
    year,
    totalPop: totals.get(p.code)?.[i] ?? 0,
    female2039: p.women[i],
    elderly65: p.elderly[i],
    extinctionIndex: p.women[i] / p.elderly[i],
  }));
}
