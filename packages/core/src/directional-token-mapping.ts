import type {
  EnhancedModernCSSSupport,
  WritingModeConfig,
  DirectionalFallbackSystem,
  DirectionalComponentVariants,
  DirectionalMapping
} from './types';
import { RTLLTRDetectionSystem } from './rtl-ltr-detection';
import { WritingModeUtilities } from './writing-mode-utilities';

/**
 * Directional Token Mapping
 * Provides comprehensive token mapping for directional layouts,
 * including automatic token generation, mapping, and fallback systems.
 */
export class DirectionalTokenMapping {
  private support: EnhancedModernCSSSupport;
  private rtlSystem: RTLLTRDetectionSystem;
  private writingModeUtils: WritingModeUtilities;
  private config: DirectionalMappingConfig;
  private cache: Map<string, MappedTokens> = new Map();
  private mappingRules: Map<string, DirectionalMappingRule> = new Map();

  constructor(
    support: EnhancedModernCSSSupport,
    config: DirectionalMappingConfig = {}
  ) {
    this.support = support;
    this.rtlSystem = new RTLLTRDetectionSystem(support);
    this.writingModeUtils = new WritingModeUtilities(support, this.getDefaultWritingModeConfig());
    this.config = {
      autoGenerate: config.autoGenerate !== false,
      preserveOriginal: config.preserveOriginal !== false,
      generateFallbacks: config.generateFallbacks !== false,
      cacheResults: config.cacheResults !== false,
      ...config
    };

    this.initializeDefaultMappingRules();
  }

  /**
   * Map tokens for directional layouts
   */
  mapDirectionalTokens(
    baseTokens: Record<string, any>,
    options: DirectionalMappingOptions = {}
  ): DirectionalTokenResult {
    const cacheKey = `${JSON.stringify(baseTokens)}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.result;
    }

    const result: DirectionalTokenResult = {
      base: { ...baseTokens },
      ltr: {},
      rtl: {},
      logical: {},
      physical: {},
      mappings: [],
      fallbacks: {},
      variants: {}
    };

    // Process each token category
    Object.entries(baseTokens).forEach(([category, tokens]) => {
      if (typeof tokens === 'object' && tokens !== null) {
        const categoryMapping = this.mapTokenCategory(category, tokens, options);

        // Merge results
        Object.assign(result.ltr, categoryMapping.ltr);
        Object.assign(result.rtl, categoryMapping.rtl);
        Object.assign(result.logical, categoryMapping.logical);
        Object.assign(result.physical, categoryMapping.physical);
        result.mappings.push(...categoryMapping.mappings);
        Object.assign(result.fallbacks, categoryMapping.fallbacks);
        Object.assign(result.variants, categoryMapping.variants);
      }
    });

    // Generate automatic mappings if enabled
    if (this.config.autoGenerate) {
      const autoMappings = this.generateAutomaticMappings(baseTokens, options);
      this.mergeTokenResults(result, autoMappings);
    }

    // Generate fallbacks if enabled
    if (this.config.generateFallbacks) {
      result.fallbacks = this.generateDirectionalFallbacks(result, options);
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
   * Create directional component variants
   */
  createDirectionalVariants(
    baseVariants: Record<string, any>,
    options: DirectionalVariantOptions = {}
  ): DirectionalComponentVariants {
    const variants: DirectionalComponentVariants = {
      variants: {},
      autoGenerate: options.autoGenerate !== false,
      preserveLogical: options.preserveLogical !== false
    };

    Object.entries(baseVariants).forEach(([variantName, variantStyles]) => {
      const ltrStyles = this.convertToDirectionalStyles(variantStyles, 'ltr');
      const rtlStyles = this.convertToDirectionalStyles(variantStyles, 'rtl');
      const logicalStyles = this.convertToLogicalStyles(variantStyles);

      variants.variants[variantName] = {
        ltr: ltrStyles,
        rtl: rtlStyles,
        logical: variants.preserveLogical ? logicalStyles : undefined
      };
    });

    return variants;
  }

  /**
   * Generate directional fallback system
   */
  generateFallbackSystem(
    tokens: DirectionalTokenResult,
    options: FallbackSystemOptions = {}
  ): DirectionalFallbackSystem {
    const fallbackSystem: DirectionalFallbackSystem = {
      fallbacks: {},
      generation: {
        automatic: options.automatic !== false,
        customMappings: options.customMappings || {}
      }
    };

    // Generate fallbacks for logical properties
    Object.entries(tokens.logical).forEach(([logicalProperty, value]) => {
      const physicalMappings = this.getPhysicalMappings(logicalProperty);

      if (physicalMappings) {
        fallbackSystem.fallbacks[logicalProperty] = {
          ltr: { [value]: physicalMappings.ltr },
          rtl: { [value]: physicalMappings.rtl }
        };
      }
    });

    // Add custom mappings
    Object.entries(fallbackSystem.generation.customMappings).forEach(([property, mapping]) => {
      fallbackSystem.fallbacks[property] = mapping;
    });

    return fallbackSystem;
  }

  /**
   * Apply directional mapping rules
   */
  applyMappingRules(
    tokens: Record<string, any>,
    rules: DirectionalMappingRule[]
  ): DirectionalTokenResult {
    const result: DirectionalTokenResult = {
      base: { ...tokens },
      ltr: {},
      rtl: {},
      logical: {},
      physical: {},
      mappings: [],
      fallbacks: {},
      variants: {}
    };

    rules.forEach(rule => {
      const ruleResult = this.applyMappingRule(tokens, rule);
      this.mergeTokenResults(result, ruleResult);
    });

    return result;
  }

  /**
   * Create token mapping rule
   */
  createMappingRule(
    name: string,
    config: MappingRuleConfig
  ): DirectionalMappingRule {
    const rule: DirectionalMappingRule = {
      name,
      pattern: config.pattern,
      type: config.type || 'property',
      transform: config.transform || this.getDefaultTransform(config.type || 'property'),
      conditions: config.conditions || [],
      priority: config.priority || 0,
      enabled: config.enabled !== false
    };

    this.mappingRules.set(name, rule);
    return rule;
  }

  /**
   * Get directional token utilities
   */
  getDirectionalUtilities(): DirectionalTokenUtilities {
    return {
      mapTokens: (tokens: Record<string, any>, options?: DirectionalMappingOptions) =>
        this.mapDirectionalTokens(tokens, options),
      createVariants: (variants: Record<string, any>, options?: DirectionalVariantOptions) =>
        this.createDirectionalVariants(variants, options),
      generateFallbacks: (tokens: DirectionalTokenResult, options?: FallbackSystemOptions) =>
        this.generateFallbackSystem(tokens, options),
      applyRules: (tokens: Record<string, any>, rules: DirectionalMappingRule[]) =>
        this.applyMappingRules(tokens, rules),
      createRule: (name: string, config: MappingRuleConfig) =>
        this.createMappingRule(name, config),
      getPhysicalProperty: (logical: string, direction: 'ltr' | 'rtl') =>
        this.getPhysicalPropertyForDirection(logical, direction),
      getLogicalProperty: (physical: string) =>
        this.getLogicalPropertyForPhysical(physical),
      flipDirection: (direction: 'ltr' | 'rtl') => direction === 'ltr' ? 'rtl' : 'ltr'
    };
  }

  /**
   * Validate directional tokens
   */
  validateDirectionalTokens(
    tokens: DirectionalTokenResult,
    options: ValidationOptions = {}
  ): DirectionalValidationResult {
    const result: DirectionalValidationResult = {
      valid: true,
      issues: [],
      warnings: [],
      recommendations: [],
      coverage: {
        ltr: 0,
        rtl: 0,
        logical: 0,
        physical: 0
      }
    };

    // Calculate coverage
    const totalTokens = Object.keys(tokens.base).length;
    result.coverage.ltr = Object.keys(tokens.ltr).length / totalTokens;
    result.coverage.rtl = Object.keys(tokens.rtl).length / totalTokens;
    result.coverage.logical = Object.keys(tokens.logical).length / totalTokens;
    result.coverage.physical = Object.keys(tokens.physical).length / totalTokens;

    // Validate consistency
    this.validateTokenConsistency(tokens, result);

    // Validate completeness
    this.validateTokenCompleteness(tokens, result, options);

    // Generate recommendations
    result.recommendations = this.generateValidationRecommendations(result);

    return result;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private methods

  private getDefaultWritingModeConfig(): WritingModeConfig {
    return {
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
  }

  private initializeDefaultMappingRules(): void {
    // Spacing rules
    this.createMappingRule('spacing-horizontal', {
      pattern: /^(margin|padding)-(left|right|x)$/,
      type: 'spacing',
      transform: (value, direction) => this.transformSpacingValue(value, direction)
    });

    // Border rules
    this.createMappingRule('border-horizontal', {
      pattern: /^border-(left|right)$/,
      type: 'border',
      transform: (value, direction) => this.transformBorderValue(value, direction)
    });

    // Position rules
    this.createMappingRule('position-horizontal', {
      pattern: /^(left|right)$/,
      type: 'position',
      transform: (value, direction) => this.transformPositionValue(value, direction)
    });

    // Text alignment rules
    this.createMappingRule('text-align', {
      pattern: /^text-align$/,
      type: 'text',
      transform: (value, direction) => this.transformTextAlignValue(value, direction)
    });

    // Transform rules
    this.createMappingRule('transform', {
      pattern: /^transform$/,
      type: 'transform',
      transform: (value, direction) => this.transformTransformValue(value, direction)
    });
  }

  private mapTokenCategory(
    category: string,
    tokens: Record<string, any>,
    options: DirectionalMappingOptions
  ): DirectionalTokenResult {
    const result: DirectionalTokenResult = {
      base: tokens,
      ltr: {},
      rtl: {},
      logical: {},
      physical: {},
      mappings: [],
      fallbacks: {},
      variants: {}
    };

    Object.entries(tokens).forEach(([tokenName, tokenValue]) => {
      const mapping = this.mapSingleToken(category, tokenName, tokenValue, options);

      if (mapping.ltr) result.ltr[`${category}-${tokenName}`] = mapping.ltr;
      if (mapping.rtl) result.rtl[`${category}-${tokenName}`] = mapping.rtl;
      if (mapping.logical) result.logical[`${category}-${tokenName}`] = mapping.logical;
      if (mapping.physical) result.physical[`${category}-${tokenName}`] = mapping.physical;

      if (mapping.mappingInfo) {
        result.mappings.push(mapping.mappingInfo);
      }
    });

    return result;
  }

  private mapSingleToken(
    category: string,
    tokenName: string,
    tokenValue: any,
    options: DirectionalMappingOptions
  ): SingleTokenMapping {
    const mapping: SingleTokenMapping = {};

    // Check if token needs directional mapping
    if (this.needsDirectionalMapping(category, tokenName, tokenValue)) {
      // Apply mapping rules
      const applicableRules = this.getApplicableRules(category, tokenName);

      if (applicableRules.length > 0) {
        const rule = applicableRules[0]; // Use highest priority rule

        mapping.ltr = rule.transform(tokenValue, 'ltr');
        mapping.rtl = rule.transform(tokenValue, 'rtl');
        mapping.logical = this.convertToLogicalValue(tokenName, tokenValue);
        mapping.physical = this.convertToPhysicalValue(tokenName, tokenValue);

        mapping.mappingInfo = {
          originalToken: `${category}-${tokenName}`,
          rule: rule.name,
          type: rule.type,
          ltrToken: `${category}-${tokenName}-ltr`,
          rtlToken: `${category}-${tokenName}-rtl`,
          logicalToken: this.getLogicalTokenName(category, tokenName),
          physicalToken: this.getPhysicalTokenName(category, tokenName)
        };
      }
    }

    return mapping;
  }

  private needsDirectionalMapping(category: string, tokenName: string, tokenValue: any): boolean {
    const directionalCategories = ['spacing', 'borders', 'positioning', 'typography'];
    const directionalTokens = ['margin', 'padding', 'border', 'left', 'right', 'text-align'];

    return directionalCategories.includes(category) ||
           directionalTokens.some(token => tokenName.includes(token));
  }

  private getApplicableRules(category: string, tokenName: string): DirectionalMappingRule[] {
    const rules: DirectionalMappingRule[] = [];

    this.mappingRules.forEach(rule => {
      if (rule.enabled && rule.pattern.test(`${category}-${tokenName}`)) {
        // Check conditions
        const conditionsMet = rule.conditions.every(condition =>
          this.evaluateCondition(condition, category, tokenName)
        );

        if (conditionsMet) {
          rules.push(rule);
        }
      }
    });

    // Sort by priority (highest first)
    return rules.sort((a, b) => b.priority - a.priority);
  }

  private evaluateCondition(condition: MappingCondition, category: string, tokenName: string): boolean {
    switch (condition.type) {
      case 'category':
        return condition.value === category;
      case 'token':
        return condition.value === tokenName;
      case 'pattern':
        return new RegExp(condition.value).test(`${category}-${tokenName}`);
      default:
        return true;
    }
  }

  private convertToDirectionalStyles(styles: any, direction: 'ltr' | 'rtl'): any {
    const converted = { ...styles };

    Object.entries(styles).forEach(([property, value]) => {
      const directionalValue = this.convertPropertyForDirection(property, value, direction);
      if (directionalValue !== value) {
        converted[property] = directionalValue;
      }
    });

    return converted;
  }

  private convertToLogicalStyles(styles: any): any {
    const logical = { ...styles };

    Object.entries(styles).forEach(([property, value]) => {
      const logicalProperty = this.getLogicalPropertyName(property);
      if (logicalProperty !== property) {
        logical[logicalProperty] = value;
        delete logical[property];
      }
    });

    return logical;
  }

  private convertPropertyForDirection(property: string, value: any, direction: 'ltr' | 'rtl'): any {
    // Handle directional properties
    if (property.includes('left') || property.includes('right')) {
      return this.flipHorizontalProperty(property, value, direction);
    }

    // Handle text alignment
    if (property === 'textAlign' || property === 'text-align') {
      return this.transformTextAlignValue(value, direction);
    }

    // Handle transforms
    if (property === 'transform') {
      return this.transformTransformValue(value, direction);
    }

    return value;
  }

  private flipHorizontalProperty(property: string, value: any, direction: 'ltr' | 'rtl'): any {
    if (direction === 'rtl') {
      if (property.includes('left')) {
        return value; // In RTL, left becomes right conceptually
      } else if (property.includes('right')) {
        return value; // In RTL, right becomes left conceptually
      }
    }

    return value;
  }

  private getPhysicalMappings(logicalProperty: string): PhysicalMappings | null {
    const mappings: Record<string, PhysicalMappings> = {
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
      }
    };

    return mappings[logicalProperty] || null;
  }

  private generateAutomaticMappings(
    baseTokens: Record<string, any>,
    options: DirectionalMappingOptions
  ): DirectionalTokenResult {
    const result: DirectionalTokenResult = {
      base: {},
      ltr: {},
      rtl: {},
      logical: {},
      physical: {},
      mappings: [],
      fallbacks: {},
      variants: {}
    };

    // Auto-generate common directional tokens
    const commonMappings = [
      { pattern: 'margin-left', logical: 'margin-inline-start' },
      { pattern: 'margin-right', logical: 'margin-inline-end' },
      { pattern: 'padding-left', logical: 'padding-inline-start' },
      { pattern: 'padding-right', logical: 'padding-inline-end' },
      { pattern: 'border-left', logical: 'border-inline-start' },
      { pattern: 'border-right', logical: 'border-inline-end' }
    ];

    commonMappings.forEach(mapping => {
      if (baseTokens[mapping.pattern]) {
        result.logical[mapping.logical] = baseTokens[mapping.pattern];
        result.ltr[`${mapping.pattern}-ltr`] = baseTokens[mapping.pattern];
        result.rtl[`${mapping.pattern}-rtl`] = baseTokens[mapping.pattern];
      }
    });

    return result;
  }

  private generateDirectionalFallbacks(
    tokens: DirectionalTokenResult,
    options: DirectionalMappingOptions
  ): Record<string, any> {
    const fallbacks: Record<string, any> = {};

    // Generate fallbacks for logical properties
    Object.entries(tokens.logical).forEach(([logicalProperty, value]) => {
      const physicalMappings = this.getPhysicalMappings(logicalProperty);
      if (physicalMappings) {
        fallbacks[`${logicalProperty}-fallback-ltr`] = physicalMappings.ltr;
        fallbacks[`${logicalProperty}-fallback-rtl`] = physicalMappings.rtl;
      }
    });

    return fallbacks;
  }

  private mergeTokenResults(target: DirectionalTokenResult, source: DirectionalTokenResult): void {
    Object.assign(target.ltr, source.ltr);
    Object.assign(target.rtl, source.rtl);
    Object.assign(target.logical, source.logical);
    Object.assign(target.physical, source.physical);
    target.mappings.push(...source.mappings);
    Object.assign(target.fallbacks, source.fallbacks);
    Object.assign(target.variants, source.variants);
  }

  private applyMappingRule(
    tokens: Record<string, any>,
    rule: DirectionalMappingRule
  ): DirectionalTokenResult {
    const result: DirectionalTokenResult = {
      base: {},
      ltr: {},
      rtl: {},
      logical: {},
      physical: {},
      mappings: [],
      fallbacks: {},
      variants: {}
    };

    Object.entries(tokens).forEach(([tokenName, tokenValue]) => {
      if (rule.pattern.test(tokenName)) {
        result.ltr[`${tokenName}-ltr`] = rule.transform(tokenValue, 'ltr');
        result.rtl[`${tokenName}-rtl`] = rule.transform(tokenValue, 'rtl');

        result.mappings.push({
          originalToken: tokenName,
          rule: rule.name,
          type: rule.type,
          ltrToken: `${tokenName}-ltr`,
          rtlToken: `${tokenName}-rtl`,
          logicalToken: this.getLogicalTokenName('', tokenName),
          physicalToken: this.getPhysicalTokenName('', tokenName)
        });
      }
    });

    return result;
  }

  private getDefaultTransform(type: string): TokenTransform {
    const transforms: Record<string, TokenTransform> = {
      'property': (value, direction) => value,
      'spacing': (value, direction) => this.transformSpacingValue(value, direction),
      'border': (value, direction) => this.transformBorderValue(value, direction),
      'position': (value, direction) => this.transformPositionValue(value, direction),
      'text': (value, direction) => this.transformTextAlignValue(value, direction),
      'transform': (value, direction) => this.transformTransformValue(value, direction)
    };

    return transforms[type] || transforms['property'];
  }

  private transformSpacingValue(value: any, direction: 'ltr' | 'rtl'): any {
    // For spacing values, typically no transformation needed unless it's directional
    return value;
  }

  private transformBorderValue(value: any, direction: 'ltr' | 'rtl'): any {
    // For border values, typically no transformation needed
    return value;
  }

  private transformPositionValue(value: any, direction: 'ltr' | 'rtl'): any {
    // For position values, might need to flip left/right
    if (typeof value === 'string') {
      if (direction === 'rtl') {
        return value.replace(/left/g, 'temp').replace(/right/g, 'left').replace(/temp/g, 'right');
      }
    }
    return value;
  }

  private transformTextAlignValue(value: any, direction: 'ltr' | 'rtl'): any {
    if (typeof value === 'string') {
      const alignMap: Record<string, Record<string, string>> = {
        'ltr': { 'start': 'left', 'end': 'right' },
        'rtl': { 'start': 'right', 'end': 'left' }
      };

      return alignMap[direction][value] || value;
    }
    return value;
  }

  private transformTransformValue(value: any, direction: 'ltr' | 'rtl'): any {
    if (typeof value === 'string' && direction === 'rtl') {
      // Flip translateX values
      return value.replace(/translateX\(([^)]+)\)/g, (match, translateValue) => {
        const numericValue = parseFloat(translateValue);
        if (!isNaN(numericValue)) {
          const unit = translateValue.replace(numericValue.toString(), '');
          return `translateX(${-numericValue}${unit})`;
        }
        return match;
      });
    }
    return value;
  }

  private convertToLogicalValue(tokenName: string, tokenValue: any): any {
    // Convert physical values to logical equivalents
    return tokenValue;
  }

  private convertToPhysicalValue(tokenName: string, tokenValue: any): any {
    // Convert logical values to physical equivalents
    return tokenValue;
  }

  private getLogicalTokenName(category: string, tokenName: string): string {
    const logicalMappings: Record<string, string> = {
      'margin-left': 'margin-inline-start',
      'margin-right': 'margin-inline-end',
      'padding-left': 'padding-inline-start',
      'padding-right': 'padding-inline-end'
    };

    const fullName = category ? `${category}-${tokenName}` : tokenName;
    return logicalMappings[fullName] || `${fullName}-logical`;
  }

  private getPhysicalTokenName(category: string, tokenName: string): string {
    const fullName = category ? `${category}-${tokenName}` : tokenName;
    return `${fullName}-physical`;
  }

  private getLogicalPropertyName(property: string): string {
    const logicalMappings: Record<string, string> = {
      'margin-left': 'margin-inline-start',
      'margin-right': 'margin-inline-end',
      'padding-left': 'padding-inline-start',
      'padding-right': 'padding-inline-end',
      'border-left': 'border-inline-start',
      'border-right': 'border-inline-end'
    };

    return logicalMappings[property] || property;
  }

  private getPhysicalPropertyForDirection(logical: string, direction: 'ltr' | 'rtl'): string {
    const mappings = this.getPhysicalMappings(logical);
    return mappings ? mappings[direction] : logical;
  }

  private getLogicalPropertyForPhysical(physical: string): string {
    const reverseMappings: Record<string, string> = {
      'margin-left': 'margin-inline-start',
      'margin-right': 'margin-inline-end',
      'padding-left': 'padding-inline-start',
      'padding-right': 'padding-inline-end'
    };

    return reverseMappings[physical] || physical;
  }

  private validateTokenConsistency(
    tokens: DirectionalTokenResult,
    result: DirectionalValidationResult
  ): void {
    // Check if LTR and RTL tokens are consistent
    const ltrKeys = Object.keys(tokens.ltr);
    const rtlKeys = Object.keys(tokens.rtl);

    const missingInRTL = ltrKeys.filter(key => !rtlKeys.includes(key.replace('-ltr', '-rtl')));
    const missingInLTR = rtlKeys.filter(key => !ltrKeys.includes(key.replace('-rtl', '-ltr')));

    if (missingInRTL.length > 0) {
      result.issues.push({
        type: 'missing-rtl-tokens',
        message: `Missing RTL variants for: ${missingInRTL.join(', ')}`,
        severity: 'medium'
      });
    }

    if (missingInLTR.length > 0) {
      result.issues.push({
        type: 'missing-ltr-tokens',
        message: `Missing LTR variants for: ${missingInLTR.join(', ')}`,
        severity: 'medium'
      });
    }
  }

  private validateTokenCompleteness(
    tokens: DirectionalTokenResult,
    result: DirectionalValidationResult,
    options: ValidationOptions
  ): void {
    const requiredCoverage = options.requiredCoverage || 0.8;

    if (result.coverage.ltr < requiredCoverage) {
      result.warnings.push({
        type: 'low-ltr-coverage',
        message: `LTR token coverage is ${(result.coverage.ltr * 100).toFixed(1)}%, below required ${(requiredCoverage * 100)}%`,
        severity: 'low'
      });
    }

    if (result.coverage.rtl < requiredCoverage) {
      result.warnings.push({
        type: 'low-rtl-coverage',
        message: `RTL token coverage is ${(result.coverage.rtl * 100).toFixed(1)}%, below required ${(requiredCoverage * 100)}%`,
        severity: 'low'
      });
    }
  }

  private generateValidationRecommendations(result: DirectionalValidationResult): string[] {
    const recommendations: string[] = [];

    if (result.issues.length > 0) {
      recommendations.push('Address token consistency issues to ensure proper directional support');
    }

    if (result.coverage.logical < 0.5) {
      recommendations.push('Consider using more logical properties for better writing mode support');
    }

    if (result.coverage.rtl < 0.7) {
      recommendations.push('Increase RTL token coverage for better right-to-left language support');
    }

    return recommendations;
  }
}

// Supporting interfaces and types
interface DirectionalMappingConfig {
  autoGenerate?: boolean;
  preserveOriginal?: boolean;
  generateFallbacks?: boolean;
  cacheResults?: boolean;
}

interface DirectionalMappingOptions {
  includeLogical?: boolean;
  includePhysical?: boolean;
  generateVariants?: boolean;
  customRules?: DirectionalMappingRule[];
}

interface DirectionalVariantOptions {
  autoGenerate?: boolean;
  preserveLogical?: boolean;
  includeBase?: boolean;
}

interface FallbackSystemOptions {
  automatic?: boolean;
  customMappings?: Record<string, DirectionalMapping>;
}

interface ValidationOptions {
  requiredCoverage?: number;
  strictMode?: boolean;
  checkConsistency?: boolean;
}

interface DirectionalTokenResult {
  base: Record<string, any>;
  ltr: Record<string, any>;
  rtl: Record<string, any>;
  logical: Record<string, any>;
  physical: Record<string, any>;
  mappings: TokenMappingInfo[];
  fallbacks: Record<string, any>;
  variants: Record<string, any>;
}

interface SingleTokenMapping {
  ltr?: any;
  rtl?: any;
  logical?: any;
  physical?: any;
  mappingInfo?: TokenMappingInfo;
}

interface MappedTokens {
  result: DirectionalTokenResult;
  timestamp: number;
}

interface DirectionalMappingRule {
  name: string;
  pattern: RegExp;
  type: string;
  transform: TokenTransform;
  conditions: MappingCondition[];
  priority: number;
  enabled: boolean;
}

interface MappingRuleConfig {
  pattern: RegExp;
  type?: string;
  transform?: TokenTransform;
  conditions?: MappingCondition[];
  priority?: number;
  enabled?: boolean;
}

interface MappingCondition {
  type: 'category' | 'token' | 'pattern';
  value: string;
}

interface TokenMappingInfo {
  originalToken: string;
  rule: string;
  type: string;
  ltrToken: string;
  rtlToken: string;
  logicalToken: string;
  physicalToken: string;
}

interface PhysicalMappings {
  ltr: string;
  rtl: string;
  physical?: string;
}

interface LocalDirectionalMapping {
  ltr: string;
  rtl: string;
  physical?: string;
}

interface DirectionalTokenUtilities {
  mapTokens: (tokens: Record<string, any>, options?: DirectionalMappingOptions) => DirectionalTokenResult;
  createVariants: (variants: Record<string, any>, options?: DirectionalVariantOptions) => DirectionalComponentVariants;
  generateFallbacks: (tokens: DirectionalTokenResult, options?: FallbackSystemOptions) => DirectionalFallbackSystem;
  applyRules: (tokens: Record<string, any>, rules: DirectionalMappingRule[]) => DirectionalTokenResult;
  createRule: (name: string, config: MappingRuleConfig) => DirectionalMappingRule;
  getPhysicalProperty: (logical: string, direction: 'ltr' | 'rtl') => string;
  getLogicalProperty: (physical: string) => string;
  flipDirection: (direction: 'ltr' | 'rtl') => 'ltr' | 'rtl';
}

interface DirectionalValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  warnings: ValidationWarning[];
  recommendations: string[];
  coverage: {
    ltr: number;
    rtl: number;
    logical: number;
    physical: number;
  };
}

interface ValidationIssue {
  type: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
}

interface ValidationWarning {
  type: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
}

type TokenTransform = (value: any, direction: 'ltr' | 'rtl') => any;

// Utility functions
export function createDirectionalTokenMapping(
  support: EnhancedModernCSSSupport,
  config?: DirectionalMappingConfig
): DirectionalTokenMapping {
  return new DirectionalTokenMapping(support, config);
}

export function mapDirectionalTokens(
  baseTokens: Record<string, any>,
  support: EnhancedModernCSSSupport,
  options?: DirectionalMappingOptions
): DirectionalTokenResult {
  const mapper = new DirectionalTokenMapping(support);
  return mapper.mapDirectionalTokens(baseTokens, options);
}

export function createDirectionalVariants(
  baseVariants: Record<string, any>,
  support: EnhancedModernCSSSupport,
  options?: DirectionalVariantOptions
): DirectionalComponentVariants {
  const mapper = new DirectionalTokenMapping(support);
  return mapper.createDirectionalVariants(baseVariants, options);
}
