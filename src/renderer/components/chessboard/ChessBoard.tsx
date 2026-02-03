import React, { useState, useEffect } from 'react';
import { Chessboard } from 'react-chessboard';
import { ChessService } from '../../services/chess.service';
import type { Square } from 'chess.js';
import type { OpeningTree, PgnImportResult } from '@shared/types';

interface ChessBoardProps {
  repertoireId: number;
  repertoireColor: 'white' | 'black';
}

export function ChessBoard({ repertoireId, repertoireColor }: ChessBoardProps) {
  const [chessService] = useState(() => new ChessService());
  const [position, setPosition] = useState(chessService.fen);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [possibleMoves, setPossibleMoves] = useState<Square[]>([]);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [pgnText, setPgnText] = useState('');
  const [importResult, setImportResult] = useState<PgnImportResult | null>(null);
  const [importing, setImporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [openingTree, setOpeningTree] = useState<OpeningTree | null>(null);
  const [selectedFen, setSelectedFen] = useState<string>(chessService.fen);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [boardOrientation, setBoardOrientation] = useState<'white' | 'black'>(
    () => (repertoireColor === 'black' ? 'black' : 'white')
  );

  useEffect(() => {
    setPosition(chessService.fen);
  }, [chessService]);

  useEffect(() => {
    loadOpeningTree();
  }, [repertoireId]);

  useEffect(() => {
    setBoardOrientation(repertoireColor === 'black' ? 'black' : 'white');
  }, [repertoireColor, repertoireId]);

  const loadOpeningTree = async () => {
    try {
      const tree = await window.electronAPI.getOpeningTree(repertoireId);
      setOpeningTree(tree);
      if (tree.rootIds.length > 0 && !tree.nodes.find((node) => node.id === selectedFen)) {
        setPositionFromFen(tree.rootIds[0]);
      }
      setExpandedNodes(new Set(tree.rootIds));
    } catch (error) {
      console.error('Failed to load opening tree:', error);
    }
  };

  const setPositionFromFen = (fen: string, withHistory = false) => {
    try {
      chessService.load(fen);
      setPosition(chessService.fen);
      if (!withHistory) {
        setMoveHistory([]);
        setCurrentMoveIndex(0);
      }
      setSelectedSquare(null);
      setPossibleMoves([]);
      setSelectedFen(fen);
      expandToFen(fen);
    } catch (error) {
      console.error('Failed to load FEN:', error);
    }
  };

  const toggleExpanded = (fen: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(fen)) {
        next.delete(fen);
      } else {
        next.add(fen);
      }
      return next;
    });
  };

  const expandToFen = (fen: string) => {
    if (!openingTree) return;
    const parentByTo = new Map<string, string>();
    openingTree.edges.forEach((edge) => {
      if (!parentByTo.has(edge.to)) parentByTo.set(edge.to, edge.from);
    });
    const next = new Set(expandedNodes);
    let current: string | undefined = fen;
    while (current) {
      next.add(current);
      current = parentByTo.get(current);
    }
    setExpandedNodes(next);
  };

  const onPieceDrop = ({ sourceSquare, targetSquare }: { sourceSquare: string; targetSquare: string | null }) => {
    if (!targetSquare) return false;

    try {
      // Check if move is valid
      if (!chessService.isValidMove(sourceSquare as Square, targetSquare as Square)) {
        return false;
      }

      // Make the move using the SAN
      const san = chessService.getSanFromTo(sourceSquare as Square, targetSquare as Square);
      if (!san) return false;

      const move = chessService.move(san);
      if (move) {
        setPosition(chessService.fen);
        setMoveHistory(chessService.history);
        setCurrentMoveIndex(chessService.history.length);
        setSelectedFen(chessService.fen);
        expandToFen(chessService.fen);
        setSelectedSquare(null);
        setPossibleMoves([]);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Invalid move:', error);
      return false;
    }
  };

  const onSquareClick = ({ square }: { square: string; piece: any }) => {
    if (selectedSquare === square) {
      setSelectedSquare(null);
      setPossibleMoves([]);
    } else if (selectedSquare && possibleMoves.includes(square as Square)) {
      onPieceDrop({ sourceSquare: selectedSquare, targetSquare: square });
    } else {
      setSelectedSquare(square as Square);
      const moves = chessService.getLegalMoves(square as Square);
      setPossibleMoves(moves.map((m) => m.to as Square));
    }
  };

  const onMoveBack = () => {
    if (currentMoveIndex > 0) {
      chessService.undo();
      setPosition(chessService.fen);
      setCurrentMoveIndex(currentMoveIndex - 1);
      setSelectedFen(chessService.fen);
      expandToFen(chessService.fen);
    }
  };

  const onMoveForward = () => {
    if (currentMoveIndex < moveHistory.length) {
      const move = moveHistory[currentMoveIndex];
      chessService.move(move);
      setPosition(chessService.fen);
      setCurrentMoveIndex(currentMoveIndex + 1);
      setSelectedFen(chessService.fen);
      expandToFen(chessService.fen);
    }
  };

  const onReset = () => {
    setPositionFromFen(selectedFen);
  };

  const onToggleBoardOrientation = () => {
    setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'));
  };

  const handleImportText = async () => {
    if (!pgnText.trim()) return;

    try {
      setImporting(true);
      const result = await window.electronAPI.importPgn({
        repertoireId,
        pgnText,
      });
      setImportResult(result);
      await loadOpeningTree();
    } catch (error) {
      console.error('Failed to import PGN:', error);
    } finally {
      setImporting(false);
    }
  };

  const handleImportFiles = async () => {
    try {
      setImporting(true);
      const result = await window.electronAPI.importPgn({ repertoireId });
      setImportResult(result);
      await loadOpeningTree();
    } catch (error) {
      console.error('Failed to import PGN files:', error);
    } finally {
      setImporting(false);
    }
  };

  const handleExport = async () => {
    try {
      const result = await window.electronAPI.exportPgn({ repertoireId });
      if (result.cancelled) {
        setExportStatus('Export cancelled');
      } else {
        setExportStatus(`Exported ${result.bytes} bytes to ${result.filePath}`);
      }
    } catch (error) {
      console.error('Failed to export PGN:', error);
      setExportStatus('Export failed');
    }
  };

  // Build square styles for highlighting
  const squareStyles: Record<string, React.CSSProperties> = {};
  if (selectedSquare) {
    squareStyles[selectedSquare] = {
      background: 'rgba(255, 255, 0, 0.5)',
    };
  }
  possibleMoves.forEach((square) => {
    squareStyles[square] = {
      background: 'rgba(0, 0, 0, 0.2)',
    };
  });

  const edgesByFrom = React.useMemo(() => {
    const map = new Map<string, OpeningTree['edges']>();
    if (!openingTree) return map;
    openingTree.edges.forEach((edge) => {
      const list = map.get(edge.from) || [];
      list.push(edge);
      map.set(edge.from, list);
    });
    map.forEach((list) => list.sort((a, b) => a.san.localeCompare(b.san)));
    return map;
  }, [openingTree]);

  const renderNode = (
    fen: string,
    depth: number,
    rendered: Set<string>
  ): React.ReactNode => {
    if (rendered.has(fen)) {
      return (
        <div style={{ paddingLeft: depth * 12 }} className="text-xs text-muted-foreground">
          <button
            onClick={() => setPositionFromFen(fen)}
            className={`hover:underline ${
              selectedFen === fen ? 'font-semibold text-primary' : ''
            }`}
          >
            ↳ Transposition
          </button>
        </div>
      );
    }

    rendered.add(fen);
    const edges = edgesByFrom.get(fen) || [];
    if (edges.length === 0) return null;

    return edges.map((edge) => {
      const isExpanded = expandedNodes.has(edge.to);
      return (
        <div key={`${edge.from}-${edge.san}-${edge.to}`}>
        <div style={{ paddingLeft: depth * 12 }}>
          <div className="flex items-center gap-1">
            <button
              onClick={() => toggleExpanded(edge.to)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              {expandedNodes.has(edge.to) ? '▾' : '▸'}
            </button>
            <button
              onClick={() => setPositionFromFen(edge.to)}
              className={`text-left text-xs px-2 py-1 rounded-md transition-colors ${
                selectedFen === edge.to
                  ? 'bg-primary text-primary-foreground ring-1 ring-primary/40'
                  : 'hover:bg-secondary'
              }`}
            >
              {edge.san}
              {edge.count > 1 ? ` (${edge.count})` : ''}
            </button>
          </div>
        </div>
        {isExpanded ? renderNode(edge.to, depth + 1, rendered) : null}
        </div>
      );
    });
  };

  const renderedRoots = new Set<string>();

  return (
    <div className="h-full w-full flex gap-6">
      <div className="w-80 border-r border-border pr-4 overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-medium">Opening Tree</div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setShowImportDialog(true);
                setImportResult(null);
                setExportStatus(null);
              }}
              className="px-2 py-1 bg-secondary text-secondary-foreground rounded-md text-xs hover:bg-secondary/80 transition-colors"
            >
              Import
            </button>
            <button
              onClick={handleExport}
              className="px-2 py-1 bg-secondary text-secondary-foreground rounded-md text-xs hover:bg-secondary/80 transition-colors"
            >
              Export
            </button>
          </div>
        </div>

        {exportStatus && (
          <div className="text-xs text-muted-foreground mb-2">{exportStatus}</div>
        )}

        {!openingTree || openingTree.nodes.length === 0 ? (
          <div className="text-sm text-muted-foreground">No PGN lines yet.</div>
        ) : (
          <div className="space-y-2">
            {openingTree.rootIds.map((rootFen, index) => {
              const label = openingTree.rootIds.length > 1 ? `Start #${index + 1}` : 'Start';
              return (
                <div key={rootFen}>
                  <button
                    onClick={() => setPositionFromFen(rootFen)}
                    className={`text-left text-xs px-2 py-1 rounded-md transition-colors ${
                      selectedFen === rootFen
                        ? 'bg-primary text-primary-foreground ring-1 ring-primary/40'
                        : 'hover:bg-secondary'
                    }`}
                  >
                    {label}
                  </button>
                  {renderNode(rootFen, 1, renderedRoots)}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col items-center gap-6">
        <div className="w-full max-w-[860px] flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Repertoire #{repertoireId}
          </div>
        </div>

        <div className="flex items-start gap-4">
          <div className="w-[600px]">
            <Chessboard
              options={{
                position,
                onPieceDrop,
                onSquareClick,
                boardOrientation,
                boardStyle: {
                  borderRadius: '4px',
                  boxShadow: '0 5px 15px rgba(0, 0, 0, 0.3)',
                },
                squareStyles,
              }}
            />
          </div>
          <div className="min-h-[600px] w-12 flex flex-col items-center gap-2">
            <button
              onClick={onToggleBoardOrientation}
              className="h-10 w-10 rounded-md border border-border bg-card text-foreground hover:bg-secondary transition-colors"
              aria-label="Flip board"
              title="Flip board"
            >
              ↻
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={onReset}
            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
          >
            Reset
          </button>
          <button
            onClick={onMoveBack}
            disabled={currentMoveIndex === 0}
            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Back
          </button>
          <span className="text-sm text-muted-foreground min-w-[100px] text-center">
            Move {currentMoveIndex} / {moveHistory.length}
          </span>
          <button
            onClick={onMoveForward}
            disabled={currentMoveIndex >= moveHistory.length}
            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Forward
          </button>
        </div>

        {chessService.isGameOver() && (
          <div className="text-lg font-semibold">
            {chessService.isCheckmate() ? 'Checkmate!' : chessService.isDraw() ? 'Draw!' : 'Game Over'}
          </div>
        )}
      </div>

      {showImportDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card p-6 rounded-lg shadow-lg w-[600px]">
            <h3 className="text-lg font-semibold mb-4">Import PGN</h3>
            <div className="space-y-3">
              <textarea
                value={pgnText}
                onChange={(e) => setPgnText(e.target.value)}
                className="w-full h-40 px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring resize-none font-mono text-sm"
                placeholder="Paste PGN here..."
              />
              <div className="flex items-center gap-2">
                <button
                  onClick={handleImportText}
                  disabled={importing || !pgnText.trim()}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Import Text
                </button>
                <button
                  onClick={handleImportFiles}
                  disabled={importing}
                  className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Import File(s)
                </button>
              </div>
            </div>

            {importResult && !importResult.cancelled && (
              <div className="mt-4 p-3 bg-secondary rounded-md text-sm">
                <div>
                  Imported {importResult.importedLines} of {importResult.totalGames} games.
                  Skipped {importResult.skippedGames}.
                </div>
                {importResult.errors.length > 0 && (
                  <div className="mt-2 text-destructive">
                    {importResult.errors.slice(0, 3).map((err, idx) => (
                      <div key={idx}>{err}</div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowImportDialog(false)}
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
