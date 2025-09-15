import type { ModernCSSSupport, AdvancedCSSSupport } from './types';

/**
 * Runtime feature detection for modern CSS capabilities
 */
export class FeatureDetector {
  private supportCache: ModernCSSSupport | null = null;
  private advancedSupportCache: AdvancedCSSSupport | null = null;

  /**
   * Detect support for modern CSS features
   */
  async detectSupport(): Promise<ModernCSSSupport> {
    if (this.supportCache) {
      return this.supportCache;
    }

    const support: ModernCSSSupport = {
      containerQueries: this.supportsContainerQueries(),
      cssLayers: this.supportsCSSLayers(),
      logicalProperties: this.supportsLogicalProperties(),
      colorFunctions: this.supportsColorFunctions(),
      customProperties: this.supportsCustomProperties()
    };

    this.supportCache = support;
    return support;
  }

  /**
   * Detect support for advanced CSS features
   */
  async detectAdvancedSupport(): Promise<AdvancedCSSSupport> {
    if (this.advancedSupportCache) {
      return this.advancedSupportCache;
    }

    // First get basic modern CSS support
    const modernSupport = await this.detectSupport();

    const advancedSupport: AdvancedCSSSupport = {
      ...modernSupport,
      anchorPositioning: this.supportsAnchorPositioning(),
      viewTransitions: this.supportsViewTransitions(),
      cssNesting: this.supportsCSSNesting(),
      houdiniPaint: this.supportsHoudiniPaint(),
      houdiniAnimation: this.supportsHoudiniAnimation(),
      houdiniLayout: this.supportsHoudiniLayout()
    };

    this.advancedSupportCache = advancedSupport;
    return advancedSupport;
  }

  /**
   * Generate CSS for feature detection
   */
  generateDetectionCSS(): string {
    return `
/* Modern CSS Feature Detection */
@supports (container-type: inline-size) {
  .supports-container-queries { display: block; }
}

@supports (color: oklch(0.7 0.15 200)) {
  .supports-color-functions { display: block; }
}

@supports (margin-inline-start: 1rem) {
  .supports-logical-properties { display: block; }
}

@supports (--custom: value) {
  .supports-custom-properties { display: block; }
}

/* CSS Layers detection is more complex and handled separately */
`;
  }

  /**
   * Create feature query wrappers for CSS
   */
  createFeatureQueries(css: string, features: Partial<ModernCSSSupport>): string {
    let wrappedCSS = css;

    if (features.containerQueries) {
      wrappedCSS = `@supports (container-type: inline-size) {\n${wrappedCSS}\n}`;
    }

    if (features.colorFunctions) {
      wrappedCSS = `@supports (color: oklch(0.7 0.15 200)) {\n${wrappedCSS}\n}`;
    }

    if (features.logicalProperties) {
      wrappedCSS = `@supports (margin-inline-start: 1rem) {\n${wrappedCSS}\n}`;
    }

    return wrappedCSS;
  }

  /**
   * Check if container queries are supported
   */
  private supportsContainerQueries(): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return CSS.supports('container-type', 'inline-size');
    } catch {
      return false;
    }
  }

  /**
   * Check if CSS layers are supported
   */
  supportsCSSLayers(): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      // CSS.supports doesn't work well with @layer, so we use a different approach
      return 'CSSLayerBlockRule' in window || CSS.supports('@supports', '@layer');
    } catch {
      return false;
    }
  }

  /**
   * Check if logical properties are supported
   */
  private supportsLogicalProperties(): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return CSS.supports('margin-inline-start', '1rem');
    } catch {
      return false;
    }
  }

  /**
   * Check if modern color functions are supported
   */
  private supportsColorFunctions(): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return CSS.supports('color', 'oklch(0.7 0.15 200)') ||
             CSS.supports('color', 'color-mix(in oklch, red 50%, blue)');
    } catch {
      return false;
    }
  }

  /**
   * Check if CSS custom properties are supported
   */
  private supportsCustomProperties(): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return CSS.supports('--custom', 'value') || CSS.supports('color', 'var(--test)');
    } catch {
      return false;
    }
  }

  /**
   * Check if CSS Anchor Positioning is supported
   */
  private supportsAnchorPositioning(): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return CSS.supports('anchor-name', '--test') || CSS.supports('position-anchor', '--test');
    } catch {
      return false;
    }
  }

  /**
   * Check if View Transitions API is supported
   */
  private supportsViewTransitions(): boolean {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }

    try {
      return 'startViewTransition' in document;
    } catch {
      return false;
    }
  }

  /**
   * Check if CSS Nesting is supported
   */
  private supportsCSSNesting(): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return CSS.supports('selector(&)', '&:hover') || CSS.supports('selector(:is(div &))', ':is(div &)');
    } catch {
      return false;
    }
  }

  /**
   * Check if Houdini Paint Worklets are supported
   */
  private supportsHoudiniPaint(): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return 'paintWorklet' in CSS;
    } catch {
      return false;
    }
  }

  /**
   * Check if Houdini Animation Worklets are supported
   */
  private supportsHoudiniAnimation(): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return 'animationWorklet' in CSS;
    } catch {
      return false;
    }
  }

  /**
   * Check if Houdini Layout Worklets are supported
   */
  private supportsHoudiniLayout(): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return 'layoutWorklet' in CSS;
    } catch {
      return false;
    }
  }

  /**
   * Get detailed browser support information
   */
  getBrowserSupportInfo(): {
    userAgent: string;
    features: ModernCSSSupport;
    recommendations: string[];
  } {
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';
    const features = this.supportCache || {
      containerQueries: false,
      cssLayers: false,
      logicalProperties: false,
      colorFunctions: false,
      customProperties: false
    };

    const recommendations: string[] = [];

    if (!features.containerQueries) {
      recommendations.push('Consider using a container queries polyfill for better responsive design');
    }

    if (!features.cssLayers) {
      recommendations.push('CSS Layers not supported - styles will use cascade order instead');
    }

    if (!features.logicalProperties) {
      recommendations.push('Logical properties not supported - physical properties will be used as fallbacks');
    }

    if (!features.colorFunctions) {
      recommendations.push('Modern color functions not supported - fallback to hex/rgb colors');
    }

    if (!features.customProperties) {
      recommendations.push('CSS custom properties not supported - consider using a preprocessor');
    }

    return {
      userAgent,
      features,
      recommendations
    };
  }

  /**
   * Generate a feature support report
   */
  generateSupportReport(): string {
    const info = this.getBrowserSupportInfo();
    const supportedFeatures = Object.entries(info.features)
      .filter(([, supported]) => supported)
      .map(([feature]) => feature);

    const unsupportedFeatures = Object.entries(info.features)
      .filter(([, supported]) => !supported)
      .map(([feature]) => feature);

    return `
Modern CSS Feature Support Report
=================================

User Agent: ${info.userAgent}

Supported Features (${supportedFeatures.length}/5):
${supportedFeatures.map(feature => `✓ ${feature}`).join('\n')}

Unsupported Features (${unsupportedFeatures.length}/5):
${unsupportedFeatures.map(feature => `✗ ${feature}`).join('\n')}

Recommendations:
${info.recommendations.map(rec => `• ${rec}`).join('\n')}
`;
  }

  /**
   * Clear the support cache (useful for testing)
   */
  clearCache(): void {
    this.supportCache = null;
  }

  /**
   * Check if a specific CSS property/value combination is supported
   */
  supportsCSS(property: string, value: string): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return CSS.supports(property, value);
    } catch {
      return false;
    }
  }

  /**
   * Check if a CSS selector is supported
   */
  supportsSelector(selector: string): boolean {
    if (typeof window === 'undefined' || !window.CSS) {
      return false;
    }

    try {
      return CSS.supports('selector', selector);
    } catch {
      return false;
    }
  }

  /**
   * Get progressive enhancement recommendations
   */
  getProgressiveEnhancementStrategy(features: ModernCSSSupport): {
    baseline: string[];
    enhanced: string[];
    cutting_edge: string[];
  } {
    const strategy = {
      baseline: [
        'Use CSS custom properties for theming',
        'Implement responsive design with media queries',
        'Use flexbox for layout'
      ],
      enhanced: [] as string[],
      cutting_edge: [] as string[]
    };

    if (features.logicalProperties) {
      strategy.enhanced.push('Use logical properties for internationalization');
    }

    if (features.containerQueries) {
      strategy.enhanced.push('Implement container queries for component-based responsive design');
    }

    if (features.cssLayers) {
      strategy.cutting_edge.push('Use CSS layers for better cascade management');
    }

    if (features.colorFunctions) {
      strategy.cutting_edge.push('Use modern color functions (OKLCH, color-mix) for better color management');
    }

    return strategy;
  }
}

// Singleton instance for global use
export const featureDetector = new FeatureDetector();

// Utility functions for common feature checks
export const supportsContainerQueries = () => featureDetector.supportsCSS('container-type', 'inline-size');
export const supportsColorFunctions = () => featureDetector.supportsCSS('color', 'oklch(0.7 0.15 200)');
export const supportsCSSLayers = () => featureDetector.supportsCSSLayers();
export const supportsLogicalProperties = () => featureDetector.supportsCSS('margin-inline-start', '1rem');
