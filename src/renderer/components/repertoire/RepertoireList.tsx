import React, { useState, useEffect } from 'react';
import type { Repertoire } from '@shared/types';

export function RepertoireList({
  onSelectRepertoire,
}: {
  onSelectRepertoire: (repertoire: Repertoire) => void;
}) {
  const [repertoires, setRepertoires] = useState<Repertoire[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newRepertoireName, setNewRepertoireName] = useState('');
  const [newRepertoireDescription, setNewRepertoireDescription] = useState('');
  const [newRepertoireColor, setNewRepertoireColor] = useState<'white' | 'black'>('white');

  useEffect(() => {
    loadRepertoires();
  }, []);

  const loadRepertoires = async () => {
    try {
      setLoading(true);
      const data = await window.electronAPI.getRepertoires();
      setRepertoires(data);
    } catch (error) {
      console.error('Failed to load repertoires:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRepertoire = async () => {
    if (!newRepertoireName.trim()) return;

    try {
      await window.electronAPI.createRepertoire({
        name: newRepertoireName,
        description: newRepertoireDescription || null,
        color: newRepertoireColor,
      });
      setNewRepertoireName('');
      setNewRepertoireDescription('');
      setNewRepertoireColor('white');
      setShowCreateDialog(false);
      await loadRepertoires();
    } catch (error) {
      console.error('Failed to create repertoire:', error);
    }
  };

  const handleDeleteRepertoire = async (id: number) => {
    if (!confirm('Are you sure you want to delete this repertoire?')) return;

    try {
      await window.electronAPI.deleteRepertoire(id);
      await loadRepertoires();
    } catch (error) {
      console.error('Failed to delete repertoire:', error);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Repertoires</h2>
          <button
            onClick={() => setShowCreateDialog(true)}
            className="px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm hover:bg-primary/90 transition-colors"
          >
            + New
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {loading ? (
          <div className="text-center text-muted-foreground py-8">Loading...</div>
        ) : repertoires.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            No repertoires yet. Create your first one!
          </div>
        ) : (
          repertoires.map((repertoire) => (
            <div
              key={repertoire.id}
              className="p-4 bg-card rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer"
              onClick={() => onSelectRepertoire(repertoire)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-medium">{repertoire.name}</h3>
                  {repertoire.description && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {repertoire.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs ${
                        repertoire.color === 'white'
                          ? 'bg-white text-black'
                          : 'bg-black text-white'
                      }`}
                    >
                      {repertoire.color === 'white' ? 'White' : 'Black'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteRepertoire(repertoire.id);
                  }}
                  className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showCreateDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card p-6 rounded-lg shadow-lg w-[400px]">
            <h3 className="text-lg font-semibold mb-4">Create New Repertoire</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input
                  type="text"
                  value={newRepertoireName}
                  onChange={(e) => setNewRepertoireName(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="My Opening Repertoire"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description (optional)</label>
                <textarea
                  value={newRepertoireDescription}
                  onChange={(e) => setNewRepertoireDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  rows={3}
                  placeholder="Add a description..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Color</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setNewRepertoireColor('white')}
                    className={`flex-1 px-4 py-2 rounded-md border transition-colors ${
                      newRepertoireColor === 'white'
                        ? 'bg-white text-black border-primary'
                        : 'bg-background text-foreground border-border'
                    }`}
                  >
                    White
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewRepertoireColor('black')}
                    className={`flex-1 px-4 py-2 rounded-md border transition-colors ${
                      newRepertoireColor === 'black'
                        ? 'bg-black text-white border-primary'
                        : 'bg-background text-foreground border-border'
                    }`}
                  >
                    Black
                  </button>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowCreateDialog(false)}
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateRepertoire}
                disabled={!newRepertoireName.trim()}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
