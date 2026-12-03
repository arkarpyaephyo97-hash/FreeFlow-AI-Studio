import { useEffect } from 'react';

export function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } })
      .userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    '';
  return /mac|iphone|ipad|ipod/i.test(platform);
}

export function getModKeyLabel(): string {
  return isMacPlatform() ? '⌘' : 'Ctrl';
}

export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  if (target.isContentEditable) return true;
  return Boolean(
    target.closest('[contenteditable="true"], [contenteditable=""]')
  );
}

interface UseKeyboardShortcutsOptions {
  hasOpenModal: boolean;
  isStreaming: boolean;
  onToggleCommandPalette: () => void;
  onNewChat: () => void;
  onToggleShortcutsHelp: () => void;
  onEscapeAction: () => void;
}

/**
 * Global keyboard shortcuts with strict input-focus safety:
 * - Ctrl/Cmd+K always toggles the Command Palette (even inside inputs/textareas).
 * - Escape always closes the topmost open modal/palette, or stops streaming when no modal is open.
 * - Ctrl/Cmd+Shift+N and Ctrl/Cmd+/ are ignored while focus is inside input/textarea/contenteditable.
 * - Never intercepts Enter or Shift+Enter so composer send/newline behavior stays untouched.
 */
export function useKeyboardShortcuts({
  hasOpenModal,
  isStreaming,
  onToggleCommandPalette,
  onNewChat,
  onToggleShortcutsHelp,
  onEscapeAction,
}: UseKeyboardShortcutsOptions): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const keyLower = e.key.toLowerCase();

      // 1. Ctrl/Cmd + K — Toggle Command Palette (allowed anywhere)
      if (mod && !e.altKey && !e.shiftKey && keyLower === 'k') {
        e.preventDefault();
        onToggleCommandPalette();
        return;
      }

      // 2. Escape — Close topmost modal/palette, or stop active streaming if no modal is open
      if (e.key === 'Escape') {
        if (hasOpenModal || isStreaming) {
          e.preventDefault();
          onEscapeAction();
        }
        return;
      }

      // Guard remaining global shortcuts when user is typing in editable fields
      if (isEditableElement(e.target)) {
        return;
      }

      // 3. Ctrl/Cmd + Shift + N — Start New Chat
      if (mod && e.shiftKey && !e.altKey && keyLower === 'n') {
        e.preventDefault();
        onNewChat();
        return;
      }

      // 4. Ctrl/Cmd + / — Toggle Shortcuts Cheatsheet
      if (mod && !e.altKey && (e.key === '/' || e.code === 'Slash')) {
        e.preventDefault();
        onToggleShortcutsHelp();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    hasOpenModal,
    isStreaming,
    onEscapeAction,
    onNewChat,
    onToggleCommandPalette,
    onToggleShortcutsHelp,
  ]);
}
