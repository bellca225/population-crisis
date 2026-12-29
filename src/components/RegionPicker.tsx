import { useState } from 'react';
import { getRegion, municipalities, provinces } from '../data/populationData';

const FIELD = 'min-h-11 min-w-0 border border-ink bg-white px-2 text-[16px]';

interface Props { code: string | null; onChange: (code: string) => void }

export default function RegionPicker({ code, onChange }: Props) {
  const chosen = getRegion(code);
  const [draft, setDraft] = useState('');
  const sido = chosen?.sido ?? draft;
  const options = municipalities.filter(m => m.sido === sido);

  return (
    <div className="grid grid-cols-2 gap-2">
      <select
        aria-label="시도"
        className={FIELD}
        value={sido}
        onChange={e => {
          setDraft(e.target.value);
          // 시도를 고르면 그 안의 첫 시군구를 바로 보여 줍니다.
          const first = municipalities.find(m => m.sido === e.target.value);
          if (first) onChange(first.code);
        }}
      >
        <option value="" disabled>시도</option>
        {provinces.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
      </select>
      <select aria-label="시군구" className={FIELD} value={chosen?.code ?? ''} onChange={e => onChange(e.target.value)} disabled={!sido}>
        <option value="" disabled>시군구</option>
        {options.map(m => <option key={m.code} value={m.code}>{m.name}</option>)}
      </select>
    </div>
  );
}
