// Main exports
export { ThemeBuilder } from './builder';
export { ThemeLoader } from './loader';
export { ThemeValidator } from './validator';
export { CSSGenerator } from './generator';
export { ModernCSSIntegrator } from './modern-integration';
export { FeatureDetector } from './feature-detection';
export { PolyfillManager } from './polyfills';

// Type exports
export type {
  Theme,
  ResolvedTheme,
  ThemeMetadata,
  ThemeTokens,
  ColorTokens,
  ColorValue,
  TypographyTokens,
  SpacingTokens,
  BorderRadiusTokens,
  ShadowTokens,
  BreakpointTokens,
  AccessibilityConfig,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  BuildOptions,
  ModernBuildOptions,
  EnhancedTheme,
  EnhancedResolvedTheme,
  ModernCSSSupport,
  EnhancedModernCSSSupport,
  PolyfillConfig,
  EnhancedPolyfillConfig,
  CSSVariables,
  ContrastResult,
  ColorAnalysis,
  ThemeBuilder as IThemeBuilder
} from './types';

// Import classes and types for use in this file
import { ThemeBuilder } from './builder';
import type { AccessibilityConfig, BuildOptions } from './types';

// Utility functions
export const createThemeBuilder = () => new ThemeBuilder();

// Default accessibility configuration
export const defaultAccessibilityConfig: AccessibilityConfig = {
  wcagLevel: 'AA',
  contrastRatios: {
    normal: 4.5,
    large: 3.0,
    enhanced: 7.0
  },
  typography: {
    minimumFontSize: '16px',
    maximumLineLength: 65,
    minimumLineHeight: 1.5
  },
  focusIndicators: {
    required: true,
    minimumWidth: '2px',
    style: 'solid'
  },
  colorBlindness: {
    testTypes: ['protanopia', 'deuteranopia', 'tritanopia'],
    requireNonColorIdentification: true
  },
  motionSensitivity: {
    respectPrefersReducedMotion: true,
    maxAnimationDuration: '0.5s'
  },
  touchTargets: {
    minimumSize: '44px',
    minimumSpacing: '8px'
  },
  validation: {
    enforceContrast: true,
    enforceFontSize: true,
    enforceFocusIndicators: true,
    enforceColorBlindness: true,
    strictMode: false
  }
};

// Default build options
export const defaultBuildOptions: Partial<BuildOptions> = {
  format: 'css',
  minify: false,
  sourceMaps: false,
  prefix: '--'
};

// Runtime theme loader utility
export const loadTheme = async (tenantId: string, themePath?: string): Promise<void> => {
  const cssPath = themePath || `/themes/${tenantId}.css`;

  // Remove existing theme
  const existingLink = document.querySelector(`link[data-theme="${tenantId}"]`);
  if (existingLink) {
    existingLink.remove();
  }

  // Load new theme
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = cssPath;
  link.setAttribute('data-theme', tenantId);

  return new Promise((resolve, reject) => {
    link.onload = () => resolve();
    link.onerror = () => reject(new Error(`Failed to load theme: ${cssPath}`));
    document.head.appendChild(link);
  });
};

// Theme switching utility
export const switchTheme = async (fromTenant: string, toTenant: string): Promise<void> => {
  await loadTheme(toTenant);

  // Remove old theme after new one loads
  const oldLink = document.querySelector(`link[data-theme="${fromTenant}"]`);
  if (oldLink) {
    oldLink.remove();
  }
};

// Get current theme utility
export const getCurrentTheme = (): string | null => {
  const themeLink = document.querySelector('link[data-theme]');
  return themeLink ? themeLink.getAttribute('data-theme') : null;
};
