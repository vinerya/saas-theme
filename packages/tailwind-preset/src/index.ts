import { ThemeBuilder } from '@saas-theme/core';
import type { Theme, ResolvedTheme } from '@saas-theme/core';
import type { Config } from 'tailwindcss';

interface TailwindPresetOptions {
  themePath?: string;
  theme?: Theme | ResolvedTheme;
  prefix?: string;
}

export function createTailwindPreset(options: string | TailwindPresetOptions = {}): Partial<Config> {
  const opts = typeof options === 'string' ? { themePath: options } : options;

  return {
    theme: {
      extend: generateTailwindTheme(opts)
    }
  };
}

function generateTailwindTheme(options: TailwindPresetOptions): any {
  let theme: Theme | ResolvedTheme;

  if (options.theme) {
    theme = options.theme;
  } else if (options.themePath) {
    // In a real implementation, we'd load the theme synchronously or use a build-time approach
    // For now, we'll provide a placeholder that shows the structure
    console.warn('Dynamic theme loading in Tailwind preset requires build-time processing');
    return generatePlaceholderTheme();
  } else {
    throw new Error('Either theme or themePath must be provided');
  }

  const tailwindTheme: any = {};

  // Convert colors
  if (theme.tokens.colors) {
    tailwindTheme.colors = {};
    for (const [key, value] of Object.entries(theme.tokens.colors)) {
      tailwindTheme.colors[key] = value;
    }
  }

  // Convert typography
  if (theme.tokens.typography) {
    const { fontFamily, fontSize, fontWeight, lineHeight } = theme.tokens.typography;

    if (fontFamily) {
      tailwindTheme.fontFamily = {};
      for (const [key, value] of Object.entries(fontFamily)) {
        tailwindTheme.fontFamily[key] = value;
      }
    }

    if (fontSize) {
      tailwindTheme.fontSize = {};
      for (const [key, value] of Object.entries(fontSize)) {
        tailwindTheme.fontSize[key] = value;
      }
    }

    if (fontWeight) {
      tailwindTheme.fontWeight = {};
      for (const [key, value] of Object.entries(fontWeight)) {
        tailwindTheme.fontWeight[key] = value;
      }
    }

    if (lineHeight) {
      tailwindTheme.lineHeight = {};
      for (const [key, value] of Object.entries(lineHeight)) {
        tailwindTheme.lineHeight[key] = value;
      }
    }
  }

  // Convert spacing
  if (theme.tokens.spacing) {
    tailwindTheme.spacing = {};
    for (const [key, value] of Object.entries(theme.tokens.spacing)) {
      tailwindTheme.spacing[key] = value;
    }
  }

  // Convert border radius
  if (theme.tokens.borderRadius) {
    tailwindTheme.borderRadius = {};
    for (const [key, value] of Object.entries(theme.tokens.borderRadius)) {
      tailwindTheme.borderRadius[key] = value;
    }
  }

  // Convert shadows
  if (theme.tokens.shadows) {
    tailwindTheme.boxShadow = {};
    for (const [key, value] of Object.entries(theme.tokens.shadows)) {
      tailwindTheme.boxShadow[key] = value;
    }
  }

  // Convert breakpoints to screens
  if (theme.tokens.breakpoints) {
    tailwindTheme.screens = {};
    for (const [key, value] of Object.entries(theme.tokens.breakpoints)) {
      tailwindTheme.screens[key] = value;
    }
  }

  return tailwindTheme;
}

function generatePlaceholderTheme(): any {
  return {
    colors: {
      primary: 'var(--color-primary)',
      secondary: 'var(--color-secondary)',
      success: 'var(--color-success)',
      danger: 'var(--color-danger)',
      warning: 'var(--color-warning)',
      info: 'var(--color-info)',
      background: 'var(--color-background)',
      surface: 'var(--color-surface)',
      text: 'var(--color-text)',
      'text-muted': 'var(--color-text-muted)'
    },
    fontFamily: {
      sans: 'var(--font-family-sans)',
      serif: 'var(--font-family-serif)',
      mono: 'var(--font-family-mono)'
    },
    fontSize: {
      xs: 'var(--font-size-xs)',
      sm: 'var(--font-size-sm)',
      base: 'var(--font-size-base)',
      lg: 'var(--font-size-lg)',
      xl: 'var(--font-size-xl)',
      '2xl': 'var(--font-size-2xl)',
      '3xl': 'var(--font-size-3xl)',
      '4xl': 'var(--font-size-4xl)'
    },
    fontWeight: {
      light: 'var(--font-weight-light)',
      normal: 'var(--font-weight-normal)',
      medium: 'var(--font-weight-medium)',
      semibold: 'var(--font-weight-semibold)',
      bold: 'var(--font-weight-bold)'
    },
    lineHeight: {
      tight: 'var(--line-height-tight)',
      normal: 'var(--line-height-normal)',
      relaxed: 'var(--line-height-relaxed)'
    },
    spacing: {
      xs: 'var(--spacing-xs)',
      sm: 'var(--spacing-sm)',
      md: 'var(--spacing-md)',
      lg: 'var(--spacing-lg)',
      xl: 'var(--spacing-xl)',
      '2xl': 'var(--spacing-2xl)',
      '3xl': 'var(--spacing-3xl)'
    },
    borderRadius: {
      none: 'var(--border-radius-none)',
      sm: 'var(--border-radius-sm)',
      md: 'var(--border-radius-md)',
      lg: 'var(--border-radius-lg)',
      xl: 'var(--border-radius-xl)',
      full: 'var(--border-radius-full)'
    },
    boxShadow: {
      sm: 'var(--shadow-sm)',
      md: 'var(--shadow-md)',
      lg: 'var(--shadow-lg)',
      xl: 'var(--shadow-xl)'
    },
    screens: {
      sm: 'var(--breakpoint-sm)',
      md: 'var(--breakpoint-md)',
      lg: 'var(--breakpoint-lg)',
      xl: 'var(--breakpoint-xl)'
    }
  };
}

// Build-time theme processor for static analysis
export async function buildTailwindPreset(themePath: string): Promise<Partial<Config>> {
  const builder = new ThemeBuilder();
  const theme = await builder.loadTheme(themePath);
  const resolvedTheme = await builder.resolveTheme(theme, themePath);

  return createTailwindPreset({ theme: resolvedTheme });
}

// Utility for generating Tailwind config from multiple themes
export async function createMultiTenantTailwindConfig(
  themePaths: string[],
  options: { outputPath?: string; baseConfig?: Partial<Config> } = {}
): Promise<Partial<Config>> {
  const builder = new ThemeBuilder();
  const themes: ResolvedTheme[] = [];

  for (const themePath of themePaths) {
    const theme = await builder.loadTheme(themePath);
    const resolvedTheme = await builder.resolveTheme(theme, themePath);
    themes.push(resolvedTheme);
  }

  // Merge all themes into a comprehensive Tailwind config
  const mergedTheme = mergeThemesForTailwind(themes);

  return {
    ...options.baseConfig,
    theme: {
      ...options.baseConfig?.theme,
      extend: {
        ...options.baseConfig?.theme?.extend,
        ...mergedTheme
      }
    }
  };
}

function mergeThemesForTailwind(themes: ResolvedTheme[]): any {
  const merged: any = {
    colors: {},
    fontFamily: {},
    fontSize: {},
    fontWeight: {},
    lineHeight: {},
    spacing: {},
    borderRadius: {},
    boxShadow: {},
    screens: {}
  };

  for (const theme of themes) {
    const tailwindTheme = generateTailwindTheme({ theme });

    // Merge each category
    Object.keys(merged).forEach(key => {
      if (tailwindTheme[key]) {
        merged[key] = { ...merged[key], ...tailwindTheme[key] };
      }
    });
  }

  return merged;
}

// Export default preset with CSS variables
export default createTailwindPreset();
