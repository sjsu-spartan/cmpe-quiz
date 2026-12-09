import { useState } from 'react';
import type { PersistedAppState } from '../utils/storage';

export type DriveSyncStatus = 'local' | 'connected' | 'syncing' | 'error';

interface SyncModalProps {
  status: DriveSyncStatus;
  lastSyncedAt: number | null;
  errorMsg: string | null;
  clientId: string;
  hideClientIdInput?: boolean;
  onSaveClientId: (id: string) => void;
  onConnectDrive: (overrideClientId?: string) => void;
  onDisconnectDrive: () => void;
  onSyncNow: () => void;
  state: PersistedAppState;
  onImportState: (next: PersistedAppState) => void;
  onClose: () => void;
}

export function SyncModal({
  status,
  lastSyncedAt,
  errorMsg,
  clientId,
  hideClientIdInput = false,
  onSaveClientId,
  onConnectDrive,
  onDisconnectDrive,
  onSyncNow,
  state,
  onImportState,
  onClose,
}: SyncModalProps) {
  const [draftId, setDraftId] = useState(clientId);
  const [importError, setImportError] = useState<string | null>(null);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cmpe-quiz-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PersistedAppState;
        if (parsed.version !== 1) throw new Error('Unsupported backup version');
        onImportState(parsed);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Invalid JSON backup');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-sync" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>☁️ Progress &amp; Drive Sync</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <p className="modal-subtitle">
          Progress always saves locally in this browser first. Connect Google Drive (private appDataFolder) to sync across devices, with automatic local fallback if Drive is offline.
        </p>

        <div className="sync-status-card">
          <div className="sync-status-row">
            <span className="sync-status-label">Status:</span>
            <span className={`sync-badge sync-${status}`}>
              {status === 'connected'
                ? 'Connected to Google Drive'
                : status === 'syncing'
                ? 'Syncing...'
                : status === 'error'
                ? 'Drive unavailable (using local storage)'
                : 'Local browser storage only'}
            </span>
          </div>
          {lastSyncedAt && (
            <div className="sync-status-row">
              <span className="sync-status-label">Last synced:</span>
              <span>{new Date(lastSyncedAt).toLocaleString()}</span>
            </div>
          )}
          {errorMsg && <p className="sync-error-msg">{errorMsg}</p>}
        </div>

        <div className="sync-section">
          {!hideClientIdInput && (
            <>
              <label className="sync-field-label" htmlFor="gdrive-client-id">
                Google OAuth Web Client ID (public, stored locally)
              </label>
              <div className="sync-id-row">
                <input
                  id="gdrive-client-id"
                  type="text"
                  className="sa-sheet-search"
                  placeholder="xxxxxxxxxx.apps.googleusercontent.com"
                  value={draftId}
                  onChange={(e) => setDraftId(e.target.value)}
                />
                <button
                  type="button"
                  className="sa-view-all-btn"
                  onClick={() => onSaveClientId(draftId)}
                >
                  Save ID
                </button>
              </div>
              <p className="type-filter-note">
                Requires a Google OAuth 2.0 Web Client ID with authorized origin{' '}
                <code>{window.location.origin}</code> and Drive API enabled.
              </p>
            </>
          )}
          <div className="sync-actions">
            {status === 'connected' || status === 'syncing' ? (
              <>
                <button type="button" className="exam-weight-practice" onClick={onSyncNow}>
                  Sync Now
                </button>
                <button type="button" className="sa-view-all-btn" onClick={onDisconnectDrive}>
                  Disconnect Drive
                </button>
              </>
            ) : (
              <button
                type="button"
                className="exam-weight-practice"
                onClick={() => {
                  const trimmed = (hideClientIdInput ? clientId : draftId).trim();
                  if (!hideClientIdInput && trimmed !== clientId) onSaveClientId(trimmed);
                  onConnectDrive(trimmed);
                }}
              >
                Sign in with Google Drive
              </button>
            )}
          </div>
        </div>

        <div className="sync-section sync-backup">
          <span className="sync-field-label">Manual Backup (JSON)</span>
          <div className="sync-actions">
            <button type="button" className="sa-view-all-btn" onClick={handleExport}>
              Export Backup
            </button>
            <label className="sa-view-all-btn sync-import-label">
              Import Backup
              <input type="file" accept="application/json" onChange={handleImport} hidden />
            </label>
          </div>
          {importError && <p className="sync-error-msg">{importError}</p>}
        </div>
      </div>
    </div>
  );
}
