export interface QuizBatch {
  id: string;
  title: string;
  category_id?: string | null;
  is_random: boolean;
  batch_type: string;
  created_at: string;
  moduleIndex: number;
  // Progress information (added when fetching with user context)
  isCompleted?: boolean;
  hasProgress?: boolean;
  /** null = non ancora completato, true = superato (≤3 errori), false = non superato */
  isPassed?: boolean | null;
  incorrectCount?: number | null;
  /** Study mode: number of questions whose correct answer is "true". */
  trueCount?: number;
  /** Study mode: number of questions whose correct answer is "false". */
  falseCount?: number;
  progress?: {
    completed: boolean;
    completed_at?: string;
    current_question: number;
    answers: Record<string, any>;
  } | null;
}
