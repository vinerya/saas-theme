import type {
  EnhancedModernCSSSupport,
  EnhancedPolyfillConfig,
  ModernCSSSupport
} from './types';

/**
 * Enhanced Feature Detection
 * Provides comprehensive detection of modern and enhanced CSS features
 * with fallback strategies and polyfill recommendations.
 */
export class EnhancedFeatureDetector {
  private supportCache: Map<string, boolean> = new Map();
  private detectionResults: EnhancedModernCSSSupport | null = null;

  /**
   * Detect all enhanced modern CSS features
   */
  async detectEnhancedFeatures(): Promise<EnhancedModernCSSSupport> {
    if (this.detectionResults) {
      return this.detectionResults;
    }

    const support: EnhancedModernCSSSupport = {
      // Basic modern CSS features
      containerQueries: await this.detectContainerQueries(),
      cssLayers: await this.detectCSSLayers(),
      logicalProperties: await this.detectLogicalProperties(),
      colorFunctions: await this.detectColorFunctions(),
      customProperties: await this.detectCustomProperties(),

      // Enhanced features
      styleContainerQueries: await this.detectStyleContainerQueries(),
      namedContainers: await this.detectNamedContainers(),
      cssLayerInheritance: await this.detectCSSLayerInheritance(),
      logicalPropertiesComplete: await this.detectLogicalPropertiesComplete(),
      colorFunctionsAdvanced: await this.detectColorFunctionsAdvanced(),
      subgrid: await this.detectSubgrid(),
      containerAwareGrids: await this.detectContainerAwareGrids()
    };

    this.detectionResults = support;
    return support;
  }

  /**
   * Generate polyfill configuration based on detected features
   */
  generatePolyfillConfig(support: EnhancedModernCSSSupport): EnhancedPolyfillConfig {
    const config: EnhancedPolyfillConfig = {
      // Basic polyfills
      containerQueries: {
        enabled: !support.containerQueries,
        polyfillUrl: !support.containerQueries ?
          'https://cdn.jsdelivr.net/npm/container-query-polyfill@1.0.0/dist/container-query-polyfill.modern.js' :
          undefined
      },
      cssLayers: {
        enabled: !support.cssLayers,
        fallbackStrategy: 'cascade'
      },
      logicalProperties: {
        enabled: !support.logicalProperties,
        generateFallbacks: true
      },

      // Enhanced polyfills
      enhanced: {
        styleContainerQueries: {
          enabled: !support.styleContainerQueries,
          polyfillUrl: !support.styleContainerQueries ?
            'https://cdn.jsdelivr.net/npm/@container-query-polyfill/style@1.0.0/dist/style-container-query-polyfill.js' :
            undefined
        },
        cssLayerInheritance: {
          enabled: !support.cssLayerInheritance,
          fallbackStrategy: 'cascade'
        },
        logicalPropertiesComplete: {
          enabled: !support.logicalPropertiesComplete,
          generateFallbacks: true,
          rtlSupport: true
        },
        colorFunctionsAdvanced: {
          enabled: !support.colorFunctionsAdvanced,
          colorSpaceFallbacks: true
        },
        subgrid: {
          enabled: !support.subgrid,
          fallbackStrategy: 'grid'
        }
      }
    };

    return config;
  }

  /**
   * Get feature support recommendations
   */
  getRecommendations(support: EnhancedModernCSSSupport): FeatureRecommendation[] {
    const recommendations: FeatureRecommendation[] = [];

    // Container Queries recommendations
    if (!support.containerQueries) {
      recommendations.push({
        feature: 'containerQueries',
        level: 'critical',
        message: 'Container Queries are not supported. Consider using a polyfill for responsive component design.',
        polyfill: 'https://cdn.jsdelivr.net/npm/container-query-polyfill@1.0.0/dist/container-query-polyfill.modern.js',
        fallback: 'Use media queries with breakpoint-based responsive design'
      });
    } else if (!support.styleContainerQueries) {
      recommendations.push({
        feature: 'styleContainerQueries',
        level: 'moderate',
        message: 'Style-based container queries are not supported. Fallback to size-based queries.',
        fallback: 'Use size-based container queries with ResizeObserver for style changes'
      });
    }

    // CSS Layers recommendations
    if (!support.cssLayers) {
      recommendations.push({
        feature: 'cssLayers',
        level: 'moderate',
        message: 'CSS Layers are not supported. Use specificity-based cascade management.',
        fallback: 'Organize CSS with BEM methodology and specificity hierarchy'
      });
    }

    // Logical Properties recommendations
    if (!support.logicalProperties) {
      recommendations.push({
        feature: 'logicalProperties',
        level: 'high',
        message: 'Logical Properties are not supported. Generate physical property fallbacks.',
        fallback: 'Use physical properties with directional classes for RTL support'
      });
    }

    // Color Functions recommendations
    if (!support.colorFunctions) {
      recommendations.push({
        feature: 'colorFunctions',
        level: 'moderate',
        message: 'Modern color functions are not supported. Use RGB/HSL fallbacks.',
        fallback: 'Convert modern color functions to RGB/HSL equivalents'
      });
    }

    // Subgrid recommendations
    if (!support.subgrid) {
      recommendations.push({
        feature: 'subgrid',
        level: 'low',
        message: 'CSS Subgrid is not supported. Use nested grid containers.',
        fallback: 'Create nested grid containers with explicit grid definitions'
      });
    }

    return recommendations;
  }

  /**
   * Generate feature detection CSS
   */
  generateFeatureDetectionCSS(support: EnhancedModernCSSSupport): string {
    let css = '/* Feature Detection Classes */\n';

    // Add feature support classes to html element
    css += 'html {\n';

    Object.entries(support).forEach(([feature, supported]) => {
      const className = this.featureToClassName(feature);
      css += `  /* ${feature}: ${supported ? 'supported' : 'not supported'} */\n`;
    });

    css += '}\n\n';

    // Generate conditional CSS
    Object.entries(support).forEach(([feature, supported]) => {
      const className = this.featureToClassName(feature);

      if (!supported) {
        css += `/* Fallback styles for ${feature} */\n`;
        css += `.no-${className} {\n`;
        css += `  /* Add fallback styles here */\n`;
        css += '}\n\n';
      }
    });

    return css;
  }

  /**
   * Inject feature detection classes into document
   */
  injectFeatureClasses(support: EnhancedModernCSSSupport): void {
    if (typeof document === 'undefined') return;

    const html = document.documentElement;
    const classes: string[] = [];

    Object.entries(support).forEach(([feature, supported]) => {
      const className = this.featureToClassName(feature);
      classes.push(supported ? className : `no-${className}`);
    });

    html.classList.add(...classes);
  }

  // Private detection methods

  private async detectContainerQueries(): Promise<boolean> {
    return this.testCSSSupport('container-type', 'inline-size');
  }

  private async detectStyleContainerQueries(): Promise<boolean> {
    // Style container queries are a newer feature
    return this.testCSSSupport('container', 'style(color: red)');
  }

  private async detectNamedContainers(): Promise<boolean> {
    return this.testCSSSupport('container-name', 'my-container');
  }

  private async detectCSSLayers(): Promise<boolean> {
    return this.testCSSSupport('@layer', 'base');
  }

  private async detectCSSLayerInheritance(): Promise<boolean> {
    // Test for advanced layer features
    return this.testCSSSupport('@layer', 'base.components');
  }

  private async detectLogicalProperties(): Promise<boolean> {
    return this.testCSSSupport('margin-inline-start', '10px');
  }

  private async detectLogicalPropertiesComplete(): Promise<boolean> {
    // Test for complete logical properties support including writing-mode
    const basicSupport = await this.detectLogicalProperties();
    const writingModeSupport = this.testCSSSupport('writing-mode', 'vertical-rl');
    return basicSupport && writingModeSupport;
  }

  private async detectColorFunctions(): Promise<boolean> {
    return this.testCSSSupport('color', 'oklch(0.7 0.15 180)');
  }

  private async detectColorFunctionsAdvanced(): Promise<boolean> {
    // Test for advanced color functions like color-mix
    return this.testCSSSupport('color', 'color-mix(in srgb, red 50%, blue)');
  }

  private async detectCustomProperties(): Promise<boolean> {
    return this.testCSSSupport('--custom-property', 'value');
  }

  private async detectSubgrid(): Promise<boolean> {
    return this.testCSSSupport('grid-template-columns', 'subgrid');
  }

  private async detectContainerAwareGrids(): Promise<boolean> {
    // Test if container queries work with grid
    const containerSupport = await this.detectContainerQueries();
    const gridSupport = this.testCSSSupport('display', 'grid');
    return containerSupport && gridSupport;
  }

  private testCSSSupport(property: string, value: string): boolean {
    const cacheKey = `${property}:${value}`;

    if (this.supportCache.has(cacheKey)) {
      return this.supportCache.get(cacheKey)!;
    }

    let supported = false;

    if (typeof CSS !== 'undefined' && CSS.supports) {
      try {
        supported = CSS.supports(property, value);
      } catch (e) {
        supported = false;
      }
    } else if (typeof document !== 'undefined') {
      // Fallback method using createElement
      try {
        const element = document.createElement('div');
        element.style.setProperty(property, value);
        supported = element.style.getPropertyValue(property) === value;
      } catch (e) {
        supported = false;
      }
    }

    this.supportCache.set(cacheKey, supported);
    return supported;
  }

  private featureToClassName(feature: string): string {
    return feature
      .replace(/([A-Z])/g, '-$1')
      .toLowerCase()
      .replace(/^-/, '');
  }

  /**
   * Clear detection cache (useful for testing)
   */
  clearCache(): void {
    this.supportCache.clear();
    this.detectionResults = null;
  }

  /**
   * Get detailed browser information
   */
  getBrowserInfo(): BrowserInfo {
    if (typeof navigator === 'undefined') {
      return {
        name: 'unknown',
        version: 'unknown',
        engine: 'unknown',
        platform: 'unknown'
      };
    }

    const userAgent = navigator.userAgent;

    // Simplified browser detection
    let name = 'unknown';
    let version = 'unknown';
    let engine = 'unknown';

    if (userAgent.includes('Chrome')) {
      name = 'chrome';
      const match = userAgent.match(/Chrome\/(\d+)/);
      version = match ? match[1] : 'unknown';
      engine = 'blink';
    } else if (userAgent.includes('Firefox')) {
      name = 'firefox';
      const match = userAgent.match(/Firefox\/(\d+)/);
      version = match ? match[1] : 'unknown';
      engine = 'gecko';
    } else if (userAgent.includes('Safari')) {
      name = 'safari';
      const match = userAgent.match(/Version\/(\d+)/);
      version = match ? match[1] : 'unknown';
      engine = 'webkit';
    } else if (userAgent.includes('Edge')) {
      name = 'edge';
      const match = userAgent.match(/Edge\/(\d+)/);
      version = match ? match[1] : 'unknown';
      engine = 'blink';
    }

    return {
      name,
      version,
      engine,
      platform: navigator.platform || 'unknown'
    };
  }

  /**
   * Generate compatibility report
   */
  generateCompatibilityReport(support: EnhancedModernCSSSupport): CompatibilityReport {
    const browserInfo = this.getBrowserInfo();
    const recommendations = this.getRecommendations(support);

    const supportedFeatures = Object.entries(support)
      .filter(([, supported]) => supported)
      .map(([feature]) => feature);

    const unsupportedFeatures = Object.entries(support)
      .filter(([, supported]) => !supported)
      .map(([feature]) => feature);

    const compatibilityScore = (supportedFeatures.length / Object.keys(support).length) * 100;

    return {
      browser: browserInfo,
      compatibilityScore: Math.round(compatibilityScore),
      supportedFeatures,
      unsupportedFeatures,
      recommendations,
      polyfillsNeeded: recommendations.filter(r => r.polyfill).length,
      criticalIssues: recommendations.filter(r => r.level === 'critical').length
    };
  }
}

// Supporting interfaces and types
export interface FeatureRecommendation {
  feature: string;
  level: 'critical' | 'high' | 'moderate' | 'low';
  message: string;
  polyfill?: string;
  fallback?: string;
}

export interface BrowserInfo {
  name: string;
  version: string;
  engine: string;
  platform: string;
}

export interface CompatibilityReport {
  browser: BrowserInfo;
  compatibilityScore: number;
  supportedFeatures: string[];
  unsupportedFeatures: string[];
  recommendations: FeatureRecommendation[];
  polyfillsNeeded: number;
  criticalIssues: number;
}

// Singleton instance for global use
export const featureDetector = new EnhancedFeatureDetector();

// Utility functions
export function detectModernCSSSupport(): Promise<EnhancedModernCSSSupport> {
  return featureDetector.detectEnhancedFeatures();
}

export function generatePolyfillConfig(support: EnhancedModernCSSSupport): EnhancedPolyfillConfig {
  return featureDetector.generatePolyfillConfig(support);
}

export function injectFeatureClasses(support: EnhancedModernCSSSupport): void {
  featureDetector.injectFeatureClasses(support);
}

export function getCompatibilityReport(support: EnhancedModernCSSSupport): CompatibilityReport {
  return featureDetector.generateCompatibilityReport(support);
}
