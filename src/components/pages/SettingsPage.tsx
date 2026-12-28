import { useState } from 'react';
import { Check } from 'lucide-react';
import type { UserProfileRecord } from '../../lib/firebase';

interface SettingsPageProps {
  profile: UserProfileRecord;
  onUpdateSettings: (updates: Partial<UserProfileRecord>) => Promise<void>;
}

export function SettingsPage({ profile, onUpdateSettings }: SettingsPageProps) {
  const [savedBanner, setSavedBanner] = useState(false);

  const theme = profile.theme || 'light';
  const fontSize = profile.fontSize || 'standard';
  const language = profile.language || 'English';
  const notificationsEnabled = profile.notificationsEnabled ?? true;
  const reducedMotion = profile.reducedMotion ?? false;
  const highContrast = profile.highContrast ?? false;

  const applySetting = async (updates: Partial<UserProfileRecord>) => {
    await onUpdateSettings(updates);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">OCEANOUS · Preferences</p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mt-1">Settings</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Customize appearance, notifications, study language, typography scale, and accessibility.
          </p>
        </div>
        {savedBanner && (
          <span className="text-xs text-[#1E8E5A] inline-flex items-center gap-1">
            <Check className="w-3.5 h-3.5" strokeWidth={1.5} /> Saved
          </span>
        )}
      </div>

      {/* Theme */}
      <section className="ocean-glass rounded-[22px] p-6 sm:p-7 space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Appearance Theme</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Primary Premium White Edition (#FAF9F6) with optional Obsidian Dark study mode.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => applySetting({ theme: 'light' })}
            className={`px-4 py-2 text-xs font-medium rounded-[14px] ${
              theme === 'light' ? 'ocean-btn-gold-active' : 'ocean-btn-outline'
            }`}
          >
            Premium White (#FAF9F6)
          </button>
          <button
            type="button"
            onClick={() => applySetting({ theme: 'dark' })}
            className={`px-4 py-2 text-xs font-medium rounded-[14px] ${
              theme === 'dark' ? 'ocean-btn-gold-active' : 'ocean-btn-outline'
            }`}
          >
            Obsidian Dark
          </button>
        </div>
      </section>

      {/* Font Size & Language */}
      <section className="ocean-glass rounded-[22px] p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold">Font Size</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Adjust reading comfort across questions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['compact', 'standard', 'large'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => applySetting({ fontSize: sz })}
                className={`px-3.5 py-2 text-xs font-medium rounded-[14px] capitalize ${
                  fontSize === sz ? 'ocean-btn-gold-active' : 'ocean-btn-outline'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold">Language Preference</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Choose interface &amp; explanation style.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['English', 'Bilingual'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => applySetting({ language: lang })}
                className={`px-3.5 py-2 text-xs font-medium rounded-[14px] ${
                  language === lang ? 'ocean-btn-gold-active' : 'ocean-btn-outline'
                }`}
              >
                {lang === 'Bilingual' ? 'Bilingual (EN + HI terms)' : 'English'}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Notifications & Accessibility */}
      <section className="ocean-glass rounded-[22px] p-6 sm:p-7 space-y-5">
        <h2 className="text-lg font-semibold">Notifications &amp; Accessibility</h2>

        <label className="flex items-center justify-between gap-4 cursor-pointer pb-4 border-b border-[var(--border-hairline)]">
          <div>
            <div className="text-sm font-medium">Daily Practice Reminders</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Show daily goal and streak notifications inside the workspace.
            </div>
          </div>
          <input
            type="checkbox"
            checked={notificationsEnabled}
            onChange={(e) => applySetting({ notificationsEnabled: e.target.checked })}
            className="w-4 h-4 accent-[#C8A96A]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer pb-4 border-b border-[var(--border-hairline)]">
          <div>
            <div className="text-sm font-medium">Reduced Motion</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Disable parallax, magnetic hover physics, and page transition motion.
            </div>
          </div>
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => applySetting({ reducedMotion: e.target.checked })}
            className="w-4 h-4 accent-[#C8A96A]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-medium">High Contrast Borders</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Strengthen hairline card borders and secondary text contrast for accessibility.
            </div>
          </div>
          <input
            type="checkbox"
            checked={highContrast}
            onChange={(e) => applySetting({ highContrast: e.target.checked })}
            className="w-4 h-4 accent-[#C8A96A]"
          />
        </label>
      </section>
    </div>
  );
}
