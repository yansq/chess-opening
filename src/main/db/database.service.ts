import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import {
  Repertoire,
  Line,
  Position,
  Move,
  TrainingItem,
  PositionWithMoves,
  CreateRepertoireInput,
  CreateLineInput,
  CreatePositionInput,
  CreateMoveInput,
  CreateTrainingItemInput,
} from '@shared/types';

// Import schema SQL file
import schemaSql from './schema.sql?raw';

export class DatabaseService {
  private db: Database.Database | null = null;

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    const userDataPath = app.getPath('userData');
    const dbDir = path.join(userDataPath, 'database');

    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    const dbPath = path.join(dbDir, 'chess-opening.db');
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');

    this.loadSchema();
    this.runMigrations();
  }

  private loadSchema(): void {
    if (!this.db) throw new Error('Database not initialized');

    // Use imported schema SQL
    this.db.exec(schemaSql);
  }

  private runMigrations(): void {
    if (!this.db) throw new Error('Database not initialized');

    this.migratePositionsUniqueFen();
  }

  private migratePositionsUniqueFen(): void {
    if (!this.db) throw new Error('Database not initialized');

    const indexes = this.db.prepare(`PRAGMA index_list('positions')`).all() as Array<{
      name: string;
      unique: number;
    }>;

    const uniqueFenIndex = indexes.find((index) => {
      if (index.unique !== 1) return false;
      const columns = this.db!.prepare(`PRAGMA index_info('${index.name}')`).all() as Array<{
        name: string;
      }>;
      return columns.length === 1 && columns[0].name === 'fen';
    });

    if (!uniqueFenIndex) return;

    // Rebuild positions table without UNIQUE constraint on fen
    this.db.exec(`
      PRAGMA foreign_keys=OFF;
      CREATE TABLE positions_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        line_id INTEGER NOT NULL,
        fen TEXT NOT NULL,
        move_number INTEGER NOT NULL,
        parent_position_id INTEGER,
        is_key_position INTEGER DEFAULT 0,
        annotation TEXT,
        created_at INTEGER NOT NULL,
        FOREIGN KEY (line_id) REFERENCES lines(id) ON DELETE CASCADE,
        FOREIGN KEY (parent_position_id) REFERENCES positions(id) ON DELETE SET NULL
      );
      INSERT INTO positions_new (id, line_id, fen, move_number, parent_position_id, is_key_position, annotation, created_at)
      SELECT id, line_id, fen, move_number, parent_position_id, is_key_position, annotation, created_at
      FROM positions;
      DROP TABLE positions;
      ALTER TABLE positions_new RENAME TO positions;
      CREATE INDEX IF NOT EXISTS idx_positions_line_id ON positions(line_id);
      CREATE INDEX IF NOT EXISTS idx_positions_fen ON positions(fen);
      CREATE INDEX IF NOT EXISTS idx_positions_parent_id ON positions(parent_position_id);
      PRAGMA foreign_keys=ON;
    `);
  }

  withTransaction<T>(fn: () => T): T {
    if (!this.db) throw new Error('Database not initialized');
    const tx = this.db.transaction(fn);
    return tx();
  }

  // Repertoire operations
  createRepertoire(input: CreateRepertoireInput): Repertoire {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const stmt = this.db.prepare(`
      INSERT INTO repertoires (name, description, color, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    const result = stmt.run(input.name, input.description, input.color, now, now);
    return this.getRepertoire(result.lastInsertRowid as number);
  }

  getRepertoire(id: number): Repertoire {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM repertoires WHERE id = ?');
    return stmt.get(id) as Repertoire;
  }

  getAllRepertoires(): Repertoire[] {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM repertoires ORDER BY created_at DESC');
    return stmt.all() as Repertoire[];
  }

  updateRepertoire(id: number, input: Partial<CreateRepertoireInput>): Repertoire {
    if (!this.db) throw new Error('Database not initialized');

    const fields: string[] = [];
    const values: any[] = [];

    if (input.name !== undefined) {
      fields.push('name = ?');
      values.push(input.name);
    }
    if (input.description !== undefined) {
      fields.push('description = ?');
      values.push(input.description);
    }
    if (input.color !== undefined) {
      fields.push('color = ?');
      values.push(input.color);
    }

    fields.push('updated_at = ?');
    values.push(Date.now());
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE repertoires
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.getRepertoire(id);
  }

  deleteRepertoire(id: number): void {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('DELETE FROM repertoires WHERE id = ?');
    stmt.run(id);
  }

  // Line operations
  createLine(input: CreateLineInput): Line {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const stmt = this.db.prepare(`
      INSERT INTO lines (repertoire_id, name, eco_code, pgn, fen, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      input.repertoire_id,
      input.name,
      input.eco_code,
      input.pgn,
      input.fen,
      now
    );
    return this.getLine(result.lastInsertRowid as number);
  }

  getLine(id: number): Line {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM lines WHERE id = ?');
    return stmt.get(id) as Line;
  }

  getLinesByRepertoire(repertoireId: number): Line[] {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM lines WHERE repertoire_id = ? ORDER BY name');
    return stmt.all(repertoireId) as Line[];
  }

  updateLine(id: number, input: Partial<CreateLineInput>): Line {
    if (!this.db) throw new Error('Database not initialized');

    const fields: string[] = [];
    const values: any[] = [];

    if (input.name !== undefined) {
      fields.push('name = ?');
      values.push(input.name);
    }
    if (input.eco_code !== undefined) {
      fields.push('eco_code = ?');
      values.push(input.eco_code);
    }
    if (input.pgn !== undefined) {
      fields.push('pgn = ?');
      values.push(input.pgn);
    }
    if (input.fen !== undefined) {
      fields.push('fen = ?');
      values.push(input.fen);
    }

    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE lines
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.getLine(id);
  }

  deleteLine(id: number): void {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('DELETE FROM lines WHERE id = ?');
    stmt.run(id);
  }

  // Position operations
  createPosition(input: CreatePositionInput): Position {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const stmt = this.db.prepare(`
      INSERT INTO positions (line_id, fen, move_number, parent_position_id, is_key_position, annotation, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      input.line_id,
      input.fen,
      input.move_number,
      input.parent_position_id,
      input.is_key_position || 0,
      input.annotation,
      now
    );
    return this.getPosition(result.lastInsertRowid as number);
  }

  getPosition(id: number): Position {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM positions WHERE id = ?');
    return stmt.get(id) as Position;
  }

  getPositionsByLine(lineId: number): Position[] {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM positions WHERE line_id = ? ORDER BY move_number');
    return stmt.all(lineId) as Position[];
  }

  getPositionsWithMovesByRepertoire(repertoireId: number): PositionWithMoves[] {
    if (!this.db) throw new Error('Database not initialized');

    const positions = this.db.prepare(`
      SELECT * FROM positions
      WHERE line_id IN (SELECT id FROM lines WHERE repertoire_id = ?)
      ORDER BY line_id, move_number
    `).all(repertoireId) as Position[];

    return positions.map((position) => ({
      ...position,
      moves: this.getMovesByPosition(position.id),
    }));
  }

  findPositionByFen(fen: string): Position | null {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM positions WHERE fen = ?');
    return stmt.get(fen) as Position | null;
  }

  findPositionByFenInLine(lineId: number, fen: string): Position | null {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM positions WHERE line_id = ? AND fen = ?');
    return stmt.get(lineId, fen) as Position | null;
  }

  updatePosition(id: number, input: Partial<CreatePositionInput>): Position {
    if (!this.db) throw new Error('Database not initialized');

    const fields: string[] = [];
    const values: any[] = [];

    if (input.fen !== undefined) {
      fields.push('fen = ?');
      values.push(input.fen);
    }
    if (input.move_number !== undefined) {
      fields.push('move_number = ?');
      values.push(input.move_number);
    }
    if (input.annotation !== undefined) {
      fields.push('annotation = ?');
      values.push(input.annotation);
    }
    if (input.is_key_position !== undefined) {
      fields.push('is_key_position = ?');
      values.push(input.is_key_position);
    }

    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE positions
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.getPosition(id);
  }

  deletePosition(id: number): void {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('DELETE FROM positions WHERE id = ?');
    stmt.run(id);
  }

  // Move operations
  createMove(input: CreateMoveInput): Move {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const stmt = this.db.prepare(`
      INSERT INTO moves (position_id, san, uci, next_position_id, is_main_line, move_comment, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      input.position_id,
      input.san,
      input.uci,
      null,
      input.is_main_line || 0,
      input.move_comment,
      now
    );
    return this.getMove(result.lastInsertRowid as number);
  }

  getMove(id: number): Move {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM moves WHERE id = ?');
    return stmt.get(id) as Move;
  }

  getMovesByPosition(positionId: number): Move[] {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM moves WHERE position_id = ? ORDER BY id');
    return stmt.all(positionId) as Move[];
  }

  updateMove(id: number, nextPositionId: number | null): Move {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('UPDATE moves SET next_position_id = ? WHERE id = ?');
    stmt.run(nextPositionId, id);
    return this.getMove(id);
  }

  deleteMove(id: number): void {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('DELETE FROM moves WHERE id = ?');
    stmt.run(id);
  }

  // Training item operations
  createTrainingItem(input: CreateTrainingItemInput): TrainingItem {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const stmt = this.db.prepare(`
      INSERT INTO training_items (position_id, easiness_factor, interval, repetitions, next_review_date, last_review_date, last_quality, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      input.position_id,
      input.easiness_factor || 2.5,
      input.interval || 0,
      input.repetitions || 0,
      input.next_review_date || null,
      input.last_review_date || null,
      input.last_quality || null,
      now,
      now
    );
    return this.getTrainingItem(result.lastInsertRowid as number);
  }

  getTrainingItem(id: number): TrainingItem {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM training_items WHERE id = ?');
    return stmt.get(id) as TrainingItem;
  }

  getTrainingItemByPosition(positionId: number): TrainingItem | null {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM training_items WHERE position_id = ?');
    return stmt.get(positionId) as TrainingItem | null;
  }

  getAllTrainingItems(): TrainingItem[] {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM training_items');
    return stmt.all() as TrainingItem[];
  }

  getDueTrainingItems(): TrainingItem[] {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const stmt = this.db.prepare(`
      SELECT * FROM training_items
      WHERE next_review_date IS NULL OR next_review_date <= ?
      ORDER BY next_review_date ASC
    `);
    return stmt.all(now) as TrainingItem[];
  }

  updateTrainingItem(id: number, input: Partial<CreateTrainingItemInput>): TrainingItem {
    if (!this.db) throw new Error('Database not initialized');

    const fields: string[] = [];
    const values: any[] = [];

    if (input.easiness_factor !== undefined) {
      fields.push('easiness_factor = ?');
      values.push(input.easiness_factor);
    }
    if (input.interval !== undefined) {
      fields.push('interval = ?');
      values.push(input.interval);
    }
    if (input.repetitions !== undefined) {
      fields.push('repetitions = ?');
      values.push(input.repetitions);
    }
    if (input.next_review_date !== undefined) {
      fields.push('next_review_date = ?');
      values.push(input.next_review_date);
    }
    if (input.last_review_date !== undefined) {
      fields.push('last_review_date = ?');
      values.push(input.last_review_date);
    }
    if (input.last_quality !== undefined) {
      fields.push('last_quality = ?');
      values.push(input.last_quality);
    }

    fields.push('updated_at = ?');
    values.push(Date.now());
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE training_items
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.getTrainingItem(id);
  }

  deleteTrainingItem(id: number): void {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('DELETE FROM training_items WHERE id = ?');
    stmt.run(id);
  }

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
