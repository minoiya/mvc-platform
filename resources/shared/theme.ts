const STORAGE_KEY = 'minoiya-theme';
const THEME_ORDER: ThemeMode[] = ['light', 'dark', 'auto'];

export type ThemeMode = 'light' | 'dark' | 'auto';

const THEME_LABELS: Record<ThemeMode, string> = {
  light: 'Light',
  dark: 'Dark',
  auto: 'System',
};

function getStoredTheme(): ThemeMode | null {
  const value = localStorage.getItem(STORAGE_KEY);
  return value === 'light' || value === 'dark' || value === 'auto' ? value : null;
}

function getPreferredTheme(): ThemeMode {
  return getStoredTheme() ?? 'auto';
}

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'auto') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return mode;
}

function getNextTheme(current: ThemeMode): ThemeMode {
  const currentIndex = THEME_ORDER.indexOf(current);
  return THEME_ORDER[(currentIndex + 1) % THEME_ORDER.length];
}

function applyTheme(mode: ThemeMode): void {
  document.documentElement.setAttribute('data-bs-theme', resolveTheme(mode));
}

function updateUI(mode: ThemeMode): void {
  const icons = document.querySelectorAll<HTMLElement>('[data-lte-theme-icon]');
  for (const icon of icons) {
    const iconMode = icon.getAttribute('data-lte-theme-icon');
    icon.classList.toggle('d-none', iconMode !== mode);
  }

  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-lte-theme-toggle]');
  for (const button of buttons) {
    const label = `Theme: ${THEME_LABELS[mode]} (click to switch)`;
    button.setAttribute('title', label);
    button.setAttribute('aria-label', label);
  }
}

export function initThemeToggle(): void {
  let currentMode = getPreferredTheme();
  applyTheme(currentMode);
  updateUI(currentMode);

  // Listen for OS color scheme changes while in auto/system mode
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const stored = getStoredTheme();
    if (!stored || stored === 'auto') {
      applyTheme('auto');
      updateUI('auto');
    }
  });

  // Cycle through light -> dark -> auto on button click
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-lte-theme-toggle]');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      currentMode = getNextTheme(currentMode);
      localStorage.setItem(STORAGE_KEY, currentMode);
      applyTheme(currentMode);
      updateUI(currentMode);
    });
  }
}
