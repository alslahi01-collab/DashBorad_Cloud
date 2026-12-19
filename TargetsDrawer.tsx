import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, Save, X } from 'lucide-react';
import { DEFAULT_TARGETS, SERVICE_DEFINITIONS } from '../data/dataDictionary';
import { formatWesternNumber, TRANSLATIONS } from '../i18n/translations';
import type { Language, ServiceIndicatorId, TargetsConfig } from '../types/dashboard';
import { IconAsset } from './IconAsset';

interface TargetsDrawerProps {
  open: boolean;
  lang: Language;
  targets: TargetsConfig;
  onSave: (next: TargetsConfig) => void;
  onClose: () => void;
}

export const TargetsDrawer: React.FC<TargetsDrawerProps> = ({ open, lang, targets, onSave, onClose }) => {
  const [draft, setDraft] = useState<TargetsConfig>(targets);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(targets);
      setSavedFlash(false);
    }
  }, [open, targets]);

  if (!open) return null;
  const t = TRANSLATIONS[lang];

  const handleSave = () => {
    onSave(draft);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 2000);
  };

  const handleInputChange = (id: ServiceIndicatorId, rawVal: string) => {
    const cleaned = rawVal.replace(/[^\d]/g, '');
    const parsed = cleaned === '' ? 0 : Math.max(0, Math.floor(Number(cleaned)));
    setDraft((prev) => ({ ...prev, [id]: parsed }));
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="w-full max-w-md bg-white h-full shadow-2xl p-5 sm:p-6 flex flex-col justify-between overflow-y-auto animate-panel-enter"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t.targets.editTitle}
      >
        <div>
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E5D8DC]">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#E5D8DC]/70 flex items-center justify-center">
                <IconAsset name="progress-targets.svg" alt={t.targets.editTitle} className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#25252A]">{t.targets.editTitle}</h2>
                <p className="text-xs text-[#5D5A60] mt-0.5">{t.targets.editSubtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#5D5A60] hover:bg-[#F3F4F6] hover:text-[#25252A] transition-colors"
              aria-label={t.targets.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-5 space-y-3.5">
            {SERVICE_DEFINITIONS.map((def) => (
              <div key={def.id} className="flex flex-col gap-1">
                <label
                  htmlFor={`target-input-${def.id}`}
                  className="text-xs font-semibold text-[#25252A] flex items-center justify-between"
                >
                  <span>{def[lang]}</span>
                  <span className="font-mono tabular-nums-western text-[#7D1828]">
                    {formatWesternNumber(draft[def.id] ?? 0)}
                  </span>
                </label>
                <input
                  id={`target-input-${def.id}`}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  dir="ltr"
                  value={draft[def.id] ?? 0}
                  onChange={(e) => handleInputChange(def.id, e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D7B2B9] bg-[#F3F4F6]/40 text-sm font-mono tabular-nums-western text-[#25252A] focus:outline-none focus:ring-2 focus:ring-[#7D1828] focus:bg-white"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 mt-6 border-t border-[#E5D8DC] space-y-3">
          {savedFlash && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3599B8]">
              <Check className="w-4 h-4" />
              <span>{t.targets.savedNotice}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setDraft(DEFAULT_TARGETS)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D7B2B9] text-xs font-semibold text-[#5D5A60] hover:bg-[#F3F4F6] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.targets.resetDefaults}</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#D7B2B9] text-xs font-semibold text-[#5D5A60] hover:bg-[#F3F4F6] transition-colors whitespace-nowrap"
              >
                {t.targets.close}
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#7D1828] text-white text-xs font-semibold hover:bg-[#9C3346] transition-colors whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{t.targets.saveTargets}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
