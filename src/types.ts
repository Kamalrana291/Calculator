export type Theme = 'light' | 'dark';
export type CalcMode = 'standard' | 'scientific';
export type AngleUnit = 'deg' | 'rad';

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
}

export interface CalculatorSettings {
  theme: Theme;
  mode: CalcMode;
  angleUnit: AngleUnit;
  precision: number | 'auto'; // 'auto' or 0-9 decimal places
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface MemoryState {
  value: number;
  hasValue: boolean;
}
