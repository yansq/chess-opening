import React, { useState, useEffect } from 'react';
import { Chessboard } from 'react-chessboard';
import { ChessService } from '../../services/chess.service';
import type { Square } from 'chess.js';

interface ChessBoardProps {
  repertoireId: number;
}

export function ChessBoard({ repertoireId }: ChessBoardProps) {
  const [chessService] = useState(() => new ChessService());
  const [position, setPosition] = useState(chessService.fen);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [possibleMoves, setPossibleMoves] = useState<Square[]>([]);

  useEffect(() => {
    setPosition(chessService.fen);
  }, [chessService]);

  const onPieceDrop = ({ sourceSquare, targetSquare }: { sourceSquare: string; targetSquare: string | null }) => {
    if (!targetSquare) return false;

    try {
      // Check if move is valid
      if (!chessService.isValidMove(sourceSquare as Square, targetSquare as Square)) {
        return false;
      }

      // Make the move using the SAN
      const san = chessService.getSanFromTo(sourceSquare as Square, targetSquare as Square);
      if (!san) return false;

      const move = chessService.move(san);
      if (move) {
        setPosition(chessService.fen);
        setMoveHistory(chessService.history);
        setCurrentMoveIndex(chessService.history.length);
        setSelectedSquare(null);
        setPossibleMoves([]);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Invalid move:', error);
      return false;
    }
  };

  const onSquareClick = ({ square }: { square: string; piece: any }) => {
    if (selectedSquare === square) {
      setSelectedSquare(null);
      setPossibleMoves([]);
    } else if (selectedSquare && possibleMoves.includes(square as Square)) {
      onPieceDrop({ sourceSquare: selectedSquare, targetSquare: square });
    } else {
      setSelectedSquare(square as Square);
      const moves = chessService.getLegalMoves(square as Square);
      setPossibleMoves(moves.map((m) => m.to as Square));
    }
  };

  const onMoveBack = () => {
    if (currentMoveIndex > 0) {
      chessService.undo();
      setPosition(chessService.fen);
      setCurrentMoveIndex(currentMoveIndex - 1);
    }
  };

  const onMoveForward = () => {
    if (currentMoveIndex < moveHistory.length) {
      const move = moveHistory[currentMoveIndex];
      chessService.move(move);
      setPosition(chessService.fen);
      setCurrentMoveIndex(currentMoveIndex + 1);
    }
  };

  const onReset = () => {
    chessService.reset();
    setPosition(chessService.fen);
    setMoveHistory([]);
    setCurrentMoveIndex(0);
    setSelectedSquare(null);
    setPossibleMoves([]);
  };

  // Build square styles for highlighting
  const squareStyles: Record<string, React.CSSProperties> = {};
  if (selectedSquare) {
    squareStyles[selectedSquare] = {
      background: 'rgba(255, 255, 0, 0.5)',
    };
  }
  possibleMoves.forEach((square) => {
    squareStyles[square] = {
      background: 'rgba(0, 0, 0, 0.2)',
    };
  });

  return (
    <div className="flex flex-col items-center gap-6">
      <div style={{ width: '600px' }}>
        <Chessboard
          options={{
            position,
            onPieceDrop,
            onSquareClick,
            boardStyle: {
              borderRadius: '4px',
              boxShadow: '0 5px 15px rgba(0, 0, 0, 0.3)',
            },
            squareStyles,
          }}
        />
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={onReset}
          className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
        >
          Reset
        </button>
        <button
          onClick={onMoveBack}
          disabled={currentMoveIndex === 0}
          className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Back
        </button>
        <span className="text-sm text-muted-foreground min-w-[100px] text-center">
          Move {currentMoveIndex} / {moveHistory.length}
        </span>
        <button
          onClick={onMoveForward}
          disabled={currentMoveIndex >= moveHistory.length}
          className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Forward
        </button>
      </div>

      {chessService.isGameOver() && (
        <div className="text-lg font-semibold">
          {chessService.isCheckmate() ? 'Checkmate!' : chessService.isDraw() ? 'Draw!' : 'Game Over'}
        </div>
      )}
    </div>
  );
}
