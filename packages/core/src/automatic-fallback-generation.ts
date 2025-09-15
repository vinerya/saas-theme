import type {
  EnhancedModernCSSSupport,
  WritingModeConfig
} from './types';
import { RTLLTRDetectionSystem } from './rtl-ltr-detection';

/**
 * Automatic Fallback Generation
 * Provides comprehensive fallback generation for logical properties,
 * including browser compatibility and progressive enhancement.
 */
export class AutomaticFallbackGenerator {
  private support: EnhancedModernCSSSupport;
  private rtlSystem: RTLLTRDetectionSystem;
  private config: FallbackConfig;
  private cache: Map<string, GeneratedFallbacks> = new Map();

  constructor(support: EnhancedModernCSSSupport, config: FallbackConfig = {}) {
    this.support = support;
    this.rtlSystem = new RTLLTRDetectionSystem(support);
    this.config = {
      generatePhysicalFallbacks: config.generatePhysicalFallbacks !== false,
      generateDirectionalFallbacks: config.generateDirectionalFallbacks !== false,
      includeVendorPrefixes: config.includeVendorPrefixes !== false,
      supportLegacyBrowsers: config.supportLegacyBrowsers !== false,
      optimizeOutput: config.optimizeOutput !== false,
      cacheResults: config.cacheResults !== false,
      ...config
    };
  }

  /**
   * Generate comprehensive fallbacks for CSS properties
   */
  generateFallbacks(
    styles: Record<string, string>,
    options: FallbackGenerationOptions = {}
  ): FallbackResult {
    const cacheKey = `${JSON.stringify(styles)}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.result;
    }

    const result: FallbackResult = {
      originalStyles: { ...styles },
      fallbackStyles: {},
      modernStyles: {},
      directionalStyles: {
        ltr: {},
        rtl: {}
      },
      vendorPrefixes: {},
      browserSupport: {
        modern: [],
        fallback: [],
        unsupported: []
      },
      generatedRules: []
    };

    // Process each style property
    Object.entries(styles).forEach(([property, value]) => {
      const fallbacks = this.generatePropertyFallbacks(property, value, options);

      // Merge fallbacks into result
      Object.assign(result.fallbackStyles, fallbacks.physical);
      Object.assign(result.modernStyles, fallbacks.modern);
      Object.assign(result.directionalStyles.ltr, fallbacks.directional.ltr);
      Object.assign(result.directionalStyles.rtl, fallbacks.directional.rtl);
      Object.assign(result.vendorPrefixes, fallbacks.vendorPrefixes);

      result.generatedRules.push(...fallbacks.rules);
    });

    // Optimize output if requested
    if (this.config.optimizeOutput) {
      this.optimizeFallbacks(result);
    }

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        result,
        timestamp: Date.now()
      });
    }

    return result;
  }

  /**
   * Generate CSS with progressive enhancement
   */
  generateProgressiveCSS(
    selector: string,
    styles: Record<string, string>,
    options: ProgressiveCSSOptions = {}
  ): ProgressiveCSS {
    const fallbacks = this.generateFallbacks(styles);

    const css: ProgressiveCSS = {
      base: this.generateBaseCSS(selector, fallbacks),
      fallback: this.generateFallbackCSS(selector, fallbacks),
      modern: this.generateModernCSS(selector, fallbacks),
      directional: this.generateDirectionalCSS(selector, fallbacks),
      combined: ''
    };

    // Generate combined CSS with proper ordering
    css.combined = this.combineProgressiveCSS(css, options);

    return css;
  }

  /**
   * Generate fallbacks for specific browser targets
   */
  generateBrowserTargetedFallbacks(
    styles: Record<string, string>,
    browserTargets: BrowserTarget[]
  ): BrowserTargetedFallbacks {
    const result: BrowserTargetedFallbacks = {
      targets: new Map(),
      universal: {},
      conditionalRules: []
    };

    browserTargets.forEach(target => {
      const targetFallbacks = this.generateTargetSpecificFallbacks(styles, target);
      result.targets.set(target.name, targetFallbacks);
    });

    // Generate universal fallbacks that work across all targets
    result.universal = this.generateUniversalFallbacks(styles, browserTargets);

    return result;
  }

  /**
   * Validate fallback compatibility
   */
  validateFallbackCompatibility(
    fallbacks: FallbackResult,
    browserTargets: BrowserTarget[]
  ): CompatibilityReport {
    const report: CompatibilityReport = {
      compatible: true,
      issues: [],
      warnings: [],
      recommendations: [],
      coverage: new Map()
    };

    browserTargets.forEach(target => {
      const coverage = this.calculateBrowserCoverage(fallbacks, target);
      report.coverage.set(target.name, coverage);

      if (coverage.unsupportedProperties.length > 0) {
        report.compatible = false;
        report.issues.push({
          browser: target.name,
          type: 'unsupported-properties',
          properties: coverage.unsupportedProperties,
          severity: 'high'
        });
      }

      if (coverage.partialSupport.length > 0) {
        report.warnings.push({
          browser: target.name,
          type: 'partial-support',
          properties: coverage.partialSupport,
          severity: 'medium'
        });
      }
    });

    // Generate recommendations
    report.recommendations = this.generateCompatibilityRecommendations(report);

    return report;
  }

  /**
   * Generate feature detection CSS
   */
  generateFeatureDetectionCSS(
    selector: string,
    styles: Record<string, string>
  ): FeatureDetectionCSS {
    const fallbacks = this.generateFallbacks(styles);

    return {
      supportsRules: this.generateSupportsRules(selector, fallbacks),
      fallbackRules: this.generateFallbackRules(selector, fallbacks),
      modernRules: this.generateModernRules(selector, fallbacks),
      combined: this.combineFeatureDetectionCSS(selector, fallbacks)
    };
  }

  /**
   * Clear fallback cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private methods

  private generatePropertyFallbacks(
    property: string,
    value: string,
    options: FallbackGenerationOptions
  ): PropertyFallbacks {
    const fallbacks: PropertyFallbacks = {
      physical: {},
      modern: {},
      directional: { ltr: {}, rtl: {} },
      vendorPrefixes: {},
      rules: []
    };

    // Handle logical properties
    if (this.isLogicalProperty(property)) {
      const physicalFallbacks = this.generateLogicalPropertyFallbacks(property, value);
      Object.assign(fallbacks.physical, physicalFallbacks.physical);
      Object.assign(fallbacks.directional.ltr, physicalFallbacks.ltr);
      Object.assign(fallbacks.directional.rtl, physicalFallbacks.rtl);
      fallbacks.modern[property] = value;
    }

    // Handle modern CSS features
    if (this.isModernCSSFeature(property, value)) {
      const modernFallbacks = this.generateModernFeatureFallbacks(property, value);
      Object.assign(fallbacks.physical, modernFallbacks.fallback);
      fallbacks.modern[property] = value;
    }

    // Handle vendor prefixes
    if (this.requiresVendorPrefixes(property)) {
      const prefixedProperties = this.generateVendorPrefixes(property, value);
      Object.assign(fallbacks.vendorPrefixes, prefixedProperties);
    }

    // Handle custom properties
    if (this.isCustomProperty(property)) {
      const customFallbacks = this.generateCustomPropertyFallbacks(property, value);
      Object.assign(fallbacks.physical, customFallbacks);
    }

    return fallbacks;
  }

  private generateLogicalPropertyFallbacks(
    property: string,
    value: string
  ): LogicalPropertyFallbacks {
    const ltrConversion = this.rtlSystem.convertLogicalToPhysical({ [property]: value }, 'ltr');
    const rtlConversion = this.rtlSystem.convertLogicalToPhysical({ [property]: value }, 'rtl');

    return {
      physical: ltrConversion.convertedStyles,
      ltr: ltrConversion.convertedStyles,
      rtl: rtlConversion.convertedStyles
    };
  }

  private generateModernFeatureFallbacks(
    property: string,
    value: string
  ): ModernFeatureFallbacks {
    const fallbacks: ModernFeatureFallbacks = {
      fallback: {},
      modern: { [property]: value }
    };

    // Container query fallbacks
    if (property.includes('container')) {
      fallbacks.fallback = this.generateContainerQueryFallbacks(property, value);
    }

    // CSS Grid fallbacks
    if (property.includes('grid') || property === 'display' && value.includes('grid')) {
      fallbacks.fallback = this.generateGridFallbacks(property, value);
    }

    // Flexbox fallbacks
    if (property.includes('flex') || property === 'display' && value.includes('flex')) {
      fallbacks.fallback = this.generateFlexboxFallbacks(property, value);
    }

    // Color function fallbacks
    if (this.isColorFunction(value)) {
      fallbacks.fallback[property] = this.generateColorFunctionFallbacks(value);
    }

    return fallbacks;
  }

  private generateVendorPrefixes(property: string, value: string): Record<string, string> {
    const prefixes = ['-webkit-', '-moz-', '-ms-', '-o-'];
    const prefixedProperties: Record<string, string> = {};

    const propertiesToPrefix = [
      'transform', 'transition', 'animation', 'filter', 'backdrop-filter',
      'user-select', 'appearance', 'box-sizing', 'column-count', 'column-gap'
    ];

    if (propertiesToPrefix.some(prop => property.includes(prop))) {
      prefixes.forEach(prefix => {
        prefixedProperties[`${prefix}${property}`] = value;
      });
    }

    // Handle values that need prefixing
    const valuesToPrefix = ['linear-gradient', 'radial-gradient', 'calc'];
    if (valuesToPrefix.some(val => value.includes(val))) {
      prefixes.forEach(prefix => {
        prefixedProperties[property] = this.addValuePrefix(value, prefix);
      });
    }

    return prefixedProperties;
  }

  private generateCustomPropertyFallbacks(
    property: string,
    value: string
  ): Record<string, string> {
    // For custom properties, provide static fallbacks
    const fallbacks: Record<string, string> = {};

    // Extract fallback value from var() function
    const varMatch = value.match(/var\(([^,]+),?\s*([^)]*)\)/);
    if (varMatch && varMatch[2]) {
      // Use the fallback value provided in var()
      fallbacks[property.replace(/^--/, 'fallback-')] = varMatch[2].trim();
    }

    return fallbacks;
  }

  private generateContainerQueryFallbacks(property: string, value: string): Record<string, string> {
    // Generate media query fallbacks for container queries
    const fallbacks: Record<string, string> = {};

    if (property === 'container-type') {
      // No direct fallback needed, but ensure containment
      fallbacks['contain'] = 'layout style size';
    }

    return fallbacks;
  }

  private generateGridFallbacks(property: string, value: string): Record<string, string> {
    const fallbacks: Record<string, string> = {};

    if (property === 'display' && value === 'grid') {
      fallbacks['display'] = 'block';
    } else if (property === 'grid-template-columns') {
      // Convert to flexbox fallback
      fallbacks['display'] = 'flex';
      fallbacks['flex-wrap'] = 'wrap';
    } else if (property === 'gap') {
      // Convert to margin-based spacing
      fallbacks['margin'] = value;
    }

    return fallbacks;
  }

  private generateFlexboxFallbacks(property: string, value: string): Record<string, string> {
    const fallbacks: Record<string, string> = {};

    if (property === 'display' && value === 'flex') {
      fallbacks['display'] = 'block';
    } else if (property === 'justify-content') {
      fallbacks['text-align'] = this.mapFlexToTextAlign(value);
    }

    return fallbacks;
  }

  private generateColorFunctionFallbacks(value: string): string {
    // Convert modern color functions to hex/rgb fallbacks
    if (value.includes('oklch(')) {
      return this.convertOklchToHex(value);
    } else if (value.includes('color(')) {
      return this.convertColorFunctionToRgb(value);
    }

    return value;
  }

  private generateBaseCSS(selector: string, fallbacks: FallbackResult): string {
    let css = `${selector} {\n`;

    // Add fallback styles first
    Object.entries(fallbacks.fallbackStyles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    css += `}`;
    return css;
  }

  private generateFallbackCSS(selector: string, fallbacks: FallbackResult): string {
    let css = `/* Fallback styles for older browsers */\n`;
    css += `${selector} {\n`;

    Object.entries(fallbacks.fallbackStyles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    css += `}`;
    return css;
  }

  private generateModernCSS(selector: string, fallbacks: FallbackResult): string {
    let css = `/* Modern CSS with feature detection */\n`;

    Object.entries(fallbacks.modernStyles).forEach(([property, value]) => {
      const feature = this.getFeatureForProperty(property);
      if (feature) {
        css += `@supports (${property}: ${value}) {\n`;
        css += `  ${selector} {\n`;
        css += `    ${property}: ${value};\n`;
        css += `  }\n`;
        css += `}\n\n`;
      }
    });

    return css;
  }

  private generateDirectionalCSS(selector: string, fallbacks: FallbackResult): string {
    let css = `/* Directional styles */\n`;

    // LTR styles
    if (Object.keys(fallbacks.directionalStyles.ltr).length > 0) {
      css += `[dir="ltr"] ${selector} {\n`;
      Object.entries(fallbacks.directionalStyles.ltr).forEach(([property, value]) => {
        css += `  ${property}: ${value};\n`;
      });
      css += `}\n\n`;
    }

    // RTL styles
    if (Object.keys(fallbacks.directionalStyles.rtl).length > 0) {
      css += `[dir="rtl"] ${selector} {\n`;
      Object.entries(fallbacks.directionalStyles.rtl).forEach(([property, value]) => {
        css += `  ${property}: ${value};\n`;
      });
      css += `}\n\n`;
    }

    return css;
  }

  private combineProgressiveCSS(css: ProgressiveCSS, options: ProgressiveCSSOptions): string {
    let combined = '';

    // Add fallbacks first
    if (options.includeFallbacks !== false) {
      combined += css.fallback + '\n\n';
    }

    // Add base styles
    if (options.includeBase !== false) {
      combined += css.base + '\n\n';
    }

    // Add directional styles
    if (options.includeDirectional !== false) {
      combined += css.directional + '\n\n';
    }

    // Add modern styles last
    if (options.includeModern !== false) {
      combined += css.modern;
    }

    return combined;
  }

  private generateTargetSpecificFallbacks(
    styles: Record<string, string>,
    target: BrowserTarget
  ): TargetSpecificFallbacks {
    const fallbacks: TargetSpecificFallbacks = {
      supported: {},
      fallback: {},
      unsupported: []
    };

    Object.entries(styles).forEach(([property, value]) => {
      const support = this.checkPropertySupport(property, value, target);

      if (support.supported) {
        fallbacks.supported[property] = value;
      } else if (support.fallback) {
        fallbacks.fallback[property] = support.fallback;
      } else {
        fallbacks.unsupported.push(property);
      }
    });

    return fallbacks;
  }

  private generateUniversalFallbacks(
    styles: Record<string, string>,
    targets: BrowserTarget[]
  ): Record<string, string> {
    const universal: Record<string, string> = {};

    Object.entries(styles).forEach(([property, value]) => {
      const universalSupport = targets.every(target =>
        this.checkPropertySupport(property, value, target).supported
      );

      if (universalSupport) {
        universal[property] = value;
      } else {
        // Find a fallback that works for all targets
        const universalFallback = this.findUniversalFallback(property, value, targets);
        if (universalFallback) {
          universal[property] = universalFallback;
        }
      }
    });

    return universal;
  }

  private generateSupportsRules(selector: string, fallbacks: FallbackResult): string {
    let css = '';

    Object.entries(fallbacks.modernStyles).forEach(([property, value]) => {
      css += `@supports (${property}: ${value}) {\n`;
      css += `  ${selector} {\n`;
      css += `    ${property}: ${value};\n`;
      css += `  }\n`;
      css += `}\n\n`;
    });

    return css;
  }

  private generateFallbackRules(selector: string, fallbacks: FallbackResult): string {
    let css = `${selector} {\n`;

    Object.entries(fallbacks.fallbackStyles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    css += `}`;
    return css;
  }

  private generateModernRules(selector: string, fallbacks: FallbackResult): string {
    let css = `${selector} {\n`;

    Object.entries(fallbacks.modernStyles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });

    css += `}`;
    return css;
  }

  private combineFeatureDetectionCSS(selector: string, fallbacks: FallbackResult): string {
    return `${this.generateFallbackRules(selector, fallbacks)}\n\n${this.generateSupportsRules(selector, fallbacks)}`;
  }

  private optimizeFallbacks(result: FallbackResult): void {
    // Remove duplicate properties
    this.removeDuplicateProperties(result);

    // Merge similar rules
    this.mergeSimilarRules(result);

    // Remove unnecessary fallbacks
    this.removeUnnecessaryFallbacks(result);
  }

  private calculateBrowserCoverage(
    fallbacks: FallbackResult,
    target: BrowserTarget
  ): BrowserCoverage {
    const coverage: BrowserCoverage = {
      supportedProperties: [],
      unsupportedProperties: [],
      partialSupport: [],
      fallbacksAvailable: []
    };

    Object.keys(fallbacks.originalStyles).forEach(property => {
      const support = this.checkPropertySupport(property, fallbacks.originalStyles[property], target);

      if (support.supported) {
        coverage.supportedProperties.push(property);
      } else if (support.fallback) {
        coverage.fallbacksAvailable.push(property);
      } else if (support.partial) {
        coverage.partialSupport.push(property);
      } else {
        coverage.unsupportedProperties.push(property);
      }
    });

    return coverage;
  }

  private generateCompatibilityRecommendations(report: CompatibilityReport): CompatibilityRecommendation[] {
    const recommendations: CompatibilityRecommendation[] = [];

    if (report.issues.length > 0) {
      recommendations.push({
        type: 'add-fallbacks',
        priority: 'high',
        description: 'Add fallback properties for unsupported features',
        affectedProperties: report.issues.flatMap(issue => issue.properties)
      });
    }

    if (report.warnings.length > 0) {
      recommendations.push({
        type: 'vendor-prefixes',
        priority: 'medium',
        description: 'Consider adding vendor prefixes for better compatibility',
        affectedProperties: report.warnings.flatMap(warning => warning.properties)
      });
    }

    return recommendations;
  }

  // Utility methods
  private isLogicalProperty(property: string): boolean {
    const logicalProperties = [
      'margin-inline', 'margin-block', 'padding-inline', 'padding-block',
      'border-inline', 'border-block', 'inset-inline', 'inset-block',
      'inline-size', 'block-size'
    ];

    return logicalProperties.some(logical => property.includes(logical));
  }

  private isModernCSSFeature(property: string, value: string): boolean {
    const modernFeatures = ['container', 'grid', 'subgrid', '@layer'];
    return modernFeatures.some(feature => property.includes(feature) || value.includes(feature));
  }

  private requiresVendorPrefixes(property: string): boolean {
    const prefixProperties = [
      'transform', 'transition', 'animation', 'filter', 'backdrop-filter',
      'user-select', 'appearance'
    ];

    return prefixProperties.some(prop => property.includes(prop));
  }

  private isCustomProperty(property: string): boolean {
    return property.startsWith('--');
  }

  private isColorFunction(value: string): boolean {
    return /(?:oklch|color|lab|lch)\(/.test(value);
  }

  private addValuePrefix(value: string, prefix: string): string {
    return value.replace(/(linear-gradient|radial-gradient|calc)\(/g, `${prefix}$1(`);
  }

  private mapFlexToTextAlign(flexValue: string): string {
    const mapping: Record<string, string> = {
      'flex-start': 'left',
      'flex-end': 'right',
      'center': 'center',
      'space-between': 'justify'
    };

    return mapping[flexValue] || 'left';
  }

  private convertOklchToHex(value: string): string {
    // Simplified conversion - in practice would use color conversion library
    return '#000000';
  }

  private convertColorFunctionToRgb(value: string): string {
    // Simplified conversion - in practice would use color conversion library
    return 'rgb(0, 0, 0)';
  }

  private getFeatureForProperty(property: string): string | null {
    const featureMap: Record<string, string> = {
      'container-type': 'container-type: size',
      'grid-template-columns': 'display: grid',
      'margin-inline-start': 'margin-inline-start: 0px'
    };

    return featureMap[property] || null;
  }

  private checkPropertySupport(
    property: string,
    value: string,
    target: BrowserTarget
  ): PropertySupport {
    // Simplified browser support check - in practice would use caniuse data
    return {
      supported: true,
      partial: false,
      fallback: null
    };
  }

  private findUniversalFallback(
    property: string,
    value: string,
    targets: BrowserTarget[]
  ): string | null {
    // Find a fallback value that works across all browser targets
    return null;
  }

  private removeDuplicateProperties(result: FallbackResult): void {
    // Remove duplicate properties across different fallback types
  }

  private mergeSimilarRules(result: FallbackResult): void {
    // Merge rules that have similar properties
  }

  private removeUnnecessaryFallbacks(result: FallbackResult): void {
    // Remove fallbacks that are identical to modern properties
  }
}

// Supporting interfaces and types
interface FallbackConfig {
  generatePhysicalFallbacks?: boolean;
  generateDirectionalFallbacks?: boolean;
  includeVendorPrefixes?: boolean;
  supportLegacyBrowsers?: boolean;
  optimizeOutput?: boolean;
  cacheResults?: boolean;
}

interface FallbackGenerationOptions {
  targetBrowsers?: BrowserTarget[];
  includeVendorPrefixes?: boolean;
  generateDirectional?: boolean;
  optimizeOutput?: boolean;
}

interface ProgressiveCSSOptions {
  includeBase?: boolean;
  includeFallbacks?: boolean;
  includeModern?: boolean;
  includeDirectional?: boolean;
}

interface FallbackResult {
  originalStyles: Record<string, string>;
  fallbackStyles: Record<string, string>;
  modernStyles: Record<string, string>;
  directionalStyles: {
    ltr: Record<string, string>;
    rtl: Record<string, string>;
  };
  vendorPrefixes: Record<string, string>;
  browserSupport: {
    modern: string[];
    fallback: string[];
    unsupported: string[];
  };
  generatedRules: FallbackRule[];
}

interface PropertyFallbacks {
  physical: Record<string, string>;
  modern: Record<string, string>;
  directional: {
    ltr: Record<string, string>;
    rtl: Record<string, string>;
  };
  vendorPrefixes: Record<string, string>;
  rules: FallbackRule[];
}

interface LogicalPropertyFallbacks {
  physical: Record<string, string>;
  ltr: Record<string, string>;
  rtl: Record<string, string>;
}

interface ModernFeatureFallbacks {
  fallback: Record<string, string>;
  modern: Record<string, string>;
}

interface ProgressiveCSS {
  base: string;
  fallback: string;
  modern: string;
  directional: string;
  combined: string;
}

interface BrowserTarget {
  name: string;
  version: string;
  features: string[];
}

interface BrowserTargetedFallbacks {
  targets: Map<string, TargetSpecificFallbacks>;
  universal: Record<string, string>;
  conditionalRules: ConditionalRule[];
}

interface TargetSpecificFallbacks {
  supported: Record<string, string>;
  fallback: Record<string, string>;
  unsupported: string[];
}

interface CompatibilityReport {
  compatible: boolean;
  issues: CompatibilityIssue[];
  warnings: CompatibilityWarning[];
  recommendations: CompatibilityRecommendation[];
  coverage: Map<string, BrowserCoverage>;
}

interface CompatibilityIssue {
  browser: string;
  type: string;
  properties: string[];
  severity: 'low' | 'medium' | 'high';
}

interface CompatibilityWarning {
  browser: string;
  type: string;
  properties: string[];
  severity: 'low' | 'medium' | 'high';
}

interface CompatibilityRecommendation {
  type: string;
  priority: 'low' | 'medium' | 'high';
  description: string;
  affectedProperties: string[];
}

interface BrowserCoverage {
  supportedProperties: string[];
  unsupportedProperties: string[];
  partialSupport: string[];
  fallbacksAvailable: string[];
}

interface FeatureDetectionCSS {
  supportsRules: string;
  fallbackRules: string;
  modernRules: string;
  combined: string;
}

interface PropertySupport {
  supported: boolean;
  partial: boolean;
  fallback: string | null;
}

interface FallbackRule {
  type: 'fallback' | 'modern' | 'directional' | 'vendor-prefix';
  property: string;
  value: string;
  condition?: string;
}

interface ConditionalRule {
  condition: string;
  styles: Record<string, string>;
}

interface GeneratedFallbacks {
  result: FallbackResult;
  timestamp: number;
}

// Utility functions
export function createFallbackGenerator(
  support: EnhancedModernCSSSupport,
  config?: FallbackConfig
): AutomaticFallbackGenerator {
  return new AutomaticFallbackGenerator(support, config);
}

export function generateFallbacks(
  styles: Record<string, string>,
  support: EnhancedModernCSSSupport,
  options?: FallbackGenerationOptions
): FallbackResult {
  const generator = new AutomaticFallbackGenerator(support);
  return generator.generateFallbacks(styles, options);
}

export function generateProgressiveCSS(
  selector: string,
  styles: Record<string, string>,
  support: EnhancedModernCSSSupport,
  options?: ProgressiveCSSOptions
): ProgressiveCSS {
  const generator = new AutomaticFallbackGenerator(support);
  return generator.generateProgressiveCSS(selector, styles, options);
}
