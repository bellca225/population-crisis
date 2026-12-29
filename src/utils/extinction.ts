import type { RiskLevel } from '../types';

export function calcExtinctionIndex(female2039: number, elderly65: number): number {
  if (elderly65 === 0) return 999;
  return parseFloat((female2039 / elderly65).toFixed(3));
}

export function getRiskLevel(index: number): RiskLevel {
  if (index >= 1.5) return 'safe';
  if (index >= 1.0) return 'normal';
  if (index >= 0.5) return 'caution';
  if (index >= 0.2) return 'risk';
  return 'high-risk';
}

export const RISK_COLORS: Record<RiskLevel, string> = {
  'safe':      '#0d3b2e',
  'normal':    '#2c6b47',
  'caution':   '#7f9a3c',
  'risk':      '#c77f1e',
  'high-risk': '#fffaf0',
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  'safe':      '안전',
  'normal':    '보통',
  'caution':   '주의',
  'risk':      '위험',
  'high-risk': '소멸위험',
};

export function getRiskColor(index: number): string {
  return RISK_COLORS[getRiskLevel(index)];
}

export const RISK_LEVELS: RiskLevel[] = ['safe', 'normal', 'caution', 'risk', 'high-risk'];

/** 0.5보다 낮으면 위험이나 소멸위험 단계입니다. */
export const RISK_LINE = 0.5;
