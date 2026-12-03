import React, { useMemo } from 'react';
import { Info, Keyboard, X } from 'lucide-react';
import { getModKeyLabel } from '../hooks/useKeyboardShortcuts';
import { useI18n } from '../i18n/I18nContext';

interface ShortcutsHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutRow {
  label: string;
  keys: string[];
}

export const ShortcutsHelpModal: React.FC<ShortcutsHelpModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useI18n();
  const modKey = useMemo(() => getModKeyLabel(), []);

  if (!isOpen) return null;

  const globalShortcuts: ShortcutRow[] = [
    { label: t.shortcuts.openPalette, keys: [modKey, 'K'] },
    { label: t.shortcuts.newChat, keys: [modKey, 'Shift', 'N'] },
    { label: t.shortcuts.toggleHelp, keys: [modKey, '/'] },
    { label: t.shortcuts.escapeAction, keys: ['Esc'] },
  ];

  const composerShortcuts: ShortcutRow[] = [
    { label: t.shortcuts.sendMessage, keys: ['Enter'] },
    { label: t.shortcuts.insertNewline, keys: ['Shift', 'Enter'] },
    { label: t.shortcuts.pasteImage, keys: [modKey, 'V'] },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-[#0F1623] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Keyboard className="h-5 w-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2
                id="shortcuts-modal-title"
                className="text-base leading-relaxed font-semibold text-white truncate"
              >
                {t.shortcuts.modalTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            aria-label={t.shortcuts.closeLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 px-6 py-5">
          <p className="text-xs leading-relaxed text-slate-400">
            {t.shortcuts.subtitle}
          </p>

          {/* Global Shortcuts */}
          <div className="space-y-2">
            <div className="text-xs leading-relaxed font-medium text-slate-400">
              {t.shortcuts.sectionGlobal}
            </div>
            <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#090D16]">
              {globalShortcuts.map((row) => (
                <div
                  key={row.keys.join('+')}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <span className="text-xs leading-relaxed text-slate-200">
                    {row.label}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {row.keys.map((key) => (
                      <kbd
                        key={key}
                        className="rounded border border-slate-700 bg-[#0F1623] px-2 py-0.5 font-mono text-[11px] font-medium text-slate-200"
                      >
                        {key}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Composer Shortcuts */}
          <div className="space-y-2">
            <div className="text-xs leading-relaxed font-medium text-slate-400">
              {t.shortcuts.sectionComposer}
            </div>
            <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#090D16]">
              {composerShortcuts.map((row) => (
                <div
                  key={row.keys.join('+')}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <span className="text-xs leading-relaxed text-slate-200">
                    {row.label}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {row.keys.map((key) => (
                      <kbd
                        key={key}
                        className="rounded border border-slate-700 bg-[#0F1623] px-2 py-0.5 font-mono text-[11px] font-medium text-slate-200"
                      >
                        {key}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Input Safety Note */}
          <div className="flex items-start gap-2 rounded-lg border border-slate-800 bg-[#090D16] px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span>{t.shortcuts.inputSafetyNote}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-800 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-4 py-1.5 text-xs leading-relaxed font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
          >
            {t.shortcuts.close}
          </button>
        </div>
      </div>
    </div>
  );
};
