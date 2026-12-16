export interface DailyMemoryInput {
  /** Civil day in YYYY-MM-DD format, not a UTC timestamp. */
  day: string;
  body: string;
}

export interface DailyMemory extends DailyMemoryInput {
  id: string;
  author_id: string;
  source_task_id?: string;
  created_at: string;
  updated_at: string;
}

export interface DailyMemoryActions {
  dailyMemories: DailyMemory[];
  addDailyMemory(input: DailyMemoryInput): Promise<void>;
  updateDailyMemory(id: string, input: DailyMemoryInput): Promise<void>;
  deleteDailyMemory(id: string): Promise<void>;
}
