import type { Coordinate, LiveLocation, Member, Memory } from '../types';
export type MapProps = {
  memories: Memory[]; locations: LiveLocation[]; members?: readonly Member[]; userId: string; preview: boolean;
  onMemory: (memory: Memory) => void; focus?: Coordinate; pick?: (coordinate: Coordinate) => void;
  selected?: Coordinate;
};
