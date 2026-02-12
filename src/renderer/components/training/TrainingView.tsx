import React, { useState, useEffect } from 'react';
import { ChessService } from '../../services/chess.service';
import { TrainingService } from '../../services/training.service';
import type { TrainingItem, Position, MoveQuality } from '@shared/types';
import { getMoveSoundType, playMoveSound } from '../../lib/move-sound';

type TrainingState = 'idle' | 'question' | 'answer' | 'complete';

interface TrainingViewProps {
  soundEnabled: boolean;
  soundVolume: number;
}

export function TrainingView({ soundEnabled, soundVolume }: TrainingViewProps) {
  const [trainingState, setTrainingState] = useState<TrainingState>('idle');
  const [dueItems, setDueItems] = useState<TrainingItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentPosition, setCurrentPosition] = useState<Position | null>(null);
  const [chessService] = useState(() => new ChessService());
  const [position, setPosition] = useState(chessService.fen);
  const [userMove, setUserMove] = useState<string>('');
  const [correctMove, setCorrectMove] = useState<string>('');
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  useEffect(() => {
    loadDueItems();
  }, []);

  const loadDueItems = async () => {
    try {
      const items = await window.electronAPI.getDueTrainingItems();
      setDueItems(items);
    } catch (error) {
      console.error('Failed to load training items:', error);
    }
  };

  const startTraining = () => {
    if (dueItems.length === 0) return;
    setCurrentIndex(0);
    loadPosition(dueItems[0]);
    setTrainingState('question');
  };

  const loadPosition = async (item: TrainingItem) => {
    try {
      const pos = await window.electronAPI.getPosition(item.position_id);
      setCurrentPosition(pos);
      chessService.load(pos.fen);
      setPosition(chessService.fen);
      setUserMove('');
      setCorrectMove('');
      setIsCorrect(null);

      // Load the correct move from the database
      const moves = await window.electronAPI.getMoves(item.position_id);
      if (moves.length > 0) {
        setCorrectMove(moves[0].san);
      }
    } catch (error) {
      console.error('Failed to load position:', error);
    }
  };

  const makeMove = (from: string, to: string) => {
    // Use the ChessService method to convert from-to to SAN
    const san = chessService.getSanFromTo(from as any, to as any);
    if (!san) return;

    const move = chessService.move(san);
    if (move) {
      setPosition(chessService.fen);
      const isMoveCorrect = move.san === correctMove;
      setIsCorrect(isMoveCorrect);
      setUserMove(move.san);
      setTrainingState('answer');
      if (soundEnabled) {
        playMoveSound(getMoveSoundType(move), undefined, soundVolume / 100);
      }
    }
  };

  const submitFeedback = async (quality: MoveQuality) => {
    if (!currentPosition) return;

    try {
      const trainingItem = await window.electronAPI.getTrainingItemByPosition(currentPosition.id);
      if (!trainingItem) return;

      const sm2Result = TrainingService.calculateNextReview({
        easinessFactor: trainingItem.easiness_factor,
        interval: trainingItem.interval,
        repetitions: trainingItem.repetitions,
        quality,
      });

      await window.electronAPI.updateTrainingItem(trainingItem.id, {
        easiness_factor: sm2Result.easinessFactor,
        interval: sm2Result.interval,
        repetitions: sm2Result.repetitions,
        next_review_date: sm2Result.nextReviewDate,
        last_review_date: Date.now(),
        last_quality: quality,
      });

      // Move to next item
      if (currentIndex < dueItems.length - 1) {
        const nextIndex = currentIndex + 1;
        setCurrentIndex(nextIndex);
        loadPosition(dueItems[nextIndex]);
        setTrainingState('question');
      } else {
        setTrainingState('complete');
      }
    } catch (error) {
      console.error('Failed to update training item:', error);
    }
  };

  return (
    <div className="h-full flex flex-col items-center justify-center p-8">
      {trainingState === 'idle' && (
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-4">Training Session</h2>
          {dueItems.length === 0 ? (
            <p className="text-muted-foreground mb-6">No positions due for review!</p>
          ) : (
            <>
              <p className="text-muted-foreground mb-6">
                {dueItems.length} position{dueItems.length > 1 ? 's' : ''} due for review
              </p>
              <button
                onClick={startTraining}
                className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-lg font-medium"
              >
                Start Training
              </button>
            </>
          )}
        </div>
      )}

      {trainingState === 'question' && currentPosition && (
        <div className="flex flex-col items-center gap-6">
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-2">
              Position {currentIndex + 1} of {dueItems.length}
            </p>
            <h3 className="text-xl font-semibold">Find the best move</h3>
          </div>

          <div className="w-[600px] aspect-square bg-white rounded-lg shadow-lg flex items-center justify-center">
            {/* Chess board visualization - simplified */}
            <div className="text-gray-900 text-center">
              <p className="text-sm">Position loaded</p>
              <p className="text-xs text-gray-500 mt-2">{position}</p>
            </div>
          </div>

          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-4">
              Click on the board to make your move
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={userMove}
                onChange={(e) => setUserMove(e.target.value)}
                placeholder="e2-e4"
                className="px-4 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring w-32"
              />
              <button
                onClick={() => {
                  // Parse move and execute
                  const [from, to] = userMove.split('-');
                  if (from && to) {
                    makeMove(from, to);
                  }
                }}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {trainingState === 'answer' && (
        <div className="flex flex-col items-center gap-6 max-w-md">
          <div className="text-center">
            <div
              className={`text-4xl font-bold mb-2 ${
                isCorrect ? 'text-green-500' : 'text-red-500'
              }`}
            >
              {isCorrect ? '✓ Correct!' : '✗ Incorrect'}
            </div>
            <p className="text-lg">
              Your move: <span className="font-mono">{userMove}</span>
            </p>
            {!isCorrect && (
              <p className="text-muted-foreground">
                Correct move: <span className="font-mono">{correctMove}</span>
              </p>
            )}
          </div>

          {currentPosition?.annotation && (
            <div className="w-full p-4 bg-secondary rounded-lg">
              <p className="text-sm">{currentPosition.annotation}</p>
            </div>
          )}

          <div className="w-full">
            <p className="text-sm text-muted-foreground mb-3 text-center">
              How difficult was this?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => submitFeedback(5)}
                className="flex-1 px-4 py-3 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors"
              >
                Easy
              </button>
              <button
                onClick={() => submitFeedback(4)}
                className="flex-1 px-4 py-3 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 transition-colors"
              >
                Medium
              </button>
              <button
                onClick={() => submitFeedback(3)}
                className="flex-1 px-4 py-3 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors"
              >
                Hard
              </button>
            </div>
            {!isCorrect && (
              <button
                onClick={() => submitFeedback(0)}
                className="w-full mt-2 px-4 py-3 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors"
              >
                Failed
              </button>
            )}
          </div>
        </div>
      )}

      {trainingState === 'complete' && (
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-4">Session Complete!</h2>
          <p className="text-muted-foreground mb-6">
            You've reviewed all {dueItems.length} positions
          </p>
          <button
            onClick={() => {
              setTrainingState('idle');
              loadDueItems();
            }}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            Back to Menu
          </button>
        </div>
      )}
    </div>
  );
}
