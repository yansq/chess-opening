import React from 'react';
import type { AppSettings } from '../../lib/settings';

interface SettingsViewProps {
  settings: AppSettings;
  onSettingChange: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
}

type BooleanSettingKey = {
  [K in keyof AppSettings]: AppSettings[K] extends boolean ? K : never;
}[keyof AppSettings];

type ToggleSetting = {
  key: BooleanSettingKey;
  title: string;
  description: string;
};

const TOGGLE_SETTINGS: ToggleSetting[] = [
  {
    key: 'soundEnabled',
    title: 'Enable Sound Effects',
    description: 'Play sounds for move, capture, and check.',
  },
];

export function SettingsView({ settings, onSettingChange }: SettingsViewProps) {
  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto w-full max-w-3xl">
        <h2 className="text-2xl font-semibold">Settings</h2>

        <div className="mt-6 rounded-lg border border-border bg-card">
          {TOGGLE_SETTINGS.map((item) => (
            <div key={String(item.key)} className="flex items-center justify-between gap-4 p-4 border-b last:border-b-0 border-border">
              <div>
                <div className="text-sm font-medium">{item.title}</div>
                <div className="text-xs text-muted-foreground">{item.description}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings[item.key]}
                aria-label={item.title}
                onClick={() => onSettingChange(item.key, !settings[item.key])}
                className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  settings[item.key]
                    ? 'bg-emerald-600 border-transparent'
                    : 'bg-slate-400 border-slate-500'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full border border-slate-800 bg-slate-700 shadow-sm transition-transform ${
                    settings[item.key] ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 p-4">
            <div>
              <div className="text-sm font-medium">Sound Volume</div>
              <div className="text-xs text-muted-foreground">Adjust move sound volume.</div>
            </div>
            <div className="w-56">
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={settings.soundVolume}
                  disabled={!settings.soundEnabled}
                  onChange={(e) => onSettingChange('soundVolume', Number(e.target.value))}
                  className="w-full accent-emerald-600 disabled:opacity-50"
                  aria-label="Sound Volume"
                />
                <span className="w-10 text-right text-xs text-muted-foreground">{settings.soundVolume}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
