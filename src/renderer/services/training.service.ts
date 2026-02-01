import type { TrainingItem, MoveQuality } from '@shared/types';

export interface SM2Input {
  easinessFactor: number;
  interval: number;
  repetitions: number;
  quality: MoveQuality;
}

export interface SM2Output {
  easinessFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: number;
}

/**
 * SM-2 Spaced Repetition Algorithm
 *
 * Quality rating scale:
 * 5 - Perfect response
 * 4 - Correct response with hesitation
 * 3 - Correct response with difficulty
 * 2 - Incorrect response with some familiarity
 * 1 - Incorrect response with little familiarity
 * 0 - Complete failure
 */
export class TrainingService {
  /**
   * Calculate the next review date based on SM-2 algorithm
   */
  static calculateNextReview(input: SM2Input): SM2Output {
    let { easinessFactor, interval, repetitions, quality } = input;

    // Update easiness factor
    // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    easinessFactor =
      easinessFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

    // Ensure easiness factor doesn't go below 1.3
    easinessFactor = Math.max(1.3, easinessFactor);

    // If quality < 3, reset repetitions
    if (quality < 3) {
      repetitions = 0;
      interval = 1;
    } else {
      repetitions += 1;

      // Calculate interval based on repetition number
      if (repetitions === 1) {
        interval = 1;
      } else if (repetitions === 2) {
        interval = 6;
      } else {
        interval = Math.round(interval * easinessFactor);
      }
    }

    // Calculate next review date
    const nextReviewDate = Date.now() + interval * 24 * 60 * 60 * 1000;

    return {
      easinessFactor,
      interval,
      repetitions,
      nextReviewDate,
    };
  }

  /**
   * Get quality rating from user feedback
   */
  static getQualityFromFeedback(
    correct: boolean,
    difficulty: 'easy' | 'medium' | 'hard'
  ): MoveQuality {
    if (correct && difficulty === 'easy') return 5;
    if (correct && difficulty === 'medium') return 4;
    if (correct && difficulty === 'hard') return 3;
    if (!correct && difficulty === 'hard') return 2;
    if (!correct && difficulty === 'medium') return 1;
    return 0;
  }

  /**
   * Check if a training item is due for review
   */
  static isDue(item: TrainingItem): boolean {
    if (!item.next_review_date) return true;
    return item.next_review_date <= Date.now();
  }

  /**
   * Get the number of days until next review
   */
  static getDaysUntilNext(item: TrainingItem): number {
    if (!item.next_review_date) return 0;
    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.ceil((item.next_review_date - Date.now()) / msPerDay);
  }

  /**
   * Calculate success rate from training history
   */
  static calculateSuccessRate(
    qualities: MoveQuality[]
  ): number {
    if (qualities.length === 0) return 0;
    const correct = qualities.filter((q) => q >= 3).length;
    return (correct / qualities.length) * 100;
  }
}
