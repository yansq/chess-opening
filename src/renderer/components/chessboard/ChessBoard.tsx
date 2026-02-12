import React, { useState, useEffect } from 'react';
import { Chessboard } from 'react-chessboard';
import { ChessService } from '../../services/chess.service';
import type { Square } from 'chess.js';
import type { OpeningTree, PgnImportResult } from '@shared/types';
import { getMoveSoundType, playMoveSound } from '../../lib/move-sound';

interface ChessBoardProps {
  repertoireId: number;
  repertoireColor: 'white' | 'black';
  repertoireName: string;
  soundEnabled: boolean;
  soundVolume: number;
}

export function ChessBoard({
  repertoireId,
  repertoireColor,
  repertoireName,
  soundEnabled,
  soundVolume,
}: ChessBoardProps) {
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
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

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

  const buildHistoryToFen = (targetFen: string): string[] | null => {
    if (!openingTree) return null;
    const parentEdgeByTo = new Map<string, { from: string; san: string }>();
    openingTree.edges.forEach((edge) => {
      if (!parentEdgeByTo.has(edge.to)) {
        parentEdgeByTo.set(edge.to, { from: edge.from, san: edge.san });
      }
    });

    const history: string[] = [];
    let current = targetFen;
    const visited = new Set<string>();
    while (parentEdgeByTo.has(current)) {
      if (visited.has(current)) break;
      visited.add(current);
      const parent = parentEdgeByTo.get(current);
      if (!parent) break;
      history.push(parent.san);
      current = parent.from;
    }

    if (!openingTree.rootIds.includes(current)) return null;
    return history.reverse();
  };

  const setPositionFromFen = (fen: string, withHistory = false, shouldExpand = true) => {
    try {
      if (withHistory) {
        const history = buildHistoryToFen(fen);
        if (history) {
          chessService.reset();
          history.forEach((san) => chessService.move(san));
          setMoveHistory(history);
          setCurrentMoveIndex(history.length);
        } else {
          chessService.load(fen);
          setMoveHistory([]);
          setCurrentMoveIndex(0);
        }
      } else {
        chessService.load(fen);
        setMoveHistory([]);
        setCurrentMoveIndex(0);
      }

      const nextFen = chessService.fen;
      setPosition(nextFen);
      setSelectedSquare(null);
      setPossibleMoves([]);
      setSelectedFen(nextFen);
      if (shouldExpand) {
        expandToFen(nextFen);
      }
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
        if (soundEnabled) {
          playMoveSound(getMoveSoundType(move), undefined, soundVolume / 100);
        }
        return true;
      }

      return false;
    } catch (error) {
      console.error('Invalid move:', error);
      return false;
    }
  };

  const onSquareClick = ({ square }: { square: string }) => {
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
      const applied = chessService.move(move);
      setPosition(chessService.fen);
      setCurrentMoveIndex(currentMoveIndex + 1);
      setSelectedFen(chessService.fen);
      expandToFen(chessService.fen);
      if (applied && soundEnabled) {
        playMoveSound(getMoveSoundType(applied), undefined, soundVolume / 100);
      }
    }
  };

  const onReset = () => {
    setPositionFromFen(selectedFen);
  };

  const onToggleBoardOrientation = () => {
    setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'));
  };

  const currentPgn = chessService.pgn;
  const displayPgn = currentPgn
    .split('\n')
    .filter((line) => !line.trim().startsWith('['))
    .join('\n')
    .replace(/\s*\*$/, '')
    .trim();

  const onCopyPgn = async () => {
    try {
      await navigator.clipboard.writeText(displayPgn || '');
      setCopyStatus('Copied');
      window.setTimeout(() => setCopyStatus(null), 1200);
    } catch (error) {
      console.error('Failed to copy PGN:', error);
      setCopyStatus('Copy failed');
      window.setTimeout(() => setCopyStatus(null), 1500);
    }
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

  const parentByTo = React.useMemo(() => {
    const map = new Map<string, string>();
    if (!openingTree) return map;
    openingTree.edges.forEach((edge) => {
      if (!map.has(edge.to)) {
        map.set(edge.to, edge.from);
      }
    });
    return map;
  }, [openingTree]);

  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (currentMoveIndex > 0) {
          onMoveBack();
          return;
        }
        const parent = parentByTo.get(selectedFen);
        if (parent) {
          setPositionFromFen(parent, true);
        }
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (currentMoveIndex < moveHistory.length) {
          onMoveForward();
          return;
        }
        const edges = edgesByFrom.get(selectedFen);
        if (edges && edges.length > 0) {
          setPositionFromFen(edges[0].to, true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentMoveIndex,
    moveHistory.length,
    selectedFen,
    edgesByFrom,
    parentByTo,
    onMoveBack,
    onMoveForward,
    setPositionFromFen,
  ]);

  const renderNode = (
    fen: string,
    depth: number,
    rendered: Set<string>
  ): React.ReactNode => {
    if (rendered.has(fen)) {
      return null;
    }

    rendered.add(fen);
    const edges = edgesByFrom.get(fen) || [];
    if (edges.length === 0) return null;
    return edges.map((edge) => {
      let label = edge.san;
      let targetFen = edge.to;

      const chainLabels: string[] = [edge.san];
      const chainFens: string[] = [edge.to];
      const visited = new Set<string>([fen]);
      let current = edge.to;

      while (true) {
        if (visited.has(current)) break;
        visited.add(current);
        if (rendered.has(current)) break;
        const nextEdges = edgesByFrom.get(current) || [];
        if (nextEdges.length !== 1) break;
        const nextEdge = nextEdges[0];
        chainLabels.push(nextEdge.san);
        chainFens.push(nextEdge.to);
        current = nextEdge.to;
      }

      if (chainLabels.length > 1) {
        label = chainLabels.join(' ');
        targetFen = chainFens[chainFens.length - 1];
      }

      const childEdges = edgesByFrom.get(targetFen) || [];
      const hasChildren = childEdges.length > 1;
      const isExpanded = edges.length === 1 || expandedNodes.has(targetFen);
      const containerStyle: React.CSSProperties =
        depth > 0
          ? {
              backgroundImage: 'linear-gradient(hsl(var(--border)), hsl(var(--border)))',
              backgroundSize: '1px 100%',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: `${depth * 12 + 6}px 0`,
            }
          : {};

      const rowStyle: React.CSSProperties = {
        paddingLeft: depth * 12,
      };

      return (
        <div key={`${edge.from}-${edge.san}-${edge.to}`} style={containerStyle}>
          <div style={rowStyle}>
          <div className="flex items-center gap-0">
            {!hasChildren ? (
              <span className="inline-block w-3" />
            ) : (
              <button
                onClick={() => toggleExpanded(targetFen)}
                className="text-xs text-muted-foreground hover:text-foreground -mr-0 -ml-0.5"
              >
                {expandedNodes.has(targetFen) ? '▾' : '▸'}
              </button>
            )}
            <button
              onClick={() => {
                const isExpanded = expandedNodes.has(targetFen);
                if (hasChildren) {
                  toggleExpanded(targetFen);
                }
                setPositionFromFen(targetFen, true, !hasChildren || !isExpanded);
              }}
              className={`text-left text-xs px-1 py-1 rounded-md transition-colors ${
                selectedFen === targetFen
                  ? 'bg-primary text-primary-foreground ring-1 ring-primary/40 ring-inset'
                  : 'hover:bg-secondary'
              }`}
            >
              {label}
              {edge.count > 1 ? ` (${edge.count})` : ''}
            </button>
          </div>
          </div>
          {isExpanded ? renderNode(targetFen, depth + 1, rendered) : null}
        </div>
      );
    });
  };

  const renderedRoots = new Set<string>();
  const selectedAnnotation =
    openingTree?.nodes.find((node) => node.id === selectedFen)?.annotation || null;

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
                    onClick={() => setPositionFromFen(rootFen, true)}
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
            {repertoireName}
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
          <div className="min-h-[600px] w-56 flex flex-col items-start gap-3">
            <button
              onClick={onToggleBoardOrientation}
              className="h-10 w-10 rounded-md border border-border bg-card text-foreground hover:bg-secondary transition-colors"
              aria-label="Flip board"
              title="Flip board"
            >
              ↻
            </button>
            <div className="w-full max-h-128 overflow-y-auto rounded-md border border-border bg-card p-3 text-xs text-muted-foreground">
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
                Annotation
              </div>
              {selectedAnnotation ? (
                <div className="whitespace-pre-wrap text-sm text-foreground">
                  {selectedAnnotation}
                </div>
              ) : (
                <div>No annotation yet.</div>
              )}
            </div>
          </div>
        </div>

        <div className="w-full max-w-[860px]">
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">PGN</div>
            <div className="flex items-center gap-2">
              {copyStatus && (
                <span className="text-xs text-muted-foreground">{copyStatus}</span>
              )}
              <button
                onClick={onCopyPgn}
                className="px-3 py-1.5 bg-secondary text-secondary-foreground rounded-md text-xs hover:bg-secondary/80 transition-colors"
              >
                Copy
              </button>
            </div>
          </div>
          <textarea
            value={displayPgn}
            readOnly
            className="w-full h-28 px-3 py-2 bg-background border border-border rounded-md focus:outline-none font-mono text-xs resize-none"
            placeholder="PGN will appear here..."
          />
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
