import type { ModernCSSSupport, PolyfillConfig } from './types';

/**
 * Polyfill management for modern CSS features
 */
export class PolyfillManager {
  private loadedPolyfills: Set<string> = new Set();
  private polyfillConfig: PolyfillConfig = {};

  constructor(config: PolyfillConfig = {}) {
    this.polyfillConfig = config;
  }

  /**
   * Load polyfills based on feature support
   */
  async loadPolyfills(support: ModernCSSSupport): Promise<void> {
    const promises: Promise<void>[] = [];

    // Load container queries polyfill if needed
    if (!support.containerQueries && this.polyfillConfig.containerQueries?.enabled) {
      promises.push(this.loadContainerQueriesPolyfill());
    }

    // CSS Layers and Logical Properties don't have reliable polyfills,
    // so we handle them through fallback CSS generation instead

    await Promise.all(promises);
  }

  /**
   * Inject polyfill CSS into existing CSS
   */
  injectPolyfillCSS(css: string, support: ModernCSSSupport): string {
    let polyfillCSS = css;

    // Add container queries polyfill initialization if needed
    if (!support.containerQueries && this.polyfillConfig.containerQueries?.enabled) {
      polyfillCSS = this.injectContainerQueriesPolyfillCSS(polyfillCSS);
    }

    return polyfillCSS;
  }

  /**
   * Configure polyfills
   */
  configurePolyfills(config: PolyfillConfig): void {
    this.polyfillConfig = { ...this.polyfillConfig, ...config };
  }

  /**
   * Get polyfill configuration
   */
  getPolyfillConfig(): PolyfillConfig {
    return { ...this.polyfillConfig };
  }

  /**
   * Check if a polyfill is loaded
   */
  isPolyfillLoaded(polyfillName: string): boolean {
    return this.loadedPolyfills.has(polyfillName);
  }

  /**
   * Load container queries polyfill
   */
  private async loadContainerQueriesPolyfill(): Promise<void> {
    if (this.loadedPolyfills.has('container-queries')) {
      return;
    }

    try {
      const polyfillUrl = this.polyfillConfig.containerQueries?.polyfillUrl ||
        'https://cdn.jsdelivr.net/npm/container-query-polyfill@1/dist/container-query-polyfill.modern.js';

      // Check if we're in a browser environment
      if (typeof window !== 'undefined') {
        // Load the polyfill script
        await this.loadScript(polyfillUrl);

        // Initialize the polyfill if it has an init method
        if ((window as any).containerQueryPolyfill) {
          (window as any).containerQueryPolyfill.init();
        }
      }

      this.loadedPolyfills.add('container-queries');
    } catch (error) {
      console.warn('Failed to load container queries polyfill:', error);
    }
  }

  /**
   * Inject container queries polyfill CSS
   */
  private injectContainerQueriesPolyfillCSS(css: string): string {
    // Add polyfill initialization CSS
    const polyfillInitCSS = `
/* Container Queries Polyfill Initialization */
@supports not (container-type: inline-size) {
  [data-container-query-polyfill] {
    contain: layout style size;
  }
}
`;

    return polyfillInitCSS + css;
  }

  /**
   * Load a script dynamically
   */
  private loadScript(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof document === 'undefined') {
        resolve(); // Server-side, skip loading
        return;
      }

      const script = document.createElement('script');
      script.src = url;
      script.async = true;

      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load script: ${url}`));

      document.head.appendChild(script);
    });
  }

  /**
   * Generate polyfill detection CSS
   */
  generatePolyfillDetectionCSS(): string {
    return `
/* Polyfill Detection CSS */
.polyfill-container-queries {
  display: none;
}

@supports not (container-type: inline-size) {
  .polyfill-container-queries {
    display: block;
  }
}

.polyfill-color-functions {
  display: none;
}

@supports not (color: oklch(0.7 0.15 200)) {
  .polyfill-color-functions {
    display: block;
  }
}

.polyfill-logical-properties {
  display: none;
}

@supports not (margin-inline-start: 1rem) {
  .polyfill-logical-properties {
    display: block;
  }
}
`;
  }

  /**
   * Get polyfill recommendations based on support
   */
  getPolyfillRecommendations(support: ModernCSSSupport): {
    recommended: string[];
    optional: string[];
    unavailable: string[];
  } {
    const recommendations = {
      recommended: [] as string[],
      optional: [] as string[],
      unavailable: [] as string[]
    };

    if (!support.containerQueries) {
      recommendations.recommended.push(
        'Container Queries Polyfill - Enables container-based responsive design'
      );
    }

    if (!support.logicalProperties) {
      recommendations.optional.push(
        'Logical Properties fallbacks - Use PostCSS plugin for automatic fallbacks'
      );
    }

    if (!support.colorFunctions) {
      recommendations.optional.push(
        'Color Functions fallbacks - Convert modern color functions to supported formats'
      );
    }

    if (!support.cssLayers) {
      recommendations.unavailable.push(
        'CSS Layers - No reliable polyfill available, use cascade order instead'
      );
    }

    return recommendations;
  }

  /**
   * Generate polyfill loading script
   */
  generatePolyfillLoadingScript(support: ModernCSSSupport): string {
    const scripts: string[] = [];

    if (!support.containerQueries && this.polyfillConfig.containerQueries?.enabled) {
      const polyfillUrl = this.polyfillConfig.containerQueries.polyfillUrl ||
        'https://cdn.jsdelivr.net/npm/container-query-polyfill@1/dist/container-query-polyfill.modern.js';

      scripts.push(`
// Load Container Queries Polyfill
if (!CSS.supports('container-type', 'inline-size')) {
  const script = document.createElement('script');
  script.src = '${polyfillUrl}';
  script.async = true;
  script.onload = function() {
    if (window.containerQueryPolyfill) {
      window.containerQueryPolyfill.init();
    }
  };
  document.head.appendChild(script);
}
`);
    }

    return scripts.length > 0 ?
      `<script>\n${scripts.join('\n')}\n</script>` :
      '';
  }

  /**
   * Create a polyfill bundle configuration
   */
  createPolyfillBundle(support: ModernCSSSupport): {
    scripts: string[];
    css: string;
    config: Record<string, any>;
  } {
    const bundle = {
      scripts: [] as string[],
      css: '',
      config: {} as Record<string, any>
    };

    // Add container queries polyfill if needed
    if (!support.containerQueries && this.polyfillConfig.containerQueries?.enabled) {
      bundle.scripts.push(
        this.polyfillConfig.containerQueries.polyfillUrl ||
        'https://cdn.jsdelivr.net/npm/container-query-polyfill@1/dist/container-query-polyfill.modern.js'
      );
      bundle.config.containerQueries = {
        enabled: true,
        autoInit: true
      };
    }

    // Add polyfill detection CSS
    bundle.css = this.generatePolyfillDetectionCSS();

    return bundle;
  }

  /**
   * Reset polyfill state (useful for testing)
   */
  reset(): void {
    this.loadedPolyfills.clear();
    this.polyfillConfig = {};
  }

  /**
   * Get polyfill loading status
   */
  getLoadingStatus(): {
    loaded: string[];
    pending: string[];
    failed: string[];
  } {
    return {
      loaded: Array.from(this.loadedPolyfills),
      pending: [], // Would need to track pending loads in a real implementation
      failed: []   // Would need to track failed loads in a real implementation
    };
  }
}

// Default polyfill manager instance
export const polyfillManager = new PolyfillManager();

// Utility functions for common polyfill operations
export const loadPolyfillsForSupport = (support: ModernCSSSupport, config?: PolyfillConfig) => {
  if (config) {
    polyfillManager.configurePolyfills(config);
  }
  return polyfillManager.loadPolyfills(support);
};

export const injectPolyfillCSS = (css: string, support: ModernCSSSupport) => {
  return polyfillManager.injectPolyfillCSS(css, support);
};

export const getPolyfillRecommendations = (support: ModernCSSSupport) => {
  return polyfillManager.getPolyfillRecommendations(support);
};
