-- 开局库 (repertoires)
CREATE TABLE IF NOT EXISTS repertoires (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT NOT NULL CHECK(color IN ('white', 'black')),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

-- 变例 (lines)
CREATE TABLE IF NOT EXISTS lines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    repertoire_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    eco_code TEXT,
    pgn TEXT NOT NULL,
    fen TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (repertoire_id) REFERENCES repertoires(id) ON DELETE CASCADE
);

-- 局面 (positions)
CREATE TABLE IF NOT EXISTS positions (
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

-- 走法 (moves)
CREATE TABLE IF NOT EXISTS moves (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    position_id INTEGER NOT NULL,
    san TEXT NOT NULL,
    uci TEXT NOT NULL,
    next_position_id INTEGER,
    is_main_line INTEGER DEFAULT 0,
    move_comment TEXT,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE CASCADE,
    FOREIGN KEY (next_position_id) REFERENCES positions(id) ON DELETE SET NULL
);

-- 训练项目 (SM-2 算法数据)
CREATE TABLE IF NOT EXISTS training_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    position_id INTEGER NOT NULL UNIQUE,
    easiness_factor REAL DEFAULT 2.5,
    interval INTEGER DEFAULT 0,
    repetitions INTEGER DEFAULT 0,
    next_review_date INTEGER,
    last_review_date INTEGER,
    last_quality INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_lines_repertoire_id ON lines(repertoire_id);
CREATE INDEX IF NOT EXISTS idx_positions_line_id ON positions(line_id);
CREATE INDEX IF NOT EXISTS idx_positions_fen ON positions(fen);
CREATE INDEX IF NOT EXISTS idx_positions_parent_id ON positions(parent_position_id);
CREATE INDEX IF NOT EXISTS idx_moves_position_id ON moves(position_id);
CREATE INDEX IF NOT EXISTS idx_moves_next_position_id ON moves(next_position_id);
CREATE INDEX IF NOT EXISTS idx_training_items_position_id ON training_items(position_id);
CREATE INDEX IF NOT EXISTS idx_training_items_next_review ON training_items(next_review_date);
