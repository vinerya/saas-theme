import type {
  WritingModeConfig,
  DirectionalFallbackSystem,
  InternationalTypographyTokens,
  DirectionalComponentVariants,
  WritingMode,
  InternationalValidation
} from './types';

/**
 * Logical Properties Processor
 * Provides complete logical properties implementation with RTL/LTR detection,
 * automatic fallback generation, and international typography support.
 */
export class LogicalPropertiesProcessor {
  private writingModeConfig: WritingModeConfig;
  private fallbackSystem: DirectionalFallbackSystem;
  private detectedWritingMode: WritingMode = 'ltr';
  private fallbackCache: Map<string, DirectionalFallbacks> = new Map();

  constructor(config: WritingModeConfig, fallbackSystem: DirectionalFallbackSystem) {
    this.writingModeConfig = config;
    this.fallbackSystem = fallbackSystem;
  }

  /**
   * Detect writing mode from context
   */
  detectWritingMode(context: InternationalizationContext): WritingMode {
    if (!this.writingModeConfig.detection.automatic) {
      return this.writingModeConfig.detection.fallbackMode;
    }

    // Detect from locale
    if (context.locale) {
      const mappedMode = this.writingModeConfig.detection.localeMapping[context.locale];
      if (mappedMode) {
        this.detectedWritingMode = mappedMode;
        return mappedMode;
      }
    }

    // Detect from element if available
    if (context.element && this.writingModeConfig.detection.elementDetection) {
      const elementMode = this.detectFromElement(context.element);
      if (elementMode) {
        this.detectedWritingMode = elementMode;
        return elementMode;
      }
    }

    // Detect from document direction
    if (typeof document !== 'undefined') {
      const docDir = document.documentElement.dir || document.body.dir;
      if (docDir === 'rtl') {
        this.detectedWritingMode = 'rtl';
        return 'rtl';
      }
    }

    // Use fallback
    this.detectedWritingMode = this.writingModeConfig.detection.fallbackMode;
    return this.detectedWritingMode;
  }

  /**
   * Generate directional fallbacks for logical properties
   */
  generateFallbacks(logicalProps: LogicalPropertyTokens): DirectionalFallbacks {
    const cacheKey = this.generateCacheKey(logicalProps);
    const cached = this.fallbackCache.get(cacheKey);
    if (cached) return cached;

    const fallbacks: DirectionalFallbacks = {
      ltr: {},
      rtl: {},
      logical: {},
      physical: {}
    };

    Object.entries(logicalProps).forEach(([property, value]) => {
      const mapping = this.getPropertyMapping(property);
      if (mapping) {
        fallbacks.ltr[mapping.ltr] = value;
        fallbacks.rtl[mapping.rtl] = value;
        fallbacks.logical[property] = value;

        if (mapping.physical) {
          fallbacks.physical[mapping.physical] = value;
        }
      }
    });

    // Apply custom mappings
    if (this.fallbackSystem.generation.customMappings) {
      Object.entries(this.fallbackSystem.generation.customMappings).forEach(([prop, mapping]) => {
        if (logicalProps[prop]) {
          const value = logicalProps[prop];
          Object.entries(mapping.ltr).forEach(([logicalVal, physicalVal]) => {
            if (value === logicalVal) {
              fallbacks.ltr[prop] = physicalVal;
            }
          });
          Object.entries(mapping.rtl).forEach(([logicalVal, physicalVal]) => {
            if (value === logicalVal) {
              fallbacks.rtl[prop] = physicalVal;
            }
          });
        }
      });
    }

    this.fallbackCache.set(cacheKey, fallbacks);
    return fallbacks;
  }

  /**
   * Create directional variants for components
   */
  createDirectionalVariants(baseVariant: ComponentVariant): DirectionalVariants {
    const variants: DirectionalVariants = {
      ltr: { ...baseVariant },
      rtl: { ...baseVariant },
      logical: { ...baseVariant }
    };

    // Convert logical properties to directional equivalents
    Object.entries(baseVariant).forEach(([property, value]) => {
      const mapping = this.getPropertyMapping(property);
      if (mapping && typeof value === 'string') {
        // LTR variant
        variants.ltr[mapping.ltr] = value;
        delete variants.ltr[property];

        // RTL variant
        variants.rtl[mapping.rtl] = value;
        delete variants.rtl[property];

        // Logical variant keeps original
        variants.logical[property] = value;
      }
    });

    return variants;
  }

  /**
   * Validate international typography support
   */
  validateInternationalSupport(
    tokens: ThemeTokens,
    locales: string[]
  ): InternationalValidation {
    const validation: InternationalValidation = {
      supportedLocales: [],
      missingFallbacks: [],
      writingModeSupport: [],
      recommendations: []
    };

    // Check locale support
    locales.forEach((locale) => {
      const isSupported = this.validateLocaleSupport(tokens, locale);
      if (isSupported) {
        validation.supportedLocales.push(locale);
      } else {
        validation.missingFallbacks.push(locale);
      }
    });

    // Check writing mode support
    const supportedModes = this.getSupportedWritingModes(tokens);
    validation.writingModeSupport = supportedModes;

    // Generate recommendations
    validation.recommendations = this.generateRecommendations(validation);

    return validation;
  }

  /**
   * Generate CSS with logical properties and fallbacks
   */
  generateCSS(
    tokens: LogicalPropertyTokens,
    writingMode: WritingMode = this.detectedWritingMode
  ): string {
    let css = '';

    // Generate base logical properties
    if (this.writingModeConfig.adaptation.preserveLogical) {
      css += this.generateLogicalCSS(tokens);
    }

    // Generate directional fallbacks
    if (this.writingModeConfig.adaptation.generateFallbacks) {
      const fallbacks = this.generateFallbacks(tokens);
      css += this.generateFallbackCSS(fallbacks, writingMode);
    }

    return css;
  }

  /**
   * Process international typography tokens
   */
  processInternationalTypography(
    typography: InternationalTypographyTokens,
    locale: string
  ): ProcessedTypography {
    const localeConfig = typography.locales[locale];
    if (!localeConfig) {
      return this.getFallbackTypography(typography, locale);
    }

    const processed: ProcessedTypography = {
      fontFamily: localeConfig.fontFamily,
      fontSize: localeConfig.fontSize,
      lineHeight: localeConfig.lineHeight,
      letterSpacing: localeConfig.letterSpacing || {},
      wordSpacing: localeConfig.wordSpacing || {},
      textAlign: localeConfig.textAlign || 'start',
      writingMode: localeConfig.writingMode || 'horizontal-tb',
      direction: this.getDirectionFromLocale(locale)
    };

    return processed;
  }

  /**
   * Convert physical properties to logical equivalents
   */
  convertToLogical(physicalProps: Record<string, string>): LogicalPropertyTokens {
    const logical: LogicalPropertyTokens = {};

    Object.entries(physicalProps).forEach(([property, value]) => {
      const logicalEquivalent = this.getLogicalEquivalent(property);
      if (logicalEquivalent) {
        logical[logicalEquivalent] = value;
      } else {
        logical[property] = value; // Keep non-directional properties as-is
      }
    });

    return logical;
  }

  /**
   * Convert logical properties to physical equivalents
   */
  convertToPhysical(
    logicalProps: LogicalPropertyTokens,
    writingMode: WritingMode = this.detectedWritingMode
  ): Record<string, string> {
    const physical: Record<string, string> = {};

    Object.entries(logicalProps).forEach(([property, value]) => {
      const mapping = this.getPropertyMapping(property);
      if (mapping) {
        const physicalProp = writingMode === 'rtl' ? mapping.rtl : mapping.ltr;
        physical[physicalProp] = value;
      } else {
        physical[property] = value; // Keep non-logical properties as-is
      }
    });

    return physical;
  }

  private detectFromElement(element: HTMLElement): WritingMode | null {
    const computedStyle = window.getComputedStyle(element);
    const direction = computedStyle.direction;
    const writingMode = computedStyle.writingMode;

    if (direction === 'rtl') return 'rtl';
    if (writingMode === 'vertical-rl') return 'ttb';
    if (writingMode === 'vertical-lr') return 'btt';

    return 'ltr';
  }

  private getPropertyMapping(property: string): PropertyMapping | null {
    const mappings: Record<string, PropertyMapping> = {
      'margin-inline-start': {
        ltr: 'margin-left',
        rtl: 'margin-right',
        physical: 'margin-left'
      },
      'margin-inline-end': {
        ltr: 'margin-right',
        rtl: 'margin-left',
        physical: 'margin-right'
      },
      'padding-inline-start': {
        ltr: 'padding-left',
        rtl: 'padding-right',
        physical: 'padding-left'
      },
      'padding-inline-end': {
        ltr: 'padding-right',
        rtl: 'padding-left',
        physical: 'padding-right'
      },
      'border-inline-start': {
        ltr: 'border-left',
        rtl: 'border-right',
        physical: 'border-left'
      },
      'border-inline-end': {
        ltr: 'border-right',
        rtl: 'border-left',
        physical: 'border-right'
      },
      'inset-inline-start': {
        ltr: 'left',
        rtl: 'right',
        physical: 'left'
      },
      'inset-inline-end': {
        ltr: 'right',
        rtl: 'left',
        physical: 'right'
      }
    };

    return mappings[property] || null;
  }

  private getLogicalEquivalent(physicalProperty: string): string | null {
    const equivalents: Record<string, string> = {
      'margin-left': 'margin-inline-start',
      'margin-right': 'margin-inline-end',
      'padding-left': 'padding-inline-start',
      'padding-right': 'padding-inline-end',
      'border-left': 'border-inline-start',
      'border-right': 'border-inline-end',
      'left': 'inset-inline-start',
      'right': 'inset-inline-end',
      'top': 'inset-block-start',
      'bottom': 'inset-block-end'
    };

    return equivalents[physicalProperty] || null;
  }

  private generateCacheKey(logicalProps: LogicalPropertyTokens): string {
    return JSON.stringify(logicalProps);
  }

  private generateLogicalCSS(tokens: LogicalPropertyTokens): string {
    let css = '/* Logical Properties */\n';

    Object.entries(tokens).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    return css + '\n';
  }

  private generateFallbackCSS(
    fallbacks: DirectionalFallbacks,
    writingMode: WritingMode
  ): string {
    let css = '';

    // Generate fallbacks based on strategy
    switch (this.writingModeConfig.adaptation.fallbackStrategy) {
      case 'physical':
        css += this.generatePhysicalFallbacks(fallbacks.physical);
        break;
      case 'transform':
        css += this.generateTransformFallbacks(fallbacks, writingMode);
        break;
      case 'both':
        css += this.generatePhysicalFallbacks(fallbacks.physical);
        css += this.generateTransformFallbacks(fallbacks, writingMode);
        break;
    }

    return css;
  }

  private generatePhysicalFallbacks(physical: Record<string, string>): string {
    let css = '/* Physical Property Fallbacks */\n';

    Object.entries(physical).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    return css + '\n';
  }

  private generateTransformFallbacks(
    fallbacks: DirectionalFallbacks,
    writingMode: WritingMode
  ): string {
    const directionalFallbacks = writingMode === 'rtl' ? fallbacks.rtl : fallbacks.ltr;

    let css = `/* Directional Fallbacks (${writingMode.toUpperCase()}) */\n`;
    css += `[dir="${writingMode}"] {\n`;

    Object.entries(directionalFallbacks).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    css += '}\n\n';
    return css;
  }

  private validateLocaleSupport(tokens: ThemeTokens, locale: string): boolean {
    // Check if typography tokens support the locale
    if (tokens.typography && 'locales' in tokens.typography) {
      const intlTypography = tokens.typography as any;
      return locale in intlTypography.locales;
    }
    return false;
  }

  private getSupportedWritingModes(tokens: ThemeTokens): WritingMode[] {
    const modes: WritingMode[] = ['ltr']; // Always support LTR

    // Check for RTL support
    if (this.hasRTLSupport(tokens)) {
      modes.push('rtl');
    }

    // Check for vertical writing modes
    if (this.hasVerticalSupport(tokens)) {
      modes.push('ttb', 'btt');
    }

    return modes;
  }

  private hasRTLSupport(tokens: ThemeTokens): boolean {
    // Check if there are RTL-specific configurations
    return Object.keys(this.writingModeConfig.detection.localeMapping).some(
      locale => this.writingModeConfig.detection.localeMapping[locale] === 'rtl'
    );
  }

  private hasVerticalSupport(tokens: ThemeTokens): boolean {
    // Check if there are vertical writing mode configurations
    if (tokens.typography && 'locales' in tokens.typography) {
      const intlTypography = tokens.typography as any;
      return Object.values(intlTypography.locales).some((config: any) =>
        config.writingMode && config.writingMode.includes('vertical')
      );
    }
    return false;
  }

  private generateRecommendations(validation: InternationalValidation): string[] {
    const recommendations: string[] = [];

    if (validation.missingFallbacks.length > 0) {
      recommendations.push(
        `Add typography support for locales: ${validation.missingFallbacks.join(', ')}`
      );
    }

    if (validation.writingModeSupport.length === 1) {
      recommendations.push(
        'Consider adding RTL support for better international accessibility'
      );
    }

    if (!validation.writingModeSupport.includes('rtl')) {
      recommendations.push(
        'Add RTL writing mode support for Arabic, Hebrew, and other RTL languages'
      );
    }

    return recommendations;
  }

  private getFallbackTypography(
    typography: InternationalTypographyTokens,
    locale: string
  ): ProcessedTypography {
    // Try to find a fallback chain
    const script = this.getScriptFromLocale(locale);
    const fallbackChain = typography.fallbackChains[script];

    if (fallbackChain) {
      for (const fallbackLocale of fallbackChain) {
        const config = typography.locales[fallbackLocale];
        if (config) {
          return {
            fontFamily: config.fontFamily,
            fontSize: config.fontSize,
            lineHeight: config.lineHeight,
            letterSpacing: config.letterSpacing || {},
            wordSpacing: config.wordSpacing || {},
            textAlign: config.textAlign || 'start',
            writingMode: config.writingMode || 'horizontal-tb',
            direction: this.getDirectionFromLocale(locale)
          };
        }
      }
    }

    // Return default fallback
    return {
      fontFamily: ['system-ui', 'sans-serif'],
      fontSize: { base: '1rem' },
      lineHeight: { base: 1.5 },
      letterSpacing: {},
      wordSpacing: {},
      textAlign: 'start',
      writingMode: 'horizontal-tb',
      direction: 'ltr'
    };
  }

  private getScriptFromLocale(locale: string): string {
    // Simplified script detection from locale
    const scriptMappings: Record<string, string> = {
      'ar': 'arab',
      'he': 'hebr',
      'ja': 'jpan',
      'ko': 'kore',
      'zh': 'hans',
      'th': 'thai',
      'hi': 'deva'
    };

    const lang = locale.split('-')[0];
    return scriptMappings[lang] || 'latn';
  }

  private getDirectionFromLocale(locale: string): 'ltr' | 'rtl' {
    const rtlLanguages = ['ar', 'he', 'fa', 'ur'];
    const lang = locale.split('-')[0];
    return rtlLanguages.includes(lang) ? 'rtl' : 'ltr';
  }
}

// Supporting interfaces and types
interface InternationalizationContext {
  locale?: string;
  element?: HTMLElement;
  userAgent?: string;
}

interface LogicalPropertyTokens {
  [property: string]: string;
}

interface DirectionalFallbacks {
  ltr: Record<string, string>;
  rtl: Record<string, string>;
  logical: Record<string, string>;
  physical: Record<string, string>;
}

interface DirectionalVariants {
  ltr: ComponentVariant;
  rtl: ComponentVariant;
  logical: ComponentVariant;
}

interface PropertyMapping {
  ltr: string;
  rtl: string;
  physical?: string;
}

interface ProcessedTypography {
  fontFamily: string[];
  fontSize: { [key: string]: string };
  lineHeight: { [key: string]: number };
  letterSpacing: { [key: string]: string };
  wordSpacing: { [key: string]: string };
  textAlign: 'start' | 'end' | 'left' | 'right' | 'center';
  writingMode: 'horizontal-tb' | 'vertical-rl' | 'vertical-lr';
  direction: 'ltr' | 'rtl';
}

interface ComponentVariant {
  [property: string]: string | number;
}

interface ThemeTokens {
  typography?: any;
  [key: string]: any;
}
