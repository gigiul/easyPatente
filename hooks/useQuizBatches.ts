import {
  fetchQuizBatchesByCategory,
  fetchQuizBatchesWithProgress,
  fetchQuizBatchesWithQuestionCounts,
} from '@/queries/quizBatches';
import { useQuizBatchesStore } from '@/store/quizBatches';
import { useCallback, useState } from 'react';

export type QuizBatchesMode = 'quiz' | 'study';

export function useQuizBatches(
  categoryId: string,
  userId?: string,
  mode: QuizBatchesMode = 'quiz'
) {
  const [loading, setLoading] = useState(false);

  // Study lists carry different data (answer counts instead of progress), so
  // they need their own cache slot to avoid mixing with the quiz module list.
  const cacheKey = mode === 'study' ? `study:${categoryId}` : categoryId;

  // Restituiamo undefined dal selettore e assegnamo l'array vuoto fuori.
  // Se restituisci `|| []` *dentro* il selettore, Zustand riceve un array nuovo ogni volta
  // se undefined, e scatena un loop infinito ("Maximum update depth exceeded").
  const batches = useQuizBatchesStore((state) => state.batchesByCategory[cacheKey]) || [];
  const setBatches = useQuizBatchesStore((state) => state.setBatches);

  const fetchBatches = useCallback(() => {
    if (!categoryId) return;

    setLoading(true);

    const fetchFunction =
      mode === 'study'
        ? fetchQuizBatchesWithQuestionCounts(categoryId)
        : userId
          ? fetchQuizBatchesWithProgress(categoryId, userId)
          : fetchQuizBatchesByCategory(categoryId);

    fetchFunction
      .then((data) => {
        setBatches(cacheKey, data || []);
      })
      .catch((error) => {
        console.error('Error fetching quiz batches:', error);
        setBatches(cacheKey, []);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [categoryId, userId, mode, cacheKey, setBatches]);

  return { batches, loading, refresh: fetchBatches };
}
