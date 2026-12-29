import { geoMercator } from 'd3';

const mercator = geoMercator().center([127.75, 36.05]).scale(1).translate([0, 0]);
const unit = 0.47 / (mercator([127, 37])![0] - mercator([126, 37])![0]);

/** 경위도를 빛 지도의 좌표로. 육지가 대략 -1.5에서 1.5 사이에 들어옵니다. scripts/build-lights.mjs와 같은 식입니다. */
export function toStage([lon, lat]: number[]): [number, number] {
  const [x, y] = mercator([lon, lat])!;
  return [x * unit, -y * unit];
}
