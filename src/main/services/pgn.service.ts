import fs from 'fs';
import path from 'path';
import { Chess } from 'chess.js';
import type { DatabaseService } from '../db/database.service';
import type { PgnImportResult, PgnImportSource, PgnParseResult } from '@shared/types';

type ParsedGame = {
  name: string;
  eco: string | null;
  pgn: string;
  moves: number;
  result: string | null;
  startFen: string;
  history: any[];
  commentsByFen: Map<string, string>;
};

export class PGNService {
  constructor(private db: DatabaseService) {}

  parsePgn(pgnText: string): PgnParseResult {
    const games = this.splitGames(pgnText);
    const summaries = games.map((game, index) => {
      const chess = new Chess();
      try {
        chess.loadPgn(game, { sloppy: true });
      } catch {
        return {
          name: `Game ${index + 1}`,
          moves: 0,
          result: null,
          valid: false,
        };
      }

      const header = chess.header() as Record<string, string>;
      const name = this.resolveGameName(header, index);
      const result = header.Result || null;

      return {
        name,
        moves: chess.history().length,
        result,
        valid: true,
      };
    });

    return {
      totalGames: games.length,
      games: summaries,
    };
  }

  importFromText(
    repertoireId: number,
    pgnText: string,
    source: PgnImportSource = 'text'
  ): PgnImportResult {
    const games = this.splitGames(pgnText);
    const result: PgnImportResult = {
      source,
      totalGames: games.length,
      importedLines: 0,
      skippedGames: 0,
      errors: [],
      lines: [],
    };

    this.db.withTransaction(() => {
      games.forEach((game, index) => {
        const parsed = this.parseGame(game, index);
        if (!parsed) {
          result.skippedGames += 1;
          result.errors.push(`Game ${index + 1}: invalid PGN`);
          return;
        }

        const line = this.db.createLine({
          repertoire_id: repertoireId,
          name: parsed.name,
          eco_code: parsed.eco,
          pgn: parsed.pgn,
          fen: parsed.startFen,
        });

        this.importLinePositions(line.id, parsed);

        result.importedLines += 1;
        result.lines.push({
          lineId: line.id,
          name: parsed.name,
          moves: parsed.moves,
        });
      });
    });

    return result;
  }

  importFromFiles(repertoireId: number, filePaths: string[]): PgnImportResult {
    const combined: PgnImportResult = {
      source: 'files',
      totalGames: 0,
      importedLines: 0,
      skippedGames: 0,
      errors: [],
      lines: [],
    };

    filePaths.forEach((filePath) => {
      const pgnText = fs.readFileSync(filePath, 'utf8');
      const result = this.importFromText(repertoireId, pgnText, 'files');
      combined.totalGames += result.totalGames;
      combined.importedLines += result.importedLines;
      combined.skippedGames += result.skippedGames;
      combined.errors.push(
        ...result.errors.map((error) => `${path.basename(filePath)}: ${error}`)
      );
      combined.lines.push(...result.lines);
    });

    return combined;
  }

  exportRepertoirePgn(repertoireId: number): string {
    const lines = this.db.getLinesByRepertoire(repertoireId);
    if (lines.length === 0) return '';
    return lines.map((line) => line.pgn.trim()).filter(Boolean).join('\n\n');
  }

  private splitGames(pgnText: string): string[] {
    const normalized = pgnText.replace(/\r\n/g, '\n').trim();
    if (!normalized) return [];

    const lines = normalized.split('\n');
    const games: string[] = [];
    let current: string[] = [];
    let sawMovetext = false;

    lines.forEach((line) => {
      const trimmed = line.trim();
      const isTag = trimmed.startsWith('[');
      if (isTag && sawMovetext && current.length > 0) {
        games.push(current.join('\n').trim());
        current = [line];
        sawMovetext = false;
        return;
      }

      current.push(line);
      if (trimmed.length > 0 && !isTag) {
        sawMovetext = true;
      }
    });

    if (current.length > 0) {
      games.push(current.join('\n').trim());
    }

    return games.filter((game) => game.length > 0);
  }

  private parseGame(game: string, index: number): ParsedGame | null {
    const chess = new Chess();
    try {
      chess.loadPgn(game, { sloppy: true });
    } catch {
      return null;
    }

    const header = chess.header() as Record<string, string>;
    const name = this.resolveGameName(header, index);
    const eco = header.ECO || null;
    const pgn = chess.pgn();
    const history = chess.history({ verbose: true }) as any[];
    const commentsByFen = new Map<string, string>();
    chess.getComments().forEach((comment) => {
      if (comment.comment && comment.comment.trim()) {
        commentsByFen.set(comment.fen, comment.comment.trim());
      }
    });
    const startFen = history[0]?.before || header.FEN || new Chess().fen();

    return {
      name,
      eco,
      pgn,
      moves: history.length,
      result: header.Result || null,
      startFen,
      history,
      commentsByFen,
    };
  }

  private importLinePositions(lineId: number, parsed: ParsedGame): void {
    let moveIndex = 0;
    let currentPositionId = this.getOrCreatePosition(
      lineId,
      parsed.startFen,
      moveIndex,
      null,
      parsed.commentsByFen.get(parsed.startFen) || null
    );

    parsed.history.forEach((move) => {
      const nextPositionId = this.getOrCreatePosition(
        lineId,
        move.after,
        moveIndex + 1,
        currentPositionId,
        parsed.commentsByFen.get(move.after) || null
      );

      const createdMove = this.db.createMove({
        position_id: currentPositionId,
        san: move.san,
        uci: move.lan,
        is_main_line: 1,
        move_comment: null,
      });

      this.db.updateMove(createdMove.id, nextPositionId);
      this.ensureTrainingItem(currentPositionId);

      currentPositionId = nextPositionId;
      moveIndex += 1;
    });
  }

  private getOrCreatePosition(
    lineId: number,
    fen: string,
    moveNumber: number,
    parentPositionId: number | null,
    annotation: string | null
  ): number {
    const existing = this.db.findPositionByFenInLine(lineId, fen);
    if (existing) {
      if (annotation && !existing.annotation) {
        this.db.updatePosition(existing.id, { annotation });
      }
      return existing.id;
    }

    const created = this.db.createPosition({
      line_id: lineId,
      fen,
      move_number: moveNumber,
      parent_position_id: parentPositionId,
      is_key_position: 0,
      annotation,
    });

    return created.id;
  }

  private ensureTrainingItem(positionId: number): void {
    const existing = this.db.getTrainingItemByPosition(positionId);
    if (existing) return;

    this.db.createTrainingItem({
      position_id: positionId,
      easiness_factor: 2.5,
      interval: 0,
      repetitions: 0,
      next_review_date: null,
      last_review_date: null,
      last_quality: null,
    });
  }

  private resolveGameName(header: Record<string, string>, index: number): string {
    const candidates = [
      header.Opening,
      header.Event,
      header.Black,
      header.White,
    ].filter((value) => value && value.trim() && value.trim() !== '?');

    if (candidates.length > 0) return candidates[0]!;
    return `Game ${index + 1}`;
  }
}
