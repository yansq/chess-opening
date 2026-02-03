// IPC Channels for main/renderer communication
export const IPC_CHANNELS = {
  // Database operations
  DB_GET_REPERTOIRES: 'db:get-repertoires',
  DB_GET_REPERTOIRE: 'db:get-repertoire',
  DB_CREATE_REPERTOIRE: 'db:create-repertoire',
  DB_UPDATE_REPERTOIRE: 'db:update-repertoire',
  DB_DELETE_REPERTOIRE: 'db:delete-repertoire',

  DB_GET_LINES: 'db:get-lines',
  DB_GET_LINE: 'db:get-line',
  DB_CREATE_LINE: 'db:create-line',
  DB_UPDATE_LINE: 'db:update-line',
  DB_DELETE_LINE: 'db:delete-line',

  DB_GET_POSITIONS: 'db:get-positions',
  DB_GET_POSITION: 'db:get-position',
  DB_GET_OPENING_TREE: 'db:get-opening-tree',
  DB_FIND_POSITION_BY_FEN: 'db:find-position-by-fen',
  DB_CREATE_POSITION: 'db:create-position',
  DB_UPDATE_POSITION: 'db:update-position',
  DB_DELETE_POSITION: 'db:delete-position',

  DB_GET_MOVES: 'db:get-moves',
  DB_GET_MOVE: 'db:get-move',
  DB_CREATE_MOVE: 'db:create-move',
  DB_UPDATE_MOVE: 'db:update-move',
  DB_DELETE_MOVE: 'db:delete-move',

  DB_GET_TRAINING_ITEMS: 'db:get-training-items',
  DB_GET_TRAINING_ITEM: 'db:get-training-item',
  DB_GET_DUE_TRAINING_ITEMS: 'db:get-due-training-items',
  DB_GET_TRAINING_ITEM_BY_POSITION: 'db:get-training-item-by-position',
  DB_CREATE_TRAINING_ITEM: 'db:create-training-item',
  DB_UPDATE_TRAINING_ITEM: 'db:update-training-item',
  DB_DELETE_TRAINING_ITEM: 'db:delete-training-item',

  // PGN operations
  PGN_IMPORT: 'pgn:import',
  PGN_EXPORT: 'pgn:export',
  PGN_PARSE: 'pgn:parse',

  // Chess operations
  CHESS_VALIDATE_MOVE: 'chess:validate-move',
  CHESS_GET_MOVES: 'chess:get-moves',
  CHESS_GET_FEN: 'chess:get-fen',
} as const;

export type IPCChannel = typeof IPC_CHANNELS[keyof typeof IPC_CHANNELS];
