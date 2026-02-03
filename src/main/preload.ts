import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/ipc-channels';

const electronAPI = {
  // Repertoire operations
  getRepertoires: () => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_REPERTOIRES),
  getRepertoire: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_REPERTOIRE, id),
  createRepertoire: (input: any) => ipcRenderer.invoke(IPC_CHANNELS.DB_CREATE_REPERTOIRE, input),
  updateRepertoire: (id: number, input: any) => ipcRenderer.invoke(IPC_CHANNELS.DB_UPDATE_REPERTOIRE, id, input),
  deleteRepertoire: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_DELETE_REPERTOIRE, id),

  // Line operations
  getLines: (repertoireId: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_LINES, repertoireId),
  getLine: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_LINE, id),
  createLine: (input: any) => ipcRenderer.invoke(IPC_CHANNELS.DB_CREATE_LINE, input),
  updateLine: (id: number, input: any) => ipcRenderer.invoke(IPC_CHANNELS.DB_UPDATE_LINE, id, input),
  deleteLine: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_DELETE_LINE, id),

  // Position operations
  getPositions: (lineId: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_POSITIONS, lineId),
  getPosition: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_POSITION, id),
  findPositionByFen: (fen: string) => ipcRenderer.invoke(IPC_CHANNELS.DB_FIND_POSITION_BY_FEN, fen),
  createPosition: (input: any) => ipcRenderer.invoke(IPC_CHANNELS.DB_CREATE_POSITION, input),
  updatePosition: (id: number, input: any) => ipcRenderer.invoke(IPC_CHANNELS.DB_UPDATE_POSITION, id, input),
  deletePosition: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_DELETE_POSITION, id),

  // Move operations
  getMoves: (positionId: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_MOVES, positionId),
  getMove: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_MOVE, id),
  createMove: (input: any) => ipcRenderer.invoke(IPC_CHANNELS.DB_CREATE_MOVE, input),
  updateMove: (id: number, nextPositionId: number | null) => ipcRenderer.invoke(IPC_CHANNELS.DB_UPDATE_MOVE, id, nextPositionId),
  deleteMove: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_DELETE_MOVE, id),

  // Training item operations
  getTrainingItems: () => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_TRAINING_ITEMS),
  getTrainingItem: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_TRAINING_ITEM, id),
  getDueTrainingItems: () => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_DUE_TRAINING_ITEMS),
  getTrainingItemByPosition: (positionId: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_TRAINING_ITEM_BY_POSITION, positionId),
  createTrainingItem: (input: any) => ipcRenderer.invoke(IPC_CHANNELS.DB_CREATE_TRAINING_ITEM, input),
  updateTrainingItem: (id: number, input: any) => ipcRenderer.invoke(IPC_CHANNELS.DB_UPDATE_TRAINING_ITEM, id, input),
  deleteTrainingItem: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.DB_DELETE_TRAINING_ITEM, id),
  getOpeningTree: (repertoireId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_GET_OPENING_TREE, repertoireId),

  // PGN operations
  parsePgn: (pgnText: string) => ipcRenderer.invoke(IPC_CHANNELS.PGN_PARSE, pgnText),
  importPgn: (options: any) => ipcRenderer.invoke(IPC_CHANNELS.PGN_IMPORT, options),
  exportPgn: (options: any) => ipcRenderer.invoke(IPC_CHANNELS.PGN_EXPORT, options),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
