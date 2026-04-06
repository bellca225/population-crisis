import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { YEARS } from '../data/populationData';

export default function YearSlider() {
  const { selectedYear, setYear } = useAppStore();
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!playing) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setYear((prev: number) => {
        const idx = YEARS.indexOf(prev);
        if (idx >= YEARS.length - 1) {
          setPlaying(false);
          return prev;
        }
        return YEARS[idx + 1];
      });
    }, 900);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [playing, setYear]);

  const togglePlay = () => {
    if (selectedYear === YEARS[YEARS.length - 1]) {
      setYear(YEARS[0]);
    }
    setPlaying(p => !p);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400 font-medium">연도 선택</span>
        <span className="text-2xl font-bold text-white tracking-tight">{selectedYear}</span>
      </div>

      <input
        type="range"
        min={YEARS[0]}
        max={YEARS[YEARS.length - 1]}
        step={1}
        value={selectedYear}
        onChange={e => setYear(Number(e.target.value))}
        className="w-full accent-blue-500 cursor-pointer"
      />

      <div className="flex justify-between text-xs text-slate-500">
        {YEARS.map(y => (
          <button
            key={y}
            onClick={() => setYear(y)}
            className={`transition-colors ${selectedYear === y ? 'text-blue-400 font-semibold' : 'hover:text-slate-300'}`}
          >
            {y}
          </button>
        ))}
      </div>

      <button
        onClick={togglePlay}
        className="mt-1 w-full py-1.5 rounded-lg text-xs font-medium transition-colors bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-600/30"
      >
        {playing ? '⏸ 일시정지' : '▶ 자동 재생'}
      </button>
    </div>
  );
}
