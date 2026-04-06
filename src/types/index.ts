export interface RegionData {
  code: string;       // 행정구역 코드
  name: string;       // 지역명
  year: number;
  totalPop: number;
  female2039: number; // 20-39세 여성 인구
  elderly65: number;  // 65세 이상 인구
  extinctionIndex: number; // 소멸위험지수 = female2039 / elderly65
}

export type RiskLevel =
  | 'safe'          // >= 1.5
  | 'normal'        // 1.0 ~ 1.5
  | 'caution'       // 0.5 ~ 1.0
  | 'risk'          // 0.2 ~ 0.5
  | 'high-risk';    // < 0.2

export interface RegionSummary {
  code: string;
  name: string;
  extinctionIndex: number;
  riskLevel: RiskLevel;
  totalPop: number;
  female2039: number;
  elderly65: number;
}

export interface YearlyTrend {
  year: number;
  extinctionIndex: number;
  female2039: number;
  elderly65: number;
}
