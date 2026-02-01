import { Chess, Square, Move } from 'chess.js';

export class ChessService {
  private chess: Chess;

  constructor(fen?: string) {
    this.chess = new Chess(fen);
  }

  get fen(): string {
    return this.chess.fen();
  }

  get turn(): 'w' | 'b' {
    return this.chess.turn();
  }

  get pgn(): string {
    return this.chess.pgn();
  }

  get history(): string[] {
    return this.chess.history();
  }

  get moves(): Move[] {
    return this.chess.moves({ verbose: true });
  }

  move(move: string): Move | null {
    const result = this.chess.move(move);
    return result;
  }

  undo(): void {
    this.chess.undo();
  }

  reset(): void {
    this.chess.reset();
  }

  load(fen: string): void {
    this.chess.load(fen);
  }

  isValidMove(from: Square, to: Square): boolean {
    const moves = this.chess.moves({ square: from, verbose: true });
    return moves.some((m) => m.to === to);
  }

  isGameOver(): boolean {
    return this.chess.isGameOver();
  }

  isCheckmate(): boolean {
    return this.chess.isCheckmate();
  }

  isDraw(): boolean {
    return this.chess.isDraw();
  }

  isStalemate(): boolean {
    return this.chess.isStalemate();
  }

  isCheck(): boolean {
    return this.chess.isCheck();
  }

  getLegalMoves(square?: Square): Move[] {
    return this.chess.moves({ square, verbose: true });
  }

  // Move a piece from one square to another
  moveFromTo(from: Square, to: Square, promotion?: string): Move | null {
    const moves = this.chess.moves({ square: from, verbose: true });
    const move = moves.find((m) => m.to === to);
    if (!move) return null;

    // Use the SAN from the found move
    return this.move(move.san);
  }

  // Get the SAN for a move from one square to another
  getSanFromTo(from: Square, to: Square): string | null {
    const moves = this.chess.moves({ square: from, verbose: true });
    const move = moves.find((m) => m.to === to);
    return move ? move.san : null;
  }
}
