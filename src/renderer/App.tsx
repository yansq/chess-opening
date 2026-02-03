import React from 'react';
import { ChessBoard } from './components/chessboard/ChessBoard';
import { RepertoireList } from './components/repertoire/RepertoireList';
import { TrainingView } from './components/training/TrainingView';
import type { Repertoire } from '@shared/types';

type View = 'repertoires' | 'training' | 'study';

export function App() {
  const [currentView, setCurrentView] = React.useState<View>('repertoires');
  const [selectedRepertoire, setSelectedRepertoire] = React.useState<Repertoire | null>(null);

  return (
    <div className="h-screen w-screen flex flex-col bg-background text-foreground">
      {/* Header */}
      <header className="h-14 border-b border-border bg-card">
        <div className="h-full px-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold">Chess Opening Trainer</h1>
          <nav className="flex gap-2">
            <button
              onClick={() => setCurrentView('repertoires')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                currentView === 'repertoires'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
              }`}
            >
              Repertoires
            </button>
            <button
              onClick={() => setCurrentView('training')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                currentView === 'training'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
              }`}
            >
              Training
            </button>
            <button
              onClick={() => setCurrentView('study')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                currentView === 'study'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
              }`}
            >
              Study
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        {currentView === 'repertoires' && (
          <div className="h-full flex">
            <div className="w-80 border-r border-border">
              <RepertoireList
                onSelectRepertoire={(repertoire) => {
                  setSelectedRepertoire(repertoire);
                  setCurrentView('study');
                }}
              />
            </div>
            <div className="flex-1 p-6">
              <p className="text-muted-foreground text-center mt-20">
                Select a repertoire to study or create a new one
              </p>
            </div>
          </div>
        )}

        {currentView === 'training' && (
          <TrainingView />
        )}

        {currentView === 'study' && selectedRepertoire && (
          <div className="h-full flex">
            <div className="flex-1 flex items-center justify-center">
              <ChessBoard
                repertoireId={selectedRepertoire.id}
                repertoireColor={selectedRepertoire.color}
                repertoireName={selectedRepertoire.name}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
