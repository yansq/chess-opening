// Global type declarations for window.electronAPI
import type {
  TrainingItem,
  Repertoire,
  Line,
  Position,
  Move,
  PgnImportOptions,
  PgnImportResult,
  PgnExportOptions,
  PgnExportResult,
  PgnParseResult,
  OpeningTree,
} from '@shared/types';

export interface ElectronAPI {
  // Repertoire operations
  getRepertoires: () => Promise<Repertoire[]>;
  getRepertoire: (id: number) => Promise<Repertoire>;
  createRepertoire: (input: any) => Promise<Repertoire>;
  updateRepertoire: (id: number, input: any) => Promise<Repertoire>;
  deleteRepertoire: (id: number) => Promise<void>;

  // Line operations
  getLines: (repertoireId: number) => Promise<Line[]>;
  getLine: (id: number) => Promise<Line>;
  createLine: (input: any) => Promise<Line>;
  updateLine: (id: number, input: any) => Promise<Line>;
  deleteLine: (id: number) => Promise<void>;

  // Position operations
  getPositions: (lineId: number) => Promise<Position[]>;
  getPosition: (id: number) => Promise<Position>;
  findPositionByFen: (fen: string) => Promise<Position | null>;
  createPosition: (input: any) => Promise<Position>;
  updatePosition: (id: number, input: any) => Promise<Position>;
  deletePosition: (id: number) => Promise<void>;

  // Move operations
  getMoves: (positionId: number) => Promise<Move[]>;
  getMove: (id: number) => Promise<Move>;
  createMove: (input: any) => Promise<Move>;
  updateMove: (id: number, nextPositionId: number | null) => Promise<Move>;
  deleteMove: (id: number) => Promise<void>;

  // Training item operations
  getTrainingItems: () => Promise<TrainingItem[]>;
  getTrainingItem: (id: number) => Promise<TrainingItem>;
  getDueTrainingItems: () => Promise<TrainingItem[]>;
  getTrainingItemByPosition: (positionId: number) => Promise<TrainingItem | null>;
  createTrainingItem: (input: any) => Promise<TrainingItem>;
  updateTrainingItem: (id: number, input: any) => Promise<TrainingItem>;
  deleteTrainingItem: (id: number) => Promise<void>;
  getOpeningTree: (repertoireId: number) => Promise<OpeningTree>;

  // PGN operations
  parsePgn: (pgnText: string) => Promise<PgnParseResult>;
  importPgn: (options: PgnImportOptions) => Promise<PgnImportResult>;
  exportPgn: (options: PgnExportOptions) => Promise<PgnExportResult>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
