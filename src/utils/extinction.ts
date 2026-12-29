import type { RiskLevel } from '../types';

export function getRiskLevel(index: number): RiskLevel {
  if (index >= 1.5) return 'safe';
  if (index >= 1.0) return 'normal';
  if (index >= 0.5) return 'caution';
  if (index >= 0.2) return 'risk';
  return 'high-risk';
}

export const RISK_COLORS: Record<RiskLevel, string> = {
  'safe':      '#ff7a5c',
  'normal':    '#d08d7d',
  'caution':   '#7f7f8c',
  'risk':      '#4f7fa6',
  'high-risk': '#9ad4f5',
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  'safe':      '저위험',
  'normal':    '보통',
  'caution':   '주의',
  'risk':      '위험',
  'high-risk': '고위험',
};

export function getRiskColor(index: number): string {
  return RISK_COLORS[getRiskLevel(index)];
}

export const RISK_LEVELS: RiskLevel[] = ['safe', 'normal', 'caution', 'risk', 'high-risk'];

/** 0.5보다 낮으면 위험이나 소멸위험 단계입니다. */
export const RISK_LINE = 0.5;

/** 0.4998처럼 반올림하면 단계가 달라 보이는 값은 내려서 적습니다. */
export function formatIndex(index: number): string {
  const rounded = index.toFixed(2);
  return getRiskLevel(Number(rounded)) === getRiskLevel(index) ? rounded : (Math.floor(index * 100) / 100).toFixed(2);
}
