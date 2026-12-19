import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderOpen,
  Globe,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatWesternNumber, TRANSLATIONS } from '../i18n/translations';
import type { ConnectionSourceType, Language } from '../types/dashboard';
import { parseKoboUrl, type RemoteLoadProgress } from '../utils/dataIngestion';
import { IconAsset } from './IconAsset';

interface ConnectionPanelProps {
  panelRef: React.RefObject<HTMLElement | null>;
  lang: Language;
  sourceType: ConnectionSourceType;
  onChangeSourceType: (type: ConnectionSourceType) => void;
  url: string;
  onChangeUrl: (url: string) => void;
  token: string;
  onChangeToken: (token: string) => void;
  autoSyncMinutes: number;
  onChangeAutoSync: (mins: number) => void;
  loading: boolean;
  progress: RemoteLoadProgress | null;
  statusMessage: { type: 'success' | 'error' | 'info'; text: string } | null;
  activeDatasetLabel: string;
  rowCount: number;
  onConnect: () => void;
  onTest: () => void;
  onRefresh: () => void;
  onImportFile: (file: File) => void;
  onSaveConnection: () => void;
  onLoadSavedConnection: () => void;
  onForgetConnection: () => void;
  onRestoreDemo: () => void;
  onHide: () => void;
}

export const ConnectionPanel: React.FC<ConnectionPanelProps> = ({
  panelRef,
  lang,
  sourceType,
  onChangeSourceType,
  url,
  onChangeUrl,
  token,
  onChangeToken,
  autoSyncMinutes,
  onChangeAutoSync,
  loading,
  progress,
  statusMessage,
  activeDatasetLabel,
  rowCount,
  onConnect,
  onTest,
  onRefresh,
  onImportFile,
  onSaveConnection,
  onLoadSavedConnection,
  onForgetConnection,
  onRestoreDemo,
  onHide,
}) => {
  const t = TRANSLATIONS[lang];
  const [showToken, setShowToken] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedKobo = useMemo(() => {
    if (sourceType !== 'kobo' || !url.trim()) return null;
    const info = parseKoboUrl(url);
    return info.valid ? info : null;
  }, [sourceType, url]);

  const tabs: Array<{ id: ConnectionSourceType; label: string; icon?: string }> = [
    { id: 'kobo', label: t.connection.sources.kobo, icon: 'connection-kobo.svg' },
    { id: 'local', label: t.connection.sources.local, icon: 'connection-local-file.svg' },
    { id: 'gdrive', label: t.connection.sources.gdrive, icon: 'connection-google-drive.svg' },
    { id: 'onedrive', label: t.connection.sources.onedrive, icon: 'connection-onedrive.svg' },
    { id: 'url', label: t.connection.sources.url },
  ];

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onImportFile(file);
  };

  return (
    <section
      ref={panelRef}
      aria-label={t.connection.title}
      className="chart-surface rounded-2xl p-4 sm:p-5 animate-panel-enter border-[#D7B2B9]"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#E5D8DC]">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-[#7D1828]">{t.connection.title}</h2>
          <p className="text-xs text-[#5D5A60] mt-0.5">{t.connection.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#5D5A60] tabular-nums-western">
            {activeDatasetLabel} · <strong>{formatWesternNumber(rowCount)}</strong> {t.connection.recordsUnit}
          </span>
          <button
            type="button"
            onClick={onHide}
            className="px-3 py-1.5 rounded-lg border border-[#D7B2B9] text-xs font-semibold text-[#5D5A60] hover:bg-[#F3F4F6] hover:text-[#25252A] transition-colors whitespace-nowrap"
          >
            {t.connection.hidePanel}
          </button>
        </div>
      </div>

      {/* Source Tabs */}
      <div className="flex flex-wrap items-center gap-2 mt-4">
        {tabs.map((tab) => {
          const active = sourceType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSourceType(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                active
                  ? 'bg-[#7D1828] text-white shadow-sm'
                  : 'bg-[#F3F4F6] text-[#25252A] hover:bg-[#E5D8DC]/70'
              }`}
            >
              {tab.icon ? (
                <IconAsset name={tab.icon} alt="" className={`w-4 h-4 ${active ? 'brightness-0 invert' : ''}`} />
              ) : (
                <Globe className="w-4 h-4" />
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Source Form Body */}
      <div className="mt-4">
        {sourceType === 'kobo' && (
          <div className="space-y-3">
            {/* EXACTLY TWO TEXT BOXES FOR KOBO */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-8">
                <label htmlFor="kobo-full-url" className="block text-xs font-semibold text-[#25252A] mb-1">
                  {t.connection.koboUrlLabel}
                </label>
                <input
                  id="kobo-full-url"
                  type="url"
                  dir="ltr"
                  value={url}
                  onChange={(e) => onChangeUrl(e.target.value)}
                  placeholder={t.connection.koboUrlPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7B2B9] bg-white text-xs sm:text-sm font-mono text-[#25252A] focus:outline-none focus:ring-2 focus:ring-[#7D1828]"
                />
              </div>

              <div className="lg:col-span-4">
                <label htmlFor="kobo-api-token" className="block text-xs font-semibold text-[#25252A] mb-1">
                  {t.connection.koboTokenLabel}
                </label>
                <div className="relative flex items-center">
                  <input
                    id="kobo-api-token"
                    type={showToken ? 'text' : 'password'}
                    dir="ltr"
                    value={token}
                    onChange={(e) => onChangeToken(e.target.value)}
                    placeholder={t.connection.koboTokenPlaceholder}
                    autoComplete="off"
                    className="w-full ps-3.5 pe-16 py-2.5 rounded-xl border border-[#D7B2B9] bg-white text-xs sm:text-sm font-mono text-[#25252A] focus:outline-none focus:ring-2 focus:ring-[#7D1828]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((prev) => !prev)}
                    className="absolute end-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-[#5D5A60] hover:bg-[#F3F4F6]"
                  >
                    {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showToken ? t.connection.hideToken : t.connection.showToken}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Read-only live parsed Kobo URL metadata */}
            {parsedKobo && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#5D5A60] px-1 tabular-nums-western">
                <span className="font-semibold text-[#7D1828]">{t.connection.parsedDetected}:</span>
                <span>
                  {t.connection.parsedHost}: <strong className="font-mono">{parsedKobo.origin}</strong>
                </span>
                {parsedKobo.assetUid && (
                  <span>
                    {t.connection.parsedAsset}: <strong className="font-mono">{parsedKobo.assetUid}</strong>
                  </span>
                )}
                {parsedKobo.exportSettingUid && (
                  <span>
                    {t.connection.parsedExport}: <strong className="font-mono">{parsedKobo.exportSettingUid}</strong>
                  </span>
                )}
                <span>
                  {t.connection.parsedFormat}: <strong className="font-mono uppercase">{parsedKobo.format}</strong>
                </span>
              </div>
            )}
          </div>
        )}

        {(sourceType === 'gdrive' || sourceType === 'onedrive' || sourceType === 'url') && (
          <div>
            <label htmlFor="remote-shared-url" className="block text-xs font-semibold text-[#25252A] mb-1">
              {t.connection.genericUrlLabel}
            </label>
            <input
              id="remote-shared-url"
              type="url"
              dir="ltr"
              value={url}
              onChange={(e) => onChangeUrl(e.target.value)}
              placeholder={
                sourceType === 'gdrive'
                  ? t.connection.gdrivePlaceholder
                  : sourceType === 'onedrive'
                    ? t.connection.onedrivePlaceholder
                    : t.connection.urlPlaceholder
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7B2B9] bg-white text-xs sm:text-sm font-mono text-[#25252A] focus:outline-none focus:ring-2 focus:ring-[#7D1828]"
            />
          </div>
        )}

        {sourceType === 'local' && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${
              dragActive
                ? 'border-[#7D1828] bg-[#E5D8DC]/40'
                : 'border-[#D7B2B9] bg-[#F3F4F6]/50 hover:bg-[#E5D8DC]/25'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportFile(file);
                e.target.value = '';
              }}
            />
            <div className="flex flex-col items-center gap-2">
              <span className="w-10 h-10 rounded-xl bg-white border border-[#E5D8DC] flex items-center justify-center shadow-sm">
                <Upload className="w-5 h-5 text-[#7D1828]" />
              </span>
              <div className="text-xs sm:text-sm font-semibold text-[#25252A]">{t.connection.localFileLabel}</div>
              <div className="text-xs text-[#5D5A60]">{t.connection.localFileHint}</div>
              <span className="mt-1 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#7D1828] text-white text-xs font-semibold">
                {t.connection.localFileButton}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Action buttons row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 pt-3.5 border-t border-[#E5D8DC]/70">
        <div className="flex flex-wrap items-center gap-2">
          {sourceType !== 'local' && (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={onConnect}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7D1828] text-white text-xs font-semibold hover:bg-[#9C3346] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <span>{t.connection.connect}</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onTest}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D7B2B9] bg-white text-xs font-semibold text-[#25252A] hover:bg-[#F3F4F6] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <span>{t.connection.testConnection}</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onRefresh}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D7B2B9] bg-white text-xs font-semibold text-[#25252A] hover:bg-[#F3F4F6] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{t.connection.refresh}</span>
              </button>
            </>
          )}

          {sourceType !== 'local' && (
            <>
              <button
                type="button"
                onClick={onSaveConnection}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5D8DC] bg-[#F3F4F6]/80 text-xs font-medium text-[#25252A] hover:bg-[#E5D8DC]/70 transition-colors whitespace-nowrap"
              >
                <Bookmark className="w-3.5 h-3.5 text-[#7D1828]" />
                <span>{t.connection.saveConnection}</span>
              </button>
              <button
                type="button"
                onClick={onLoadSavedConnection}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5D8DC] bg-[#F3F4F6]/80 text-xs font-medium text-[#25252A] hover:bg-[#E5D8DC]/70 transition-colors whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#3599B8]" />
                <span>{t.connection.loadConnection}</span>
              </button>
              <button
                type="button"
                onClick={onForgetConnection}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5D8DC] bg-[#F3F4F6]/80 text-xs font-medium text-[#5D5A60] hover:bg-[#FB8281]/20 hover:text-[#7D1828] transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.connection.forgetConnection}</span>
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sourceType !== 'local' && (
            <label className="inline-flex items-center gap-2 text-xs text-[#5D5A60]">
              <span>{t.connection.autoSync}:</span>
              <select
                value={autoSyncMinutes}
                onChange={(e) => onChangeAutoSync(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg border border-[#D7B2B9] bg-white text-xs font-medium text-[#25252A] tabular-nums-western focus:outline-none focus:ring-2 focus:ring-[#7D1828]"
              >
                <option value={0}>{t.connection.autoSyncOff}</option>
                <option value={5}>
                  {t.connection.autoSyncEvery} 5 {t.connection.minutes}
                </option>
                <option value={15}>
                  {t.connection.autoSyncEvery} 15 {t.connection.minutes}
                </option>
                <option value={30}>
                  {t.connection.autoSyncEvery} 30 {t.connection.minutes}
                </option>
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={onRestoreDemo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D7B2B9] text-xs font-medium text-[#5D5A60] hover:bg-[#F3F4F6] hover:text-[#25252A] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.connection.loadDemo}</span>
          </button>
        </div>
      </div>

      {/* Loading progress */}
      {loading && (
        <div className="mt-3 p-3 rounded-xl bg-[#F3F4F6] border border-[#E5D8DC] space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#25252A] tabular-nums-western">
            <span>
              {progress?.stage === 'paginating'
                ? `${t.connection.statusPageProgress} ${formatWesternNumber(progress.page || 1)} (${formatWesternNumber(progress.rowsSoFar || 0)} ${t.connection.statusRowsLoaded})`
                : progress?.stage === 'parsing'
                  ? t.connection.statusParsing
                  : t.connection.statusConnecting}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#E5D8DC] overflow-hidden">
            <div className="h-full w-2/3 rounded-full bg-[#7D1828] animate-pulse" />
          </div>
        </div>
      )}

      {/* Status / Actionable error message */}
      {!loading && statusMessage && (
        <div
          role="status"
          className={`mt-3 flex items-start gap-2.5 p-3 rounded-xl text-xs leading-relaxed border ${
            statusMessage.type === 'error'
              ? 'bg-[#FB8281]/15 border-[#FB8281]/60 text-[#7D1828]'
              : statusMessage.type === 'success'
                ? 'bg-[#4AC5BB]/15 border-[#4AC5BB]/60 text-[#25252A]'
                : 'bg-[#3599B8]/12 border-[#3599B8]/40 text-[#25252A]'
          }`}
        >
          {statusMessage.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#7D1828] shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#3599B8] shrink-0 mt-0.5" />
          )}
          <span className="tabular-nums-western">{statusMessage.text}</span>
        </div>
      )}
    </section>
  );
};
