import { create } from 'zustand';

interface AppState {
  selectedYear: number;
  selectedRegionCode: string | null;
  hoveredRegionCode: string | null;
  setYear: (year: number | ((prev: number) => number)) => void;
  setSelectedRegion: (code: string | null) => void;
  setHoveredRegion: (code: string | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  selectedYear: 2023,
  selectedRegionCode: null,
  hoveredRegionCode: null,
  setYear: (year) => set(state => ({
    selectedYear: typeof year === 'function' ? year(state.selectedYear) : year,
  })),
  setSelectedRegion: (code) => set({ selectedRegionCode: code }),
  setHoveredRegion: (code) => set({ hoveredRegionCode: code }),
}));
