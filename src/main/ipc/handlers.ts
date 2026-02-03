import { ipcMain, dialog } from 'electron';
import fs from 'fs';
import { DatabaseService } from '../db/database.service';
import { PGNService } from '../services/pgn.service';
import { IPC_CHANNELS } from '@shared/ipc-channels';
import type {
  CreateRepertoireInput,
  CreateLineInput,
  CreatePositionInput,
  CreateMoveInput,
  CreateTrainingItemInput,
  PgnImportOptions,
  PgnExportOptions,
  OpeningTree,
} from '@shared/types';

export class IPCHandlers {
  private pgnService: PGNService;

  constructor(private db: DatabaseService) {
    this.pgnService = new PGNService(db);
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

    ipcMain.handle(IPC_CHANNELS.DB_GET_OPENING_TREE, (_, repertoireId: number): OpeningTree => {
      const lines = this.db.getLinesByRepertoire(repertoireId);
      const positions = this.db.getPositionsWithMovesByRepertoire(repertoireId);
      const positionById = new Map(positions.map((position) => [position.id, position]));
      const nodesByFen = new Map<string, { id: string; fen: string; moveNumber: number; annotation: string | null }>();
      const edgesByKey = new Map<string, { from: string; to: string; san: string; count: number }>();

      const ensureNode = (fen: string, moveNumber: number, annotation: string | null) => {
        if (!nodesByFen.has(fen)) {
          nodesByFen.set(fen, { id: fen, fen, moveNumber, annotation });
          return;
        }
        const existing = nodesByFen.get(fen);
        if (existing && !existing.annotation && annotation) {
          existing.annotation = annotation;
        }
      };

      positions.forEach((position) => {
        ensureNode(position.fen, position.move_number, position.annotation);
        position.moves.forEach((move) => {
          if (!move.next_position_id) return;
          const nextPosition = positionById.get(move.next_position_id);
          if (!nextPosition) return;
          ensureNode(nextPosition.fen, nextPosition.move_number, nextPosition.annotation);
          const key = `${position.fen}||${move.san}||${nextPosition.fen}`;
          const existing = edgesByKey.get(key);
          if (existing) {
            existing.count += 1;
          } else {
            edgesByKey.set(key, {
              from: position.fen,
              to: nextPosition.fen,
              san: move.san,
              count: 1,
            });
          }
        });
      });

      let rootIds = Array.from(new Set(lines.map((line) => line.fen)));
      if (rootIds.length === 0) {
        rootIds = positions.filter((p) => p.move_number === 0).map((p) => p.fen);
      }

      return {
        rootIds: Array.from(new Set(rootIds)),
        nodes: Array.from(nodesByFen.values()),
        edges: Array.from(edgesByKey.values()),
      };
    });

    // PGN handlers
    ipcMain.handle(IPC_CHANNELS.PGN_PARSE, (_, pgnText: string) => {
      return this.pgnService.parsePgn(pgnText);
    });

    ipcMain.handle(IPC_CHANNELS.PGN_IMPORT, async (_, options: PgnImportOptions) => {
      const { repertoireId, pgnText, filePaths } = options;

      if (pgnText && pgnText.trim().length > 0) {
        return this.pgnService.importFromText(repertoireId, pgnText, 'text');
      }

      let paths = filePaths;
      if (!paths || paths.length === 0) {
        const result = await dialog.showOpenDialog({
          title: 'Import PGN Files',
          properties: ['openFile', 'multiSelections'],
          filters: [{ name: 'PGN Files', extensions: ['pgn'] }],
        });

        if (result.canceled || result.filePaths.length === 0) {
          return {
            source: 'files',
            totalGames: 0,
            importedLines: 0,
            skippedGames: 0,
            errors: [],
            lines: [],
            cancelled: true,
          };
        }

        paths = result.filePaths;
      }

      return this.pgnService.importFromFiles(repertoireId, paths);
    });

    ipcMain.handle(IPC_CHANNELS.PGN_EXPORT, async (_, options: PgnExportOptions) => {
      const { repertoireId, filePath } = options;
      let targetPath = filePath;

      if (!targetPath) {
        const result = await dialog.showSaveDialog({
          title: 'Export PGN',
          defaultPath: `repertoire-${repertoireId}.pgn`,
          filters: [{ name: 'PGN Files', extensions: ['pgn'] }],
        });

        if (result.canceled || !result.filePath) {
          return { cancelled: true, filePath: null, bytes: 0 };
        }

        targetPath = result.filePath;
      }

      const pgn = this.pgnService.exportRepertoirePgn(repertoireId);
      fs.writeFileSync(targetPath, pgn, 'utf8');

      return {
        cancelled: false,
        filePath: targetPath,
        bytes: Buffer.byteLength(pgn, 'utf8'),
      };
    });
  }
}
