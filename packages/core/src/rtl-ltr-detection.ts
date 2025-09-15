import type {
  EnhancedModernCSSSupport,
  WritingModeConfig
} from './types';

/**
 * RTL/LTR Detection and Handling
 * Provides comprehensive writing direction detection and automatic
 * logical property conversion with fallback support.
 */
export class RTLLTRDetectionSystem {
  private support: EnhancedModernCSSSupport;
  private currentDirection: WritingDirection = 'ltr';
  private currentWritingMode: WritingMode = 'horizontal-tb';
  private observers: Map<string, MutationObserver> = new Map();
  private directionChangeCallbacks: Set<DirectionChangeCallback> = new Set();
  private cache: Map<string, DirectionalStyles> = new Map();
  private config: WritingModeConfig;

  constructor(support: EnhancedModernCSSSupport, config: Partial<RTLLTRConfig> = {}) {
    this.support = support;
    this.config = {
      detection: {
        automatic: config.autoDetect !== false,
        fallbackMode: 'ltr',
        localeMapping: {},
        elementDetection: true
      },
      adaptation: {
        generateFallbacks: config.generateFallbacks !== false,
        preserveLogical: true,
        fallbackStrategy: 'physical'
      }
    } as WritingModeConfig;

    if (this.config.detection.automatic) {
      this.detectInitialDirection();
    }

    if (config.watchChanges !== false) {
      this.setupDirectionWatching();
    }
  }

  /**
   * Detect current writing direction
   */
  detectWritingDirection(element?: HTMLElement): WritingDirectionInfo {
    const targetElement = element || document.documentElement;

    const computedStyle = getComputedStyle(targetElement);
    const direction = computedStyle.direction as WritingDirection;
    const writingMode = computedStyle.writingMode as WritingMode;

    // Detect from HTML attributes
    const htmlDir = targetElement.getAttribute('dir') as WritingDirection;
    const langDir = this.detectDirectionFromLanguage(
      targetElement.getAttribute('lang') || document.documentElement.lang
    );

    // Detect from CSS
    const cssDirection = this.detectDirectionFromCSS(targetElement);

    // Detect from content
    const contentDirection = this.detectDirectionFromContent(targetElement);

    const detectedDirection = htmlDir || direction || langDir || contentDirection || 'ltr';
    const detectedWritingMode = writingMode || 'horizontal-tb';

    return {
      direction: detectedDirection,
      writingMode: detectedWritingMode,
      isRTL: detectedDirection === 'rtl',
      isVertical: detectedWritingMode.includes('vertical'),
      sources: {
        html: htmlDir,
        css: cssDirection,
        language: langDir,
        content: contentDirection,
        computed: direction
      },
      confidence: this.calculateDetectionConfidence({
        html: htmlDir,
        css: cssDirection,
        language: langDir,
        content: contentDirection
      })
    };
  }

  /**
   * Convert logical properties to physical properties
   */
  convertLogicalToPhysical(
    styles: Record<string, string>,
    direction?: WritingDirection,
    writingMode?: WritingMode
  ): PhysicalStyleConversion {
    const targetDirection = direction || this.currentDirection;
    const targetWritingMode = writingMode || this.currentWritingMode;

    const cacheKey = `${JSON.stringify(styles)}-${targetDirection}-${targetWritingMode}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.conversion;
    }

    const conversion: PhysicalStyleConversion = {
      originalStyles: { ...styles },
      convertedStyles: {},
      fallbackStyles: {},
      mappings: [],
      direction: targetDirection,
      writingMode: targetWritingMode
    };

    Object.entries(styles).forEach(([property, value]) => {
      const mapping = this.convertLogicalProperty(property, value, targetDirection, targetWritingMode);
      if (mapping) {
        conversion.mappings.push(mapping);
        conversion.convertedStyles[mapping.physicalProperty] = mapping.convertedValue;

        if (mapping.fallback) {
          conversion.fallbackStyles[mapping.fallback.property] = mapping.fallback.value;
        }
      } else {
        // Not a logical property, keep as-is
        conversion.convertedStyles[property] = value;
      }
    });

    // Cache the result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        conversion,
        timestamp: Date.now()
      });
    }

    return conversion;
  }

  /**
   * Generate directional CSS
   */
  generateDirectionalCSS(
    selector: string,
    styles: Record<string, string>,
    options: DirectionalCSSOptions = {}
  ): DirectionalCSS {
    const ltrConversion = this.convertLogicalToPhysical(styles, 'ltr');
    const rtlConversion = this.convertLogicalToPhysical(styles, 'rtl');

    const css: DirectionalCSS = {
      base: this.generateBaseCSS(selector, styles, ltrConversion),
      ltr: this.generateDirectionSpecificCSS(selector, ltrConversion, 'ltr'),
      rtl: this.generateDirectionSpecificCSS(selector, rtlConversion, 'rtl'),
      fallback: this.generateFallbackCSS(selector, ltrConversion, rtlConversion),
      combined: ''
    };

    // Generate combined CSS
    css.combined = this.combineDirectionalCSS(css, options);

    return css;
  }

  /**
   * Create directional tokens
   */
  createDirectionalTokens(
    baseTokens: Record<string, string>,
    options: DirectionalTokenOptions = {}
  ): DirectionalTokens {
    const tokens: DirectionalTokens = {
      base: { ...baseTokens },
      ltr: {},
      rtl: {},
      logical: {},
      physical: {}
    };

    // Generate logical tokens
    Object.entries(baseTokens).forEach(([key, value]) => {
      if (this.isDirectionalProperty(key)) {
        const logicalKey = this.convertToLogicalProperty(key);
        if (logicalKey) {
          tokens.logical[logicalKey] = value;
        }

        // Generate directional variants
        const ltrKey = this.generateDirectionalKey(key, 'ltr');
        const rtlKey = this.generateDirectionalKey(key, 'rtl');

        tokens.ltr[ltrKey] = this.convertValueForDirection(value, key, 'ltr');
        tokens.rtl[rtlKey] = this.convertValueForDirection(value, key, 'rtl');
      }

      // Generate physical tokens
      const physicalLTR = this.convertLogicalToPhysical({ [key]: value }, 'ltr');
      const physicalRTL = this.convertLogicalToPhysical({ [key]: value }, 'rtl');

      Object.entries(physicalLTR.convertedStyles).forEach(([physKey, physValue]) => {
        tokens.physical[`${physKey}-ltr`] = physValue;
      });

      Object.entries(physicalRTL.convertedStyles).forEach(([physKey, physValue]) => {
        tokens.physical[`${physKey}-rtl`] = physValue;
      });
    });

    return tokens;
  }

  /**
   * Watch for direction changes
   */
  watchDirectionChanges(
    element: HTMLElement,
    callback: DirectionChangeCallback
  ): () => void {
    this.directionChangeCallbacks.add(callback);

    const observer = new MutationObserver((mutations) => {
      mutations.forEach(mutation => {
        if (mutation.type === 'attributes') {
          const attributeName = mutation.attributeName;
          if (attributeName === 'dir' || attributeName === 'lang' || attributeName === 'style') {
            const newDirection = this.detectWritingDirection(element);
            if (newDirection.direction !== this.currentDirection) {
              this.currentDirection = newDirection.direction;
              this.currentWritingMode = newDirection.writingMode;
              callback(newDirection, mutation.target as HTMLElement);
            }
          }
        }
      });
    });

    observer.observe(element, {
      attributes: true,
      attributeFilter: ['dir', 'lang', 'style', 'class']
    });

    const observerId = `observer-${Date.now()}-${Math.random()}`;
    this.observers.set(observerId, observer);

    return () => {
      observer.disconnect();
      this.observers.delete(observerId);
      this.directionChangeCallbacks.delete(callback);
    };
  }

  /**
   * Get directional utilities
   */
  getDirectionalUtilities(): DirectionalUtilities {
    return {
      isRTL: () => this.currentDirection === 'rtl',
      isLTR: () => this.currentDirection === 'ltr',
      isVertical: () => this.currentWritingMode.includes('vertical'),
      isHorizontal: () => this.currentWritingMode.includes('horizontal'),
      getCurrentDirection: () => this.currentDirection,
      getCurrentWritingMode: () => this.currentWritingMode,
      flipDirection: (direction: WritingDirection) => direction === 'ltr' ? 'rtl' : 'ltr',
      getLogicalStart: () => this.currentDirection === 'rtl' ? 'right' : 'left',
      getLogicalEnd: () => this.currentDirection === 'rtl' ? 'left' : 'right',
      getPhysicalProperty: (logical: string) => this.getPhysicalPropertyName(logical),
      getLogicalProperty: (physical: string) => this.getLogicalPropertyName(physical)
    };
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Destroy the system
   */
  destroy(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers.clear();
    this.directionChangeCallbacks.clear();
    this.clearCache();
  }

  // Private methods

  private detectInitialDirection(): void {
    const directionInfo = this.detectWritingDirection();
    this.currentDirection = directionInfo.direction;
    this.currentWritingMode = directionInfo.writingMode;
  }

  private setupDirectionWatching(): void {
    if (typeof document === 'undefined') return;

    this.watchDirectionChanges(document.documentElement, (directionInfo) => {
      // Notify all callbacks about direction change
      this.directionChangeCallbacks.forEach(callback => {
        callback(directionInfo, document.documentElement);
      });
    });
  }

  private detectDirectionFromLanguage(lang: string): WritingDirection | null {
    if (!lang) return null;

    const rtlLanguages = [
      'ar', 'he', 'fa', 'ur', 'yi', 'ji', 'iw', 'ku', 'ps', 'sd'
    ];

    const langCode = lang.split('-')[0].toLowerCase();
    return rtlLanguages.includes(langCode) ? 'rtl' : 'ltr';
  }

  private detectDirectionFromCSS(element: HTMLElement): WritingDirection | null {
    const computedStyle = getComputedStyle(element);
    return computedStyle.direction as WritingDirection || null;
  }

  private detectDirectionFromContent(element: HTMLElement): WritingDirection | null {
    const text = element.textContent || '';
    if (text.length < 10) return null;

    // Simple RTL character detection
    const rtlChars = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    const rtlMatches = text.match(rtlChars);

    if (rtlMatches && rtlMatches.length > text.length * 0.3) {
      return 'rtl';
    }

    return 'ltr';
  }

  private calculateDetectionConfidence(sources: any): number {
    let confidence = 0;
    let sourceCount = 0;

    Object.values(sources).forEach(source => {
      if (source) {
        confidence += 1;
        sourceCount += 1;
      }
    });

    return sourceCount > 0 ? confidence / sourceCount : 0;
  }

  private convertLogicalProperty(
    property: string,
    value: string,
    direction: WritingDirection,
    writingMode: WritingMode
  ): PropertyMapping | null {
    const logicalMappings = this.getLogicalPropertyMappings(direction, writingMode);

    if (logicalMappings.has(property)) {
      const physicalProperty = logicalMappings.get(property)!;
      const convertedValue = this.convertValueForDirection(value, property, direction);

      return {
        logicalProperty: property,
        physicalProperty,
        originalValue: value,
        convertedValue,
        direction,
        writingMode,
        fallback: this.config.generateFallbacks ? {
          property: physicalProperty,
          value: convertedValue
        } : undefined
      };
    }

    return null;
  }

  private getLogicalPropertyMappings(
    direction: WritingDirection,
    writingMode: WritingMode
  ): Map<string, string> {
    const mappings = new Map<string, string>();

    if (writingMode.includes('horizontal')) {
      // Horizontal writing mode
      if (direction === 'ltr') {
        mappings.set('margin-inline-start', 'margin-left');
        mappings.set('margin-inline-end', 'margin-right');
        mappings.set('padding-inline-start', 'padding-left');
        mappings.set('padding-inline-end', 'padding-right');
        mappings.set('border-inline-start', 'border-left');
        mappings.set('border-inline-end', 'border-right');
        mappings.set('inset-inline-start', 'left');
        mappings.set('inset-inline-end', 'right');
      } else {
        mappings.set('margin-inline-start', 'margin-right');
        mappings.set('margin-inline-end', 'margin-left');
        mappings.set('padding-inline-start', 'padding-right');
        mappings.set('padding-inline-end', 'padding-left');
        mappings.set('border-inline-start', 'border-right');
        mappings.set('border-inline-end', 'border-left');
        mappings.set('inset-inline-start', 'right');
        mappings.set('inset-inline-end', 'left');
      }

      // Block direction (same for both LTR and RTL in horizontal mode)
      mappings.set('margin-block-start', 'margin-top');
      mappings.set('margin-block-end', 'margin-bottom');
      mappings.set('padding-block-start', 'padding-top');
      mappings.set('padding-block-end', 'padding-bottom');
      mappings.set('border-block-start', 'border-top');
      mappings.set('border-block-end', 'border-bottom');
      mappings.set('inset-block-start', 'top');
      mappings.set('inset-block-end', 'bottom');
    }

    // Add size mappings
    mappings.set('inline-size', 'width');
    mappings.set('block-size', 'height');
    mappings.set('min-inline-size', 'min-width');
    mappings.set('min-block-size', 'min-height');
    mappings.set('max-inline-size', 'max-width');
    mappings.set('max-block-size', 'max-height');

    return mappings;
  }

  private convertValueForDirection(
    value: string,
    property: string,
    direction: WritingDirection
  ): string {
    // Handle directional values like "start" and "end"
    if (value.includes('start') || value.includes('end')) {
      if (direction === 'rtl') {
        return value
          .replace(/\bstart\b/g, 'temp-end')
          .replace(/\bend\b/g, 'start')
          .replace(/\btemp-end\b/g, 'end');
      }
    }

    // Handle transform values
    if (property.includes('transform') && direction === 'rtl') {
      return this.flipTransformValue(value);
    }

    return value;
  }

  private flipTransformValue(value: string): string {
    // Flip translateX values
    return value.replace(/translateX\(([^)]+)\)/g, (match, translateValue) => {
      if (translateValue.includes('calc(')) {
        return `translateX(calc(-1 * (${translateValue.replace('calc(', '').replace(')', '')})))`;
      }

      const numericValue = parseFloat(translateValue);
      if (!isNaN(numericValue)) {
        const unit = translateValue.replace(numericValue.toString(), '');
        return `translateX(${-numericValue}${unit})`;
      }

      return match;
    });
  }

  private generateBaseCSS(
    selector: string,
    styles: Record<string, string>,
    conversion: PhysicalStyleConversion
  ): string {
    let css = `${selector} {\n`;

    Object.entries(conversion.convertedStyles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    css += `}`;
    return css;
  }

  private generateDirectionSpecificCSS(
    selector: string,
    conversion: PhysicalStyleConversion,
    direction: WritingDirection
  ): string {
    const dirSelector = `[dir="${direction}"] ${selector}, ${selector}[dir="${direction}"]`;

    let css = `${dirSelector} {\n`;

    Object.entries(conversion.convertedStyles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    css += `}`;
    return css;
  }

  private generateFallbackCSS(
    selector: string,
    ltrConversion: PhysicalStyleConversion,
    rtlConversion: PhysicalStyleConversion
  ): string {
    if (!this.config.generateFallbacks) return '';

    let css = `/* Fallback for browsers without logical properties support */\n`;

    // LTR fallback
    css += `${selector} {\n`;
    Object.entries(ltrConversion.fallbackStyles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });
    css += `}\n\n`;

    // RTL fallback
    css += `[dir="rtl"] ${selector} {\n`;
    Object.entries(rtlConversion.fallbackStyles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });
    css += `}`;

    return css;
  }

  private combineDirectionalCSS(css: DirectionalCSS, options: DirectionalCSSOptions): string {
    let combined = '';

    if (options.includeFallback !== false && css.fallback) {
      combined += css.fallback + '\n\n';
    }

    if (options.includeBase !== false) {
      combined += css.base + '\n\n';
    }

    if (options.includeLTR !== false) {
      combined += css.ltr + '\n\n';
    }

    if (options.includeRTL !== false) {
      combined += css.rtl;
    }

    return combined;
  }

  private isDirectionalProperty(property: string): boolean {
    const directionalProperties = [
      'margin', 'padding', 'border', 'left', 'right', 'text-align',
      'float', 'clear', 'transform', 'background-position'
    ];

    return directionalProperties.some(prop => property.includes(prop));
  }

  private convertToLogicalProperty(property: string): string | null {
    const physicalToLogical: Record<string, string> = {
      'margin-left': 'margin-inline-start',
      'margin-right': 'margin-inline-end',
      'padding-left': 'padding-inline-start',
      'padding-right': 'padding-inline-end',
      'border-left': 'border-inline-start',
      'border-right': 'border-inline-end',
      'left': 'inset-inline-start',
      'right': 'inset-inline-end',
      'width': 'inline-size',
      'height': 'block-size'
    };

    return physicalToLogical[property] || null;
  }

  private generateDirectionalKey(key: string, direction: WritingDirection): string {
    return `${key}-${direction}`;
  }

  private getPhysicalPropertyName(logical: string): string {
    const mappings = this.getLogicalPropertyMappings(this.currentDirection, this.currentWritingMode);
    return mappings.get(logical) || logical;
  }

  private getLogicalPropertyName(physical: string): string {
    const mappings = this.getLogicalPropertyMappings(this.currentDirection, this.currentWritingMode);

    for (const [logical, phys] of mappings.entries()) {
      if (phys === physical) {
        return logical;
      }
    }

    return physical;
  }
}

// Supporting interfaces and types
interface RTLLTRConfig {
  autoDetect?: boolean;
  watchChanges?: boolean;
  generateFallbacks?: boolean;
  cacheResults?: boolean;
}

interface DirectionalTokens {
  base: Record<string, string>;
  ltr: Record<string, string>;
  rtl: Record<string, string>;
  logical: Record<string, string>;
  physical: Record<string, string>;
}

interface WritingDirectionInfo {
  direction: WritingDirection;
  writingMode: WritingMode;
  isRTL: boolean;
  isVertical: boolean;
  sources: {
    html?: WritingDirection;
    css?: WritingDirection;
    language?: WritingDirection;
    content?: WritingDirection;
    computed?: WritingDirection;
  };
  confidence: number;
}

interface PhysicalStyleConversion {
  originalStyles: Record<string, string>;
  convertedStyles: Record<string, string>;
  fallbackStyles: Record<string, string>;
  mappings: PropertyMapping[];
  direction: WritingDirection;
  writingMode: WritingMode;
}

interface PropertyMapping {
  logicalProperty: string;
  physicalProperty: string;
  originalValue: string;
  convertedValue: string;
  direction: WritingDirection;
  writingMode: WritingMode;
  fallback?: {
    property: string;
    value: string;
  };
}

interface DirectionalCSS {
  base: string;
  ltr: string;
  rtl: string;
  fallback: string;
  combined: string;
}

interface DirectionalCSSOptions {
  includeBase?: boolean;
  includeLTR?: boolean;
  includeRTL?: boolean;
  includeFallback?: boolean;
}

interface DirectionalTokenOptions {
  generateLogical?: boolean;
  generatePhysical?: boolean;
  includeVariants?: boolean;
}

interface DirectionalStyles {
  conversion: PhysicalStyleConversion;
  timestamp: number;
}

interface DirectionalUtilities {
  isRTL: () => boolean;
  isLTR: () => boolean;
  isVertical: () => boolean;
  isHorizontal: () => boolean;
  getCurrentDirection: () => WritingDirection;
  getCurrentWritingMode: () => WritingMode;
  flipDirection: (direction: WritingDirection) => WritingDirection;
  getLogicalStart: () => string;
  getLogicalEnd: () => string;
  getPhysicalProperty: (logical: string) => string;
  getLogicalProperty: (physical: string) => string;
}

type WritingDirection = 'ltr' | 'rtl';
type WritingMode = 'horizontal-tb' | 'vertical-rl' | 'vertical-lr';
type DirectionChangeCallback = (directionInfo: WritingDirectionInfo, element: HTMLElement) => void;

// Utility functions
export function createRTLLTRSystem(
  support: EnhancedModernCSSSupport,
  config?: Partial<RTLLTRConfig>
): RTLLTRDetectionSystem {
  return new RTLLTRDetectionSystem(support, config);
}

export function detectDirection(element?: HTMLElement): WritingDirectionInfo {
  const defaultSupport: EnhancedModernCSSSupport = {
    containerQueries: false,
    cssLayers: false,
    logicalProperties: true,
    colorFunctions: false,
    customProperties: false,
    styleContainerQueries: false,
    namedContainers: false,
    cssLayerInheritance: false,
    logicalPropertiesComplete: true,
    colorFunctionsAdvanced: false,
    subgrid: false,
    containerAwareGrids: false
  };
  const system = new RTLLTRDetectionSystem(defaultSupport);
  return system.detectWritingDirection(element);
}

export function convertToPhysical(
  styles: Record<string, string>,
  direction: WritingDirection = 'ltr'
): Record<string, string> {
  const defaultSupport: EnhancedModernCSSSupport = {
    containerQueries: false,
    cssLayers: false,
    logicalProperties: true,
    colorFunctions: false,
    customProperties: false,
    styleContainerQueries: false,
    namedContainers: false,
    cssLayerInheritance: false,
    logicalPropertiesComplete: true,
    colorFunctionsAdvanced: false,
    subgrid: false,
    containerAwareGrids: false
  };
  const system = new RTLLTRDetectionSystem(defaultSupport);
  const conversion = system.convertLogicalToPhysical(styles, direction);
  return conversion.convertedStyles;
}
