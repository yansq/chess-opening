// Database entity types
export interface Repertoire {
  id: number;
  name: string;
  description: string | null;
  color: 'white' | 'black';
  created_at: number;
  updated_at: number;
}

export interface Line {
  id: number;
  repertoire_id: number;
  name: string;
  eco_code: string | null;
  pgn: string;
  fen: string;
  created_at: number;
}

export interface Position {
  id: number;
  line_id: number;
  fen: string;
  move_number: number;
  parent_position_id: number | null;
  is_key_position: number;
  annotation: string | null;
  created_at: number;
}

export interface Move {
  id: number;
  position_id: number;
  san: string;
  uci: string;
  next_position_id: number | null;
  is_main_line: number;
  move_comment: string | null;
  created_at: number;
}

export interface TrainingItem {
  id: number;
  position_id: number;
  easiness_factor: number;
  interval: number;
  repetitions: number;
  next_review_date: number | null;
  last_review_date: number | null;
  last_quality: number | null;
  created_at: number;
  updated_at: number;
}

// Joined types for queries
export interface PositionWithMoves extends Position {
  moves: Move[];
}

export interface LineWithPositions extends Line {
  positions: PositionWithMoves[];
}

export interface RepertoireWithLines extends Repertoire {
  lines: Line[];
}

// Create input types
export type CreateRepertoireInput = Omit<Repertoire, 'id' | 'created_at' | 'updated_at'>;
export type CreateLineInput = Omit<Line, 'id' | 'created_at'>;
export type CreatePositionInput = Omit<Position, 'id' | 'created_at'>;
export type CreateMoveInput = Omit<Move, 'id' | 'created_at' | 'next_position_id'>;
export type CreateTrainingItemInput = Omit<TrainingItem, 'id' | 'created_at' | 'updated_at'>;

// Chess types
export type ChessColor = 'white' | 'black';
export type MoveQuality = 0 | 1 | 2 | 3 | 4 | 5;

// PGN types
export type PgnImportSource = 'text' | 'files';

export interface PgnImportLineSummary {
  lineId: number;
  name: string;
  moves: number;
}

export interface PgnImportResult {
  source: PgnImportSource;
  totalGames: number;
  importedLines: number;
  skippedGames: number;
  errors: string[];
  lines: PgnImportLineSummary[];
  cancelled?: boolean;
}

export interface PgnParseSummary {
  name: string;
  moves: number;
  result: string | null;
  valid: boolean;
}

export interface PgnParseResult {
  totalGames: number;
  games: PgnParseSummary[];
}

export interface PgnImportOptions {
  repertoireId: number;
  pgnText?: string;
  filePaths?: string[];
}

export interface PgnExportOptions {
  repertoireId: number;
  filePath?: string;
}

export interface PgnExportResult {
  cancelled: boolean;
  filePath: string | null;
  bytes: number;
}

// Opening tree types
export interface OpeningTreeNode {
  id: string;
  fen: string;
  moveNumber: number;
  annotation?: string | null;
}

export interface OpeningTreeEdge {
  from: string;
  to: string;
  san: string;
  count: number;
}

export interface OpeningTree {
  rootIds: string[];
  nodes: OpeningTreeNode[];
  edges: OpeningTreeEdge[];
}
