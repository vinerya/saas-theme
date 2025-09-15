import type {
  EnhancedModernCSSSupport,
  WritingModeConfig,
  InternationalTypographyTokens
} from './types';
import { RTLLTRDetectionSystem } from './rtl-ltr-detection';
import { AutomaticFallbackGenerator } from './automatic-fallback-generation';

/**
 * Writing Mode Utilities
 * Provides comprehensive utilities for handling different writing modes,
 * including vertical text, international typography, and layout adaptations.
 */
export class WritingModeUtilities {
  private support: EnhancedModernCSSSupport;
  private rtlSystem: RTLLTRDetectionSystem;
  private fallbackGenerator: AutomaticFallbackGenerator;
  private config: WritingModeConfig;
  private cache: Map<string, WritingModeResult> = new Map();

  constructor(support: EnhancedModernCSSSupport, config: WritingModeConfig) {
    this.support = support;
    this.rtlSystem = new RTLLTRDetectionSystem(support);
    this.fallbackGenerator = new AutomaticFallbackGenerator(support);
    this.config = config;
  }

  /**
   * Detect and analyze writing mode
   */
  analyzeWritingMode(element?: HTMLElement): WritingModeAnalysis {
    const target = element || document.documentElement;
    const computedStyle = getComputedStyle(target);

    const analysis: WritingModeAnalysis = {
      writingMode: computedStyle.writingMode as WritingMode,
      direction: computedStyle.direction as TextDirection,
      textOrientation: computedStyle.textOrientation as TextOrientation,
      isVertical: this.isVerticalWritingMode(computedStyle.writingMode),
      isRTL: computedStyle.direction === 'rtl',
      blockAxis: this.getBlockAxis(computedStyle.writingMode),
      inlineAxis: this.getInlineAxis(computedStyle.writingMode),
      logicalProperties: this.getLogicalPropertyMappings(computedStyle.writingMode, computedStyle.direction),
      recommendations: []
    };

    // Add recommendations based on analysis
    analysis.recommendations = this.generateWritingModeRecommendations(analysis);

    return analysis;
  }

  /**
   * Generate writing mode specific CSS
   */
  generateWritingModeCSS(
    selector: string,
    styles: Record<string, string>,
    options: WritingModeOptions = {}
  ): WritingModeCSS {
    const cacheKey = `${selector}-${JSON.stringify(styles)}-${JSON.stringify(options)}`;

    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.css;
    }

    const css: WritingModeCSS = {
      horizontal: this.generateHorizontalCSS(selector, styles, options),
      vertical: this.generateVerticalCSS(selector, styles, options),
      mixed: this.generateMixedWritingModeCSS(selector, styles, options),
      fallbacks: this.generateWritingModeFallbacks(selector, styles, options),
      combined: ''
    };

    // Generate combined CSS
    css.combined = this.combineWritingModeCSS(css, options);

    // Cache result
    this.cache.set(cacheKey, {
      css,
      timestamp: Date.now()
    });

    return css;
  }

  /**
   * Create international typography tokens
   */
  createInternationalTypography(
    baseTokens: Record<string, any>,
    locales: string[]
  ): InternationalTypographyTokens {
    const typography: InternationalTypographyTokens = {
      locales: {},
      fallbackChains: {}
    };

    locales.forEach(locale => {
      const localeInfo = this.getLocaleInfo(locale);

      typography.locales[locale] = {
        fontFamily: this.generateLocaleFontStack(locale, baseTokens.fontFamily),
        fontSize: this.adaptFontSizesForLocale(locale, baseTokens.fontSize),
        lineHeight: this.adaptLineHeightForLocale(locale, baseTokens.lineHeight),
        letterSpacing: this.getLocaleLetterSpacing(locale),
        wordSpacing: this.getLocaleWordSpacing(locale),
        textAlign: this.getLocaleTextAlign(locale),
        writingMode: localeInfo.writingMode as WritingMode
      };

      // Generate fallback chains for different scripts
      const script = this.getScriptForLocale(locale);
      if (!typography.fallbackChains[script]) {
        typography.fallbackChains[script] = this.generateFallbackChain(script);
      }
    });

    return typography;
  }

  /**
   * Adapt layout for writing mode
   */
  adaptLayoutForWritingMode(
    layout: LayoutDefinition,
    writingMode: WritingMode
  ): AdaptedLayout {
    const adapted: AdaptedLayout = {
      original: layout,
      adapted: { ...layout },
      transformations: [],
      writingMode
    };

    // Transform dimensions
    if (this.isVerticalWritingMode(writingMode)) {
      adapted.transformations.push({
        type: 'dimension-swap',
        description: 'Swap width/height for vertical writing mode'
      });

      // Swap width and height properties
      if (layout.width && layout.height) {
        adapted.adapted.width = layout.height;
        adapted.adapted.height = layout.width;
      }

      // Transform grid layouts
      if (layout.gridTemplateColumns && layout.gridTemplateRows) {
        adapted.adapted.gridTemplateColumns = layout.gridTemplateRows;
        adapted.adapted.gridTemplateRows = layout.gridTemplateColumns;
      }
    }

    // Transform text alignment
    if (layout.textAlign) {
      const adaptedAlign = this.adaptTextAlignForWritingMode(layout.textAlign, writingMode);
      if (adaptedAlign !== layout.textAlign) {
        adapted.adapted.textAlign = adaptedAlign;
        adapted.transformations.push({
          type: 'text-align-adaptation',
          description: `Adapted text alignment from ${layout.textAlign} to ${adaptedAlign}`
        });
      }
    }

    // Transform margins and padding
    const logicalProperties = this.convertToLogicalProperties(layout, writingMode);
    Object.assign(adapted.adapted, logicalProperties.converted);
    adapted.transformations.push(...logicalProperties.transformations);

    return adapted;
  }

  /**
   * Generate responsive writing mode patterns
   */
  generateResponsiveWritingModePatterns(
    basePattern: ResponsivePattern,
    supportedModes: WritingMode[]
  ): ResponsiveWritingModePatterns {
    const patterns: ResponsiveWritingModePatterns = {
      base: basePattern,
      modes: new Map(),
      mediaQueries: [],
      containerQueries: []
    };

    supportedModes.forEach(mode => {
      const adaptedPattern = this.adaptPatternForWritingMode(basePattern, mode);
      patterns.modes.set(mode, adaptedPattern);

      // Generate media queries for writing mode detection
      patterns.mediaQueries.push({
        condition: `(writing-mode: ${mode})`,
        styles: adaptedPattern.styles
      });

      // Generate container queries if supported
      if (this.support.containerQueries) {
        patterns.containerQueries.push({
          condition: `writing-mode(${mode})`,
          styles: adaptedPattern.styles
        });
      }
    });

    return patterns;
  }

  /**
   * Validate writing mode compatibility
   */
  validateWritingModeCompatibility(
    styles: Record<string, string>,
    targetModes: WritingMode[]
  ): WritingModeCompatibilityReport {
    const report: WritingModeCompatibilityReport = {
      compatible: true,
      issues: [],
      warnings: [],
      recommendations: [],
      modeSupport: new Map()
    };

    targetModes.forEach(mode => {
      const compatibility = this.checkWritingModeCompatibility(styles, mode);
      report.modeSupport.set(mode, compatibility);

      if (!compatibility.fullySupported) {
        report.compatible = false;

        compatibility.issues.forEach(issue => {
          report.issues.push({
            writingMode: mode,
            property: issue.property,
            issue: issue.description,
            severity: issue.severity,
            suggestion: issue.suggestion
          });
        });

        compatibility.warnings.forEach(warning => {
          report.warnings.push({
            writingMode: mode,
            property: warning.property,
            warning: warning.description,
            severity: warning.severity
          });
        });
      }
    });

    // Generate overall recommendations
    report.recommendations = this.generateCompatibilityRecommendations(report);

    return report;
  }

  /**
   * Create writing mode feature detection
   */
  createWritingModeFeatureDetection(): WritingModeFeatureDetection {
    return {
      css: this.generateFeatureDetectionCSS(),
      javascript: this.generateFeatureDetectionJS(),
      polyfills: this.getWritingModePolyfills(),
      fallbacks: this.getWritingModeFallbacks()
    };
  }

  /**
   * Get writing mode utilities
   */
  getWritingModeUtilities(): WritingModeUtilityFunctions {
    return {
      isVertical: (mode: WritingMode) => this.isVerticalWritingMode(mode),
      isHorizontal: (mode: WritingMode) => !this.isVerticalWritingMode(mode),
      getBlockAxis: (mode: WritingMode) => this.getBlockAxis(mode),
      getInlineAxis: (mode: WritingMode) => this.getInlineAxis(mode),
      swapDimensions: (styles: Record<string, string>) => this.swapDimensions(styles),
      convertToLogical: (styles: Record<string, string>, mode: WritingMode) =>
        this.convertToLogicalProperties(styles, mode),
      adaptForMode: (layout: LayoutDefinition, mode: WritingMode) =>
        this.adaptLayoutForWritingMode(layout, mode),
      detectMode: (element?: HTMLElement) => this.analyzeWritingMode(element),
      generateCSS: (selector: string, styles: Record<string, string>, options?: WritingModeOptions) =>
        this.generateWritingModeCSS(selector, styles, options)
    };
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private methods

  private isVerticalWritingMode(writingMode: string): boolean {
    return writingMode.includes('vertical');
  }

  private getBlockAxis(writingMode: string): Axis {
    if (writingMode.includes('vertical')) {
      return writingMode.includes('lr') ? 'horizontal-lr' : 'horizontal-rl';
    }
    return 'vertical';
  }

  private getInlineAxis(writingMode: string): Axis {
    if (writingMode.includes('vertical')) {
      return 'vertical';
    }
    return writingMode.includes('rtl') ? 'horizontal-rl' : 'horizontal-lr';
  }

  private getLogicalPropertyMappings(
    writingMode: string,
    direction: string
  ): LogicalPropertyMappings {
    const mappings: LogicalPropertyMappings = {
      inlineStart: 'left',
      inlineEnd: 'right',
      blockStart: 'top',
      blockEnd: 'bottom'
    };

    if (this.isVerticalWritingMode(writingMode)) {
      if (writingMode.includes('lr')) {
        mappings.inlineStart = 'top';
        mappings.inlineEnd = 'bottom';
        mappings.blockStart = 'left';
        mappings.blockEnd = 'right';
      } else {
        mappings.inlineStart = 'top';
        mappings.inlineEnd = 'bottom';
        mappings.blockStart = 'right';
        mappings.blockEnd = 'left';
      }
    } else if (direction === 'rtl') {
      mappings.inlineStart = 'right';
      mappings.inlineEnd = 'left';
    }

    return mappings;
  }

  private generateWritingModeRecommendations(analysis: WritingModeAnalysis): string[] {
    const recommendations: string[] = [];

    if (analysis.isVertical && !this.support.logicalProperties) {
      recommendations.push('Consider using logical properties for better vertical text support');
    }

    if (analysis.isRTL && !analysis.logicalProperties) {
      recommendations.push('Use logical properties for proper RTL text support');
    }

    if (analysis.writingMode !== 'horizontal-tb' && analysis.textOrientation === 'mixed') {
      recommendations.push('Consider setting text-orientation for better readability');
    }

    return recommendations;
  }

  private generateHorizontalCSS(
    selector: string,
    styles: Record<string, string>,
    options: WritingModeOptions
  ): string {
    let css = `/* Horizontal writing mode styles */\n`;
    css += `${selector} {\n`;
    css += `  writing-mode: horizontal-tb;\n`;

    Object.entries(styles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    css += `}`;
    return css;
  }

  private generateVerticalCSS(
    selector: string,
    styles: Record<string, string>,
    options: WritingModeOptions
  ): string {
    let css = `/* Vertical writing mode styles */\n`;

    const verticalModes = ['vertical-rl', 'vertical-lr'];

    verticalModes.forEach(mode => {
      css += `${selector}[data-writing-mode="${mode}"] {\n`;
      css += `  writing-mode: ${mode};\n`;

      // Adapt styles for vertical mode
      const adaptedStyles = this.adaptStylesForVerticalMode(styles, mode);
      Object.entries(adaptedStyles).forEach(([property, value]) => {
        css += `  ${property}: ${value};\n`;
      });

      css += `}\n\n`;
    });

    return css;
  }

  private generateMixedWritingModeCSS(
    selector: string,
    styles: Record<string, string>,
    options: WritingModeOptions
  ): string {
    let css = `/* Mixed writing mode styles */\n`;

    // Generate styles that work across different writing modes
    css += `${selector} {\n`;

    const logicalStyles = this.convertToLogicalProperties(styles, 'horizontal-tb');
    Object.entries(logicalStyles.converted).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    css += `}`;
    return css;
  }

  private generateWritingModeFallbacks(
    selector: string,
    styles: Record<string, string>,
    options: WritingModeOptions
  ): string {
    const fallbacks = this.fallbackGenerator.generateFallbacks(styles);
    return this.fallbackGenerator.generateProgressiveCSS(selector, styles).combined;
  }

  private combineWritingModeCSS(css: WritingModeCSS, options: WritingModeOptions): string {
    let combined = '';

    if (options.includeHorizontal !== false) {
      combined += css.horizontal + '\n\n';
    }

    if (options.includeVertical !== false) {
      combined += css.vertical + '\n\n';
    }

    if (options.includeMixed !== false) {
      combined += css.mixed + '\n\n';
    }

    if (options.includeFallbacks !== false) {
      combined += css.fallbacks;
    }

    return combined;
  }

  private getLocaleInfo(locale: string): LocaleInfo {
    const localeMap: Record<string, LocaleInfo> = {
      'ja': { writingMode: 'vertical-rl', direction: 'ltr', script: 'japanese' },
      'zh': { writingMode: 'vertical-rl', direction: 'ltr', script: 'chinese' },
      'ko': { writingMode: 'vertical-rl', direction: 'ltr', script: 'korean' },
      'ar': { writingMode: 'horizontal-tb', direction: 'rtl', script: 'arabic' },
      'he': { writingMode: 'horizontal-tb', direction: 'rtl', script: 'hebrew' },
      'fa': { writingMode: 'horizontal-tb', direction: 'rtl', script: 'persian' }
    };

    const baseLocale = locale.split('-')[0];
    return localeMap[baseLocale] || { writingMode: 'horizontal-tb', direction: 'ltr', script: 'latin' };
  }

  private generateLocaleFontStack(locale: string, baseFonts: string[]): string[] {
    const localeInfo = this.getLocaleInfo(locale);
    const scriptFonts = this.getScriptFonts(localeInfo.script);

    return [...scriptFonts, ...baseFonts];
  }

  private getScriptFonts(script: string): string[] {
    const scriptFontMap: Record<string, string[]> = {
      'japanese': ['Noto Sans JP', 'Hiragino Sans', 'Yu Gothic', 'Meiryo'],
      'chinese': ['Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'SimHei'],
      'korean': ['Noto Sans KR', 'Malgun Gothic', 'Apple SD Gothic Neo'],
      'arabic': ['Noto Sans Arabic', 'Tahoma', 'Arial Unicode MS'],
      'hebrew': ['Noto Sans Hebrew', 'David', 'Arial Hebrew'],
      'latin': ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI']
    };

    return scriptFontMap[script] || scriptFontMap['latin'];
  }

  private adaptFontSizesForLocale(locale: string, baseSizes: Record<string, string>): Record<string, string> {
    const localeInfo = this.getLocaleInfo(locale);
    const adapted: Record<string, string> = { ...baseSizes };

    // Adjust font sizes for different scripts
    if (localeInfo.script === 'japanese' || localeInfo.script === 'chinese') {
      Object.keys(adapted).forEach(key => {
        const size = parseFloat(adapted[key]);
        adapted[key] = `${size * 1.1}${adapted[key].replace(/[\d.]+/, '')}`;
      });
    }

    return adapted;
  }

  private adaptLineHeightForLocale(locale: string, baseLineHeight: Record<string, number>): Record<string, number> {
    const localeInfo = this.getLocaleInfo(locale);
    const adapted: Record<string, number> = { ...baseLineHeight };

    // Adjust line height for different scripts
    if (localeInfo.script === 'arabic' || localeInfo.script === 'hebrew') {
      Object.keys(adapted).forEach(key => {
        adapted[key] = adapted[key] * 1.2;
      });
    }

    return adapted;
  }

  private getLocaleLetterSpacing(locale: string): Record<string, string> {
    const localeInfo = this.getLocaleInfo(locale);

    if (localeInfo.script === 'japanese' || localeInfo.script === 'chinese') {
      return { normal: '0.05em', wide: '0.1em' };
    }

    return { normal: '0em', wide: '0.05em' };
  }

  private getLocaleWordSpacing(locale: string): Record<string, string> {
    const localeInfo = this.getLocaleInfo(locale);

    if (localeInfo.script === 'arabic') {
      return { normal: '0.2em', wide: '0.4em' };
    }

    return { normal: '0em', wide: '0.2em' };
  }

  private getLocaleTextAlign(locale: string): 'start' | 'end' | 'left' | 'right' | 'center' {
    const localeInfo = this.getLocaleInfo(locale);
    return localeInfo.direction === 'rtl' ? 'start' : 'start';
  }

  private getScriptForLocale(locale: string): string {
    return this.getLocaleInfo(locale).script;
  }

  private generateFallbackChain(script: string): string[] {
    const fallbackChains: Record<string, string[]> = {
      'japanese': ['Hiragino Sans', 'Yu Gothic', 'Meiryo', 'sans-serif'],
      'chinese': ['PingFang SC', 'Microsoft YaHei', 'SimHei', 'sans-serif'],
      'korean': ['Malgun Gothic', 'Apple SD Gothic Neo', 'sans-serif'],
      'arabic': ['Tahoma', 'Arial Unicode MS', 'sans-serif'],
      'hebrew': ['David', 'Arial Hebrew', 'sans-serif'],
      'latin': ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif']
    };

    return fallbackChains[script] || fallbackChains['latin'];
  }

  private adaptTextAlignForWritingMode(textAlign: string, writingMode: WritingMode): string {
    if (this.isVerticalWritingMode(writingMode)) {
      const alignMap: Record<string, string> = {
        'left': 'start',
        'right': 'end',
        'center': 'center',
        'justify': 'justify'
      };
      return alignMap[textAlign] || textAlign;
    }

    return textAlign;
  }

  private convertToLogicalProperties(
    styles: Record<string, string> | LayoutDefinition,
    writingMode: WritingMode
  ): LogicalConversionResult {
    const converted: Record<string, string> = {};
    const transformations: LayoutTransformation[] = [];

    Object.entries(styles).forEach(([property, value]) => {
      const logicalProperty = this.getLogicalPropertyEquivalent(property, writingMode);
      if (logicalProperty && logicalProperty !== property) {
        converted[logicalProperty] = value;
        transformations.push({
          type: 'logical-property-conversion',
          description: `Converted ${property} to ${logicalProperty}`
        });
      } else {
        converted[property] = value;
      }
    });

    return { converted, transformations };
  }

  private getLogicalPropertyEquivalent(property: string, writingMode: WritingMode): string {
    const mappings = this.getLogicalPropertyMappings(writingMode, 'ltr');

    const propertyMap: Record<string, string> = {
      'margin-left': `margin-${mappings.inlineStart}`,
      'margin-right': `margin-${mappings.inlineEnd}`,
      'margin-top': `margin-${mappings.blockStart}`,
      'margin-bottom': `margin-${mappings.blockEnd}`,
      'padding-left': `padding-${mappings.inlineStart}`,
      'padding-right': `padding-${mappings.inlineEnd}`,
      'padding-top': `padding-${mappings.blockStart}`,
      'padding-bottom': `padding-${mappings.blockEnd}`,
      'width': 'inline-size',
      'height': 'block-size'
    };

    return propertyMap[property] || property;
  }

  private adaptPatternForWritingMode(
    pattern: ResponsivePattern,
    mode: WritingMode
  ): ResponsivePattern {
    const adapted: ResponsivePattern = {
      ...pattern,
      styles: {}
    };

    const conversion = this.convertToLogicalProperties(pattern.styles, mode);
    adapted.styles = conversion.converted;

    return adapted;
  }

  private adaptStylesForVerticalMode(
    styles: Record<string, string>,
    mode: WritingMode
  ): Record<string, string> {
    const adapted: Record<string, string> = { ...styles };

    // Swap width and height if present
    if (styles.width && styles.height) {
      adapted.width = styles.height;
      adapted.height = styles.width;
    }

    // Convert to logical properties
    const conversion = this.convertToLogicalProperties(styles, mode);
    Object.assign(adapted, conversion.converted);

    return adapted;
  }

  private swapDimensions(styles: Record<string, string>): Record<string, string> {
    const swapped = { ...styles };

    if (styles.width && styles.height) {
      swapped.width = styles.height;
      swapped.height = styles.width;
    }

    if (styles.minWidth && styles.minHeight) {
      swapped.minWidth = styles.minHeight;
      swapped.minHeight = styles.minWidth;
    }

    if (styles.maxWidth && styles.maxHeight) {
      swapped.maxWidth = styles.maxHeight;
      swapped.maxHeight = styles.maxWidth;
    }

    return swapped;
  }

  private checkWritingModeCompatibility(
    styles: Record<string, string>,
    mode: WritingMode
  ): WritingModeCompatibility {
    const compatibility: WritingModeCompatibility = {
      fullySupported: true,
      issues: [],
      warnings: [],
      adaptations: []
    };

    Object.entries(styles).forEach(([property, value]) => {
      if (this.isVerticalWritingMode(mode) && this.isHorizontalOnlyProperty(property)) {
        compatibility.fullySupported = false;
        compatibility.issues.push({
          property,
          description: `Property ${property} may not work correctly in vertical writing mode`,
          severity: 'medium',
          suggestion: `Consider using logical property equivalent`
        });
      }
    });

    return compatibility;
  }

  private isHorizontalOnlyProperty(property: string): boolean {
    const horizontalOnlyProperties = [
      'text-align-last', 'text-justify', 'word-break'
    ];

    return horizontalOnlyProperties.includes(property);
  }

  private generateCompatibilityRecommendations(
    report: WritingModeCompatibilityReport
  ): WritingModeRecommendation[] {
    const recommendations: WritingModeRecommendation[] = [];

    if (report.issues.length > 0) {
      recommendations.push({
        type: 'use-logical-properties',
        priority: 'high',
        description: 'Use logical properties for better writing mode compatibility',
        affectedProperties: report.issues.map(issue => issue.property)
      });
    }

    return recommendations;
  }

  private generateFeatureDetectionCSS(): string {
    return `
      @supports (writing-mode: vertical-rl) {
        .vertical-text {
          writing-mode: vertical-rl;
        }
      }

      @supports not (writing-mode: vertical-rl) {
        .vertical-text {
          transform: rotate(90deg);
          transform-origin: center;
        }
      }
    `;
  }

  private generateFeatureDetectionJS(): string {
    return `
      function detectWritingModeSupport() {
        const testElement = document.createElement('div');
        testElement.style.writingMode = 'vertical-rl';
        return testElement.style.writingMode === 'vertical-rl';
      }

      function applyWritingModeFallback() {
        if (!detectWritingModeSupport()) {
          document.documentElement.classList.add('no-writing-mode');
        }
      }
    `;
  }

  private getWritingModePolyfills(): WritingModePolyfill[] {
    return [
      {
        name: 'writing-mode-polyfill',
        url: 'https://cdn.jsdelivr.net/npm/writing-mode-polyfill@1.0.0/dist/writing-mode.min.js',
        features: ['vertical-rl', 'vertical-lr'],
        fallback: 'transform-based rotation'
      }
    ];
  }

  private getWritingModeFallbacks(): WritingModeFallback[] {
    return [
      {
        writingMode: 'vertical-rl',
        fallback: 'transform: rotate(90deg)',
        description: 'Rotate text 90 degrees for vertical appearance'
      },
      {
        writingMode: 'vertical-lr',
        fallback: 'transform: rotate(-90deg)',
        description: 'Rotate text -90 degrees for vertical appearance'
      }
    ];
  }
}

// Supporting interfaces and types
interface WritingModeOptions {
  includeHorizontal?: boolean;
  includeVertical?: boolean;
  includeMixed?: boolean;
  includeFallbacks?: boolean;
  generateLogicalProperties?: boolean;
}

interface WritingModeAnalysis {
  writingMode: WritingMode;
  direction: TextDirection;
  textOrientation: TextOrientation;
  isVertical: boolean;
  isRTL: boolean;
  blockAxis: Axis;
  inlineAxis: Axis;
  logicalProperties: LogicalPropertyMappings;
  recommendations: string[];
}

interface WritingModeCSS {
  horizontal: string;
  vertical: string;
  mixed: string;
  fallbacks: string;
  combined: string;
}

interface LayoutDefinition {
  width?: string;
  height?: string;
  margin?: string;
  padding?: string;
  textAlign?: string;
  gridTemplateColumns?: string;
  gridTemplateRows?: string;
  [key: string]: any;
}

interface AdaptedLayout {
  original: LayoutDefinition;
  adapted: LayoutDefinition;
  transformations: LayoutTransformation[];
  writingMode: WritingMode;
}

interface LayoutTransformation {
  type: string;
  description: string;
}

interface ResponsivePattern {
  name: string;
  styles: Record<string, string>;
  breakpoints?: Record<string, string>;
}

interface ResponsiveWritingModePatterns {
  base: ResponsivePattern;
  modes: Map<WritingMode, ResponsivePattern>;
  mediaQueries: MediaQueryRule[];
  containerQueries: ContainerQueryRule[];
}

interface MediaQueryRule {
  condition: string;
  styles: Record<string, string>;
}

interface ContainerQueryRule {
  condition: string;
  styles: Record<string, string>;
}

interface WritingModeCompatibilityReport {
  compatible: boolean;
  issues: WritingModeIssue[];
  warnings: WritingModeWarning[];
  recommendations: WritingModeRecommendation[];
  modeSupport: Map<WritingMode, WritingModeCompatibility>;
}

interface WritingModeIssue {
  writingMode: WritingMode;
  property: string;
  issue: string;
  severity: 'low' | 'medium' | 'high';
  suggestion: string;
}

interface WritingModeWarning {
  writingMode: WritingMode;
  property: string;
  warning: string;
  severity: 'low' | 'medium' | 'high';
}

interface WritingModeRecommendation {
  type: string;
  priority: 'low' | 'medium' | 'high';
  description: string;
  affectedProperties: string[];
}

interface WritingModeCompatibility {
  fullySupported: boolean;
  issues: WritingModeCompatibilityIssue[];
  warnings: WritingModeCompatibilityWarning[];
  adaptations: string[];
}

interface WritingModeCompatibilityIssue {
  property: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  suggestion: string;
}

interface WritingModeCompatibilityWarning {
  property: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
}

interface WritingModeFeatureDetection {
  css: string;
  javascript: string;
  polyfills: WritingModePolyfill[];
  fallbacks: WritingModeFallback[];
}

interface WritingModePolyfill {
  name: string;
  url: string;
  features: string[];
  fallback: string;
}

interface WritingModeFallback {
  writingMode: string;
  fallback: string;
  description: string;
}

interface WritingModeUtilityFunctions {
  isVertical: (mode: WritingMode) => boolean;
  isHorizontal: (mode: WritingMode) => boolean;
  getBlockAxis: (mode: WritingMode) => Axis;
  getInlineAxis: (mode: WritingMode) => Axis;
  swapDimensions: (styles: Record<string, string>) => Record<string, string>;
  convertToLogical: (styles: Record<string, string>, mode: WritingMode) => LogicalConversionResult;
  adaptForMode: (layout: LayoutDefinition, mode: WritingMode) => AdaptedLayout;
  detectMode: (element?: HTMLElement) => WritingModeAnalysis;
  generateCSS: (selector: string, styles: Record<string, string>, options?: WritingModeOptions) => WritingModeCSS;
}

interface WritingModeResult {
  css: WritingModeCSS;
  timestamp: number;
}

interface LogicalPropertyMappings {
  inlineStart: string;
  inlineEnd: string;
  blockStart: string;
  blockEnd: string;
}

interface LogicalConversionResult {
  converted: Record<string, string>;
  transformations: LayoutTransformation[];
}

interface LocaleInfo {
  writingMode: string;
  direction: string;
  script: string;
}

// Type aliases
type WritingMode = 'horizontal-tb' | 'vertical-rl' | 'vertical-lr';
type TextDirection = 'ltr' | 'rtl';
type TextOrientation = 'mixed' | 'upright' | 'sideways';
type Axis = 'horizontal-lr' | 'horizontal-rl' | 'vertical';

// Utility functions
export function createWritingModeUtilities(
  support: EnhancedModernCSSSupport,
  config: WritingModeConfig
): WritingModeUtilities {
  return new WritingModeUtilities(support, config);
}

export function analyzeWritingMode(element?: HTMLElement): WritingModeAnalysis {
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

  const defaultConfig: WritingModeConfig = {
    detection: {
      automatic: true,
      fallbackMode: 'ltr',
      localeMapping: {},
      elementDetection: true
    },
    adaptation: {
      generateFallbacks: true,
      preserveLogical: true,
      fallbackStrategy: 'physical'
    }
  };

  const utilities = new WritingModeUtilities(defaultSupport, defaultConfig);
  return utilities.analyzeWritingMode(element);
}

export function adaptLayoutForWritingMode(
  layout: LayoutDefinition,
  writingMode: WritingMode,
  support?: EnhancedModernCSSSupport
): AdaptedLayout {
  const defaultSupport: EnhancedModernCSSSupport = support || {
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

  const defaultConfig: WritingModeConfig = {
    detection: {
      automatic: true,
      fallbackMode: 'ltr',
      localeMapping: {},
      elementDetection: true
    },
    adaptation: {
      generateFallbacks: true,
      preserveLogical: true,
      fallbackStrategy: 'physical'
    }
  };

  const utilities = new WritingModeUtilities(defaultSupport, defaultConfig);
  return utilities.adaptLayoutForWritingMode(layout, writingMode);
}
