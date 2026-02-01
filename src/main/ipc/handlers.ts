import { ipcMain } from 'electron';
import { DatabaseService } from '../db/database.service';
import { IPC_CHANNELS } from '@shared/ipc-channels';
import type { CreateRepertoireInput, CreateLineInput, CreatePositionInput, CreateMoveInput, CreateTrainingItemInput } from '@shared/types';

export class IPCHandlers {
  constructor(private db: DatabaseService) {
    this.registerHandlers();
  }

  private registerHandlers(): void {
    // Repertoire handlers
    ipcMain.handle(IPC_CHANNELS.DB_GET_REPERTOIRES, () => {
      return this.db.getAllRepertoires();
    });

    ipcMain.handle(IPC_CHANNELS.DB_GET_REPERTOIRE, (_, id: number) => {
      return this.db.getRepertoire(id);
    });

    ipcMain.handle(IPC_CHANNELS.DB_CREATE_REPERTOIRE, (_, input: CreateRepertoireInput) => {
      return this.db.createRepertoire(input);
    });

    ipcMain.handle(IPC_CHANNELS.DB_UPDATE_REPERTOIRE, (_, id: number, input: Partial<CreateRepertoireInput>) => {
      return this.db.updateRepertoire(id, input);
    });

    ipcMain.handle(IPC_CHANNELS.DB_DELETE_REPERTOIRE, (_, id: number) => {
      return this.db.deleteRepertoire(id);
    });

    // Line handlers
    ipcMain.handle(IPC_CHANNELS.DB_GET_LINES, (_, repertoireId: number) => {
      return this.db.getLinesByRepertoire(repertoireId);
    });

    ipcMain.handle(IPC_CHANNELS.DB_GET_LINE, (_, id: number) => {
      return this.db.getLine(id);
    });

    ipcMain.handle(IPC_CHANNELS.DB_CREATE_LINE, (_, input: CreateLineInput) => {
      return this.db.createLine(input);
    });

    ipcMain.handle(IPC_CHANNELS.DB_UPDATE_LINE, (_, id: number, input: Partial<CreateLineInput>) => {
      return this.db.updateLine(id, input);
    });

    ipcMain.handle(IPC_CHANNELS.DB_DELETE_LINE, (_, id: number) => {
      return this.db.deleteLine(id);
    });

    // Position handlers
    ipcMain.handle(IPC_CHANNELS.DB_GET_POSITIONS, (_, lineId: number) => {
      return this.db.getPositionsByLine(lineId);
    });

    ipcMain.handle(IPC_CHANNELS.DB_GET_POSITION, (_, id: number) => {
      return this.db.getPosition(id);
    });

    ipcMain.handle(IPC_CHANNELS.DB_FIND_POSITION_BY_FEN, (_, fen: string) => {
      return this.db.findPositionByFen(fen);
    });

    ipcMain.handle(IPC_CHANNELS.DB_CREATE_POSITION, (_, input: CreatePositionInput) => {
      return this.db.createPosition(input);
    });

    ipcMain.handle(IPC_CHANNELS.DB_UPDATE_POSITION, (_, id: number, input: Partial<CreatePositionInput>) => {
      return this.db.updatePosition(id, input);
    });

    ipcMain.handle(IPC_CHANNELS.DB_DELETE_POSITION, (_, id: number) => {
      return this.db.deletePosition(id);
    });

    // Move handlers
    ipcMain.handle(IPC_CHANNELS.DB_GET_MOVES, (_, positionId: number) => {
      return this.db.getMovesByPosition(positionId);
    });

    ipcMain.handle(IPC_CHANNELS.DB_GET_MOVE, (_, id: number) => {
      return this.db.getMove(id);
    });

    ipcMain.handle(IPC_CHANNELS.DB_CREATE_MOVE, (_, input: CreateMoveInput) => {
      return this.db.createMove(input);
    });

    ipcMain.handle(IPC_CHANNELS.DB_UPDATE_MOVE, (_, id: number, nextPositionId: number | null) => {
      return this.db.updateMove(id, nextPositionId);
    });

    ipcMain.handle(IPC_CHANNELS.DB_DELETE_MOVE, (_, id: number) => {
      return this.db.deleteMove(id);
    });

    // Training item handlers
    ipcMain.handle(IPC_CHANNELS.DB_GET_TRAINING_ITEMS, () => {
      return this.db.getAllTrainingItems();
    });

    ipcMain.handle(IPC_CHANNELS.DB_GET_TRAINING_ITEM, (_, id: number) => {
      return this.db.getTrainingItem(id);
    });

    ipcMain.handle(IPC_CHANNELS.DB_GET_DUE_TRAINING_ITEMS, () => {
      return this.db.getDueTrainingItems();
    });

    ipcMain.handle(IPC_CHANNELS.DB_GET_TRAINING_ITEM_BY_POSITION, (_, positionId: number) => {
      return this.db.getTrainingItemByPosition(positionId);
    });

    ipcMain.handle(IPC_CHANNELS.DB_CREATE_TRAINING_ITEM, (_, input: CreateTrainingItemInput) => {
      return this.db.createTrainingItem(input);
    });

    ipcMain.handle(IPC_CHANNELS.DB_UPDATE_TRAINING_ITEM, (_, id: number, input: Partial<CreateTrainingItemInput>) => {
      return this.db.updateTrainingItem(id, input);
    });

    ipcMain.handle(IPC_CHANNELS.DB_DELETE_TRAINING_ITEM, (_, id: number) => {
      return this.db.deleteTrainingItem(id);
    });
  }
}
