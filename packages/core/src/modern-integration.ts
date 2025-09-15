import type {
  EnhancedTheme,
  ModernBuildOptions,
  ModernCSSSupport,
  PolyfillConfig
} from './types';
import type { ModernCSSFeatures } from './modern-features';
import { ModernCSSGenerator } from './modern-features';

/**
 * Integration layer between modern CSS features and core generator
 */
export class ModernCSSIntegrator {
  private modernGenerator: ModernCSSGenerator;

  constructor() {
    this.modernGenerator = new ModernCSSGenerator();
  }

  /**
   * Integrate modern CSS features into theme CSS generation
   */
  async integrateModernFeatures(
    theme: EnhancedTheme,
    options: ModernBuildOptions
  ): Promise<string> {
    if (!options.modern || !theme.tokens.modern) {
      return '';
    }

    let modernCSS = '';

    // Generate modern CSS based on enabled features
    if (options.containerQueries && theme.tokens.modern.containerQueries) {
      modernCSS += this.modernGenerator.generateContainerQueryCSS(theme.tokens.modern.containerQueries);
    }

    if (options.cssLayers && theme.tokens.modern.layers) {
      modernCSS += this.modernGenerator.generateLayersCSS(theme.tokens.modern.layers);
    }

    if (options.logicalProperties && theme.tokens.modern.logicalProperties) {
      modernCSS += this.modernGenerator.generateLogicalPropertiesCSS(theme.tokens.modern.logicalProperties);
    }

    if (options.colorFunctions && theme.tokens.modern.colorFunctions) {
      modernCSS += this.modernGenerator.generateColorFunctionsCSS(theme.tokens.modern.colorFunctions);
    }

    // Generate grid CSS if present
    if (theme.tokens.modern.grid) {
      modernCSS += this.modernGenerator.generateGridCSS(theme.tokens.modern.grid);
    }

    return modernCSS;
  }

  /**
   * Generate complete modern CSS from theme
   */
  generateModernCSS(modernFeatures: ModernCSSFeatures): string {
    return this.modernGenerator.generateModernCSS(modernFeatures);
  }

  /**
   * Apply fallbacks for modern CSS features
   */
  applyFallbacks(
    css: string,
    support: ModernCSSSupport,
    config: PolyfillConfig
  ): string {
    let fallbackCSS = css;

    // Apply container query fallbacks
    if (!support.containerQueries && config.containerQueries?.enabled) {
      fallbackCSS = this.applyContainerQueryFallbacks(fallbackCSS);
    }

    // Apply CSS layers fallbacks
    if (!support.cssLayers && config.cssLayers?.enabled) {
      fallbackCSS = this.applyCSSLayersFallbacks(fallbackCSS, config.cssLayers.fallbackStrategy);
    }

    // Apply logical properties fallbacks
    if (!support.logicalProperties && config.logicalProperties?.generateFallbacks) {
      fallbackCSS = this.applyLogicalPropertiesFallbacks(fallbackCSS);
    }

    return fallbackCSS;
  }

  /**
   * Apply container query fallbacks using media queries
   */
  private applyContainerQueryFallbacks(css: string): string {
    // Convert container queries to media queries as fallback
    return css.replace(
      /@container\s+([^{]+)\s*\{([^}]+)\}/g,
      (match, condition, styles) => {
        // Simple fallback: convert container width queries to viewport queries
        const mediaQuery = condition.replace(/\(min-width:\s*(\d+px)\)/, '(min-width: $1)');
        return `@media ${mediaQuery} { ${styles} }`;
      }
    );
  }

  /**
   * Apply CSS layers fallbacks
   */
  private applyCSSLayersFallbacks(css: string, strategy: 'cascade' | 'specificity'): string {
    if (strategy === 'cascade') {
      // Remove @layer declarations and rely on source order
      return css.replace(/@layer\s+[^;]+;/g, '').replace(/@layer\s+[^{]+\s*\{/g, '');
    } else {
      // Increase specificity for layer-based styles
      return css.replace(/@layer\s+([^{]+)\s*\{([^}]+)\}/g, (match, layerName, styles) => {
        // Add specificity by wrapping in additional selectors
        return styles.replace(/([^{]+)\{([^}]+)\}/g, 'html body $1 { $2 }');
      });
    }
  }

  /**
   * Apply logical properties fallbacks
   */
  private applyLogicalPropertiesFallbacks(css: string): string {
    const logicalToPhysical: Record<string, string> = {
      'margin-inline-start': 'margin-left',
      'margin-inline-end': 'margin-right',
      'margin-block-start': 'margin-top',
      'margin-block-end': 'margin-bottom',
      'padding-inline-start': 'padding-left',
      'padding-inline-end': 'padding-right',
      'padding-block-start': 'padding-top',
      'padding-block-end': 'padding-bottom',
      'border-inline-start': 'border-left',
      'border-inline-end': 'border-right',
      'border-block-start': 'border-top',
      'border-block-end': 'border-bottom',
      'inline-size': 'width',
      'block-size': 'height',
      'inset-inline-start': 'left',
      'inset-inline-end': 'right',
      'inset-block-start': 'top',
      'inset-block-end': 'bottom'
    };

    let fallbackCSS = css;

    // Add physical property fallbacks before logical properties
    Object.entries(logicalToPhysical).forEach(([logical, physical]) => {
      const regex = new RegExp(`(${logical})\\s*:\\s*([^;]+);`, 'g');
      fallbackCSS = fallbackCSS.replace(regex, `${physical}: $2; $1: $2;`);
    });

    return fallbackCSS;
  }

  /**
   * Validate modern CSS features in theme
   */
  validateModernFeatures(modernFeatures: ModernCSSFeatures): string[] {
    const errors: string[] = [];

    // Validate container queries
    if (modernFeatures.containerQueries) {
      Object.entries(modernFeatures.containerQueries.containers || {}).forEach(([name, config]) => {
        if (!['inline-size', 'block-size', 'size', 'style'].includes(config.type)) {
          errors.push(`Invalid container type "${config.type}" for container "${name}"`);
        }
      });
    }

    // Validate CSS layers
    if (modernFeatures.layers?.order) {
      const layerNames = modernFeatures.layers.order;
      const definedLayers = Object.keys(modernFeatures.layers.definitions || {});

      layerNames.forEach(layerName => {
        if (!definedLayers.includes(layerName)) {
          errors.push(`Layer "${layerName}" is declared in order but not defined`);
        }
      });
    }

    // Validate color functions
    if (modernFeatures.colorFunctions) {
      Object.entries(modernFeatures.colorFunctions.oklch || {}).forEach(([name, value]) => {
        if (!value.match(/^oklch\([^)]+\)$/)) {
          errors.push(`Invalid OKLCH color function for "${name}": ${value}`);
        }
      });

      Object.entries(modernFeatures.colorFunctions.colorMix || {}).forEach(([name, value]) => {
        if (!value.match(/^color-mix\([^)]+\)$/)) {
          errors.push(`Invalid color-mix function for "${name}": ${value}`);
        }
      });
    }

    return errors;
  }

  /**
   * Get modern CSS feature usage statistics
   */
  getFeatureUsageStats(modernFeatures: ModernCSSFeatures): Record<string, number> {
    const stats: Record<string, number> = {
      gridTemplates: 0,
      containerQueries: 0,
      cssLayers: 0,
      logicalProperties: 0,
      colorFunctions: 0
    };

    if (modernFeatures.grid) {
      stats.gridTemplates = Object.keys(modernFeatures.grid.templates || {}).length;
    }

    if (modernFeatures.containerQueries) {
      stats.containerQueries = Object.keys(modernFeatures.containerQueries.queries || {}).length;
    }

    if (modernFeatures.layers) {
      stats.cssLayers = Object.keys(modernFeatures.layers.definitions || {}).length;
    }

    if (modernFeatures.logicalProperties) {
      const logicalProps = [
        'inlineSize', 'blockSize', 'insetInline', 'insetBlock',
        'marginInline', 'marginBlock', 'paddingInline', 'paddingBlock'
      ];
      stats.logicalProperties = logicalProps.reduce((count, prop) => {
        return count + Object.keys((modernFeatures.logicalProperties as any)[prop] || {}).length;
      }, 0);
    }

    if (modernFeatures.colorFunctions) {
      const colorFuncs = ['oklch', 'oklab', 'lch', 'lab', 'colorMix'];
      stats.colorFunctions = colorFuncs.reduce((count, func) => {
        return count + Object.keys((modernFeatures.colorFunctions as any)[func] || {}).length;
      }, 0);
    }

    return stats;
  }
}
