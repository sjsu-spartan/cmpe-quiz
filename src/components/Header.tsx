import { formatTime } from '../utils/formatTime';
import type { DriveSyncStatus } from './SyncModal';

interface HeaderProps {
  title: string;
  subtitle?: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  elapsed: number;
  showTimer: boolean;
  showFormula?: boolean;
  showStudyGuide?: boolean;
  onFormula?: () => void;
  onStudyGuide?: () => void;
  onExit?: () => void;
  showExit?: boolean;
  onHome?: () => void;
  showHome?: boolean;
  minimal?: boolean;
  gradient?: string;
  syncStatus?: DriveSyncStatus;
  onSync?: () => void;
}

export function Header({
  title,
  subtitle,
  theme,
  onToggleTheme,
  elapsed,
  showTimer,
  showFormula,
  showStudyGuide,
  onFormula,
  onStudyGuide,
  onExit,
  showExit,
  onHome,
  showHome,
  minimal,
  gradient,
  syncStatus,
  onSync,
}: HeaderProps) {
  const hasGrad = !minimal && !!gradient;
  const style = hasGrad ? { background: gradient } as React.CSSProperties : undefined;

  return (
    <header className={`header ${minimal ? 'header-minimal' : ''} ${hasGrad ? 'header-themed' : ''}`} style={style}>
      {minimal ? (
        <span className="header-logo" aria-label="Gradient">
          <svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true">
            <defs>
              <linearGradient id="hdr-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="55%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill="url(#hdr-grad)" />
            <path d="M18 20h28L32 47Z" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinejoin="round" />
            <circle cx="32" cy="29" r="3" fill="#ffffff" />
          </svg>
        </span>
      ) : (
        <div className="header-titles">
          <h1 className="header-title">{title}</h1>
          {subtitle && <p className="header-subtitle">{subtitle}</p>}
        </div>
      )}
      <div className="header-actions">
        {showHome && onHome && (
          <button className="header-btn header-btn-home" onClick={onHome} title="Back to Home">Home</button>
        )}
        {showExit && onExit && (
          <button className="header-btn header-btn-exit" onClick={onExit} title="Exit quiz">✕</button>
        )}
        {showStudyGuide && onStudyGuide && (
          <button className="header-btn" onClick={onStudyGuide} title="Study guide">📖</button>
        )}
        {showFormula && onFormula && (
          <button className="header-btn" onClick={onFormula} title="Formula sheet">📐</button>
        )}
        {showTimer && (
          <span className="header-timer">{formatTime(elapsed)}</span>
        )}
        {onSync && (
          <button
            className={`header-btn sync-header-btn ${syncStatus === 'connected' ? 'sync-ok' : syncStatus === 'error' ? 'sync-err' : ''}`}
            onClick={onSync}
            title="Sync & Backup (Google Drive + Local)"
          >
            ☁️
          </button>
        )}
        <button className="header-btn theme-btn" onClick={onToggleTheme} title="Toggle theme">
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
      </div>
    </header>
  );
}
