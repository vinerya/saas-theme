import type {
  LayerInheritanceConfig,
  LayerConflict,
  ResolvedLayerRule,
  LayerDebuggingInfo,
  ConflictResolutionStrategy,
  ThemeLayerStrategy
} from './types';

/**
 * Advanced Layer Manager
 * Provides sophisticated CSS layer management with inheritance,
 * conflict resolution, and debugging capabilities.
 */
export class AdvancedLayerManager {
  private layers: Map<string, LayerDefinition> = new Map();
  private inheritance: Map<string, LayerInheritance> = new Map();
  private conflicts: LayerConflict[] = [];
  private resolutions: ResolvedLayerRule[] = [];
  private debugInfo: LayerDebuggingInfo | null = null;

  /**
   * Create a layer hierarchy with inheritance rules
   */
  createLayerHierarchy(
    layers: string[],
    inheritance: LayerInheritance
  ): LayerHierarchy {
    const hierarchy: LayerHierarchy = {
      layers: new Map(),
      order: layers,
      inheritance,
      conflicts: []
    };

    // Create layer definitions
    layers.forEach((layerName, index) => {
      const layer: LayerDefinition = {
        name: layerName,
        order: index,
        rules: new Map(),
        parent: inheritance.parentMap.get(layerName),
        children: inheritance.childrenMap.get(layerName) || [],
        conflicts: []
      };

      hierarchy.layers.set(layerName, layer);
      this.layers.set(layerName, layer);
    });

    // Set up inheritance relationships
    this.setupInheritance(hierarchy);

    return hierarchy;
  }

  /**
   * Resolve layer conflicts using specified strategy
   */
  resolveLayerConflicts(conflictingRules: LayerRule[]): ResolvedRules {
    const conflicts = this.detectConflicts(conflictingRules);
    const resolutions: ResolvedLayerRule[] = [];

    conflicts.forEach((conflict) => {
      const resolution = this.resolveConflict(conflict);
      resolutions.push(resolution);
    });

    this.resolutions = resolutions;
    return {
      conflicts,
      resolutions,
      css: this.generateResolvedCSS(resolutions)
    };
  }

  /**
   * Generate comprehensive layer debugging information
   */
  generateLayerDebugInfo(): LayerDebuggingInfo {
    const debugInfo: LayerDebuggingInfo = {
      layerOrder: Array.from(this.layers.keys()),
      layerContents: {},
      conflicts: this.conflicts,
      resolutions: this.resolutions,
      performance: {
        layerCount: this.layers.size,
        ruleCount: 0,
        conflictCount: this.conflicts.length
      }
    };

    // Populate layer contents
    this.layers.forEach((layer, name) => {
      debugInfo.layerContents[name] = Array.from(layer.rules.keys());
      debugInfo.performance.ruleCount += layer.rules.size;
    });

    this.debugInfo = debugInfo;
    return debugInfo;
  }

  /**
   * Optimize cascade for better performance
   */
  optimizeCascade(layers: Map<string, LayerDefinition>): OptimizedCascade {
    const optimized: OptimizedCascade = {
      originalLayers: layers.size,
      optimizedLayers: 0,
      mergedRules: 0,
      removedDuplicates: 0,
      performance: {
        before: this.measurePerformance(layers),
        after: { renderTime: 0, memoryUsage: 0, ruleCount: 0 }
      }
    };

    // Merge compatible layers
    const merged = this.mergeCompatibleLayers(layers);
    optimized.optimizedLayers = merged.size;

    // Remove duplicate rules
    const deduplicated = this.removeDuplicateRules(merged);
    optimized.removedDuplicates = this.countRemovedDuplicates(merged, deduplicated);

    // Merge similar rules
    const mergedRules = this.mergeSimilarRules(deduplicated);
    optimized.mergedRules = this.countMergedRules(deduplicated, mergedRules);

    // Measure performance after optimization
    optimized.performance.after = this.measurePerformance(mergedRules);

    return optimized;
  }

  /**
   * Generate CSS with proper layer ordering and inheritance
   */
  generateCSS(config: LayerInheritanceConfig): string {
    let css = '';

    // Generate @layer declarations
    css += this.generateLayerDeclarations(config.globalOrder);

    // Generate layer contents with inheritance
    config.globalOrder.forEach((layerName) => {
      const layer = this.layers.get(layerName);
      if (layer) {
        css += this.generateLayerCSS(layer, config);
      }
    });

    return css;
  }

  /**
   * Add a rule to a specific layer
   */
  addRule(layerName: string, selector: string, properties: Record<string, string>): void {
    const layer = this.layers.get(layerName);
    if (!layer) {
      throw new Error(`Layer "${layerName}" not found`);
    }

    const rule: LayerRule = {
      selector,
      properties,
      layer: layerName,
      specificity: this.calculateSpecificity(selector),
      source: 'user'
    };

    layer.rules.set(this.generateRuleKey(selector, properties), rule);
  }

  /**
   * Remove a rule from a layer
   */
  removeRule(layerName: string, selector: string, property?: string): void {
    const layer = this.layers.get(layerName);
    if (!layer) return;

    if (property) {
      // Remove specific property
      layer.rules.forEach((rule, key) => {
        if (rule.selector === selector && rule.properties[property]) {
          delete rule.properties[property];
          if (Object.keys(rule.properties).length === 0) {
            layer.rules.delete(key);
          }
        }
      });
    } else {
      // Remove entire rule
      layer.rules.forEach((rule, key) => {
        if (rule.selector === selector) {
          layer.rules.delete(key);
        }
      });
    }
  }

  /**
   * Get effective styles for a selector considering layer cascade
   */
  getEffectiveStyles(selector: string): Record<string, string> {
    const effectiveStyles: Record<string, string> = {};
    const applicableRules: LayerRule[] = [];

    // Collect all applicable rules from all layers
    this.layers.forEach((layer) => {
      layer.rules.forEach((rule) => {
        if (this.selectorMatches(rule.selector, selector)) {
          applicableRules.push(rule);
        }
      });
    });

    // Sort by layer order and specificity
    applicableRules.sort((a, b) => {
      const layerA = this.layers.get(a.layer)!;
      const layerB = this.layers.get(b.layer)!;

      if (layerA.order !== layerB.order) {
        return layerA.order - layerB.order;
      }

      return a.specificity - b.specificity;
    });

    // Apply rules in cascade order
    applicableRules.forEach((rule) => {
      Object.assign(effectiveStyles, rule.properties);
    });

    return effectiveStyles;
  }

  private setupInheritance(hierarchy: LayerHierarchy): void {
    hierarchy.layers.forEach((layer) => {
      if (layer.parent) {
        const parentLayer = hierarchy.layers.get(layer.parent);
        if (parentLayer) {
          this.inheritFromParent(layer, parentLayer, hierarchy.inheritance);
        }
      }
    });
  }

  private inheritFromParent(
    child: LayerDefinition,
    parent: LayerDefinition,
    inheritance: LayerInheritance
  ): void {
    const inheritanceRules = inheritance.rules.get(child.name);
    if (!inheritanceRules) return;

    switch (inheritanceRules.cascade) {
      case 'inherit':
        this.inheritRules(child, parent, inheritanceRules);
        break;
      case 'override':
        this.overrideRules(child, parent, inheritanceRules);
        break;
      case 'merge':
        this.mergeRules(child, parent, inheritanceRules);
        break;
    }
  }

  private inheritRules(
    child: LayerDefinition,
    parent: LayerDefinition,
    rules: InheritanceRules
  ): void {
    parent.rules.forEach((parentRule, key) => {
      if (this.shouldInheritRule(parentRule, rules)) {
        const inheritedRule: LayerRule = {
          ...parentRule,
          layer: child.name,
          source: 'inherited'
        };
        child.rules.set(key, inheritedRule);
      }
    });
  }

  private overrideRules(
    child: LayerDefinition,
    parent: LayerDefinition,
    rules: InheritanceRules
  ): void {
    // Child rules take precedence, but inherit missing ones
    parent.rules.forEach((parentRule, key) => {
      if (!child.rules.has(key) && this.shouldInheritRule(parentRule, rules)) {
        const inheritedRule: LayerRule = {
          ...parentRule,
          layer: child.name,
          source: 'inherited'
        };
        child.rules.set(key, inheritedRule);
      }
    });
  }

  private mergeRules(
    child: LayerDefinition,
    parent: LayerDefinition,
    rules: InheritanceRules
  ): void {
    parent.rules.forEach((parentRule, key) => {
      const childRule = child.rules.get(key);
      if (childRule && this.shouldInheritRule(parentRule, rules)) {
        // Merge properties
        const mergedProperties = {
          ...parentRule.properties,
          ...childRule.properties
        };
        childRule.properties = mergedProperties;
      } else if (!childRule && this.shouldInheritRule(parentRule, rules)) {
        const inheritedRule: LayerRule = {
          ...parentRule,
          layer: child.name,
          source: 'inherited'
        };
        child.rules.set(key, inheritedRule);
      }
    });
  }

  private shouldInheritRule(rule: LayerRule, inheritanceRules: InheritanceRules): boolean {
    // Check if rule matches inheritance criteria
    if (inheritanceRules.selectors && inheritanceRules.selectors.length > 0) {
      const matches = inheritanceRules.selectors.some(pattern =>
        this.selectorMatches(pattern, rule.selector)
      );
      if (!matches) return false;
    }

    if (inheritanceRules.properties && inheritanceRules.properties.length > 0) {
      const hasMatchingProperty = inheritanceRules.properties.some(prop =>
        Object.keys(rule.properties).includes(prop)
      );
      if (!hasMatchingProperty) return false;
    }

    return true;
  }

  private detectConflicts(rules: LayerRule[]): LayerConflict[] {
    const conflicts: LayerConflict[] = [];
    const rulesBySelector = new Map<string, LayerRule[]>();

    // Group rules by selector
    rules.forEach((rule) => {
      const existing = rulesBySelector.get(rule.selector) || [];
      existing.push(rule);
      rulesBySelector.set(rule.selector, existing);
    });

    // Find conflicts within each selector group
    rulesBySelector.forEach((selectorRules, selector) => {
      const propertyConflicts = this.findPropertyConflicts(selectorRules);
      conflicts.push(...propertyConflicts);
    });

    return conflicts;
  }

  private findPropertyConflicts(rules: LayerRule[]): LayerConflict[] {
    const conflicts: LayerConflict[] = [];
    const propertiesByName = new Map<string, LayerRule[]>();

    // Group rules by property
    rules.forEach((rule) => {
      Object.keys(rule.properties).forEach((property) => {
        const existing = propertiesByName.get(property) || [];
        existing.push(rule);
        propertiesByName.set(property, existing);
      });
    });

    // Find conflicts for each property
    propertiesByName.forEach((propertyRules, property) => {
      if (propertyRules.length > 1) {
        const conflict: LayerConflict = {
          property,
          selector: propertyRules[0].selector,
          conflictingLayers: propertyRules.map(r => r.layer),
          values: propertyRules.map(r => ({
            layer: r.layer,
            value: r.properties[property],
            specificity: r.specificity
          }))
        };
        conflicts.push(conflict);
      }
    });

    return conflicts;
  }

  private resolveConflict(conflict: LayerConflict): ResolvedLayerRule {
    // Default resolution: highest layer order wins
    const layerOrders = conflict.values.map(v => ({
      ...v,
      order: this.layers.get(v.layer)?.order || 0
    }));

    layerOrders.sort((a, b) => b.order - a.order);
    const winner = layerOrders[0];

    return {
      layer: winner.layer,
      selector: conflict.selector,
      property: conflict.property,
      value: winner.value,
      resolution: 'winner'
    };
  }

  private generateLayerDeclarations(order: string[]): string {
    return `@layer ${order.join(', ')};\n\n`;
  }

  private generateLayerCSS(layer: LayerDefinition, config: LayerInheritanceConfig): string {
    let css = `@layer ${layer.name} {\n`;

    layer.rules.forEach((rule) => {
      css += `  ${rule.selector} {\n`;
      Object.entries(rule.properties).forEach(([property, value]) => {
        css += `    ${property}: ${value};\n`;
      });
      css += `  }\n`;
    });

    css += `}\n\n`;
    return css;
  }

  private generateResolvedCSS(resolutions: ResolvedLayerRule[]): string {
    let css = '';
    const rulesBySelector = new Map<string, Map<string, string>>();

    // Group resolved rules by selector
    resolutions.forEach((resolution) => {
      const selectorRules = rulesBySelector.get(resolution.selector) || new Map();
      selectorRules.set(resolution.property, resolution.value);
      rulesBySelector.set(resolution.selector, selectorRules);
    });

    // Generate CSS
    rulesBySelector.forEach((properties, selector) => {
      css += `${selector} {\n`;
      properties.forEach((value, property) => {
        css += `  ${property}: ${value};\n`;
      });
      css += `}\n`;
    });

    return css;
  }

  private calculateSpecificity(selector: string): number {
    // Simplified specificity calculation
    let specificity = 0;
    specificity += (selector.match(/#/g) || []).length * 100; // IDs
    specificity += (selector.match(/\./g) || []).length * 10;  // Classes
    specificity += (selector.match(/[a-zA-Z]/g) || []).length; // Elements
    return specificity;
  }

  private generateRuleKey(selector: string, properties: Record<string, string>): string {
    return `${selector}:${Object.keys(properties).sort().join(',')}`;
  }

  private selectorMatches(pattern: string, selector: string): boolean {
    // Simplified selector matching - in real implementation would use proper CSS selector matching
    return pattern === selector || selector.includes(pattern);
  }

  private mergeCompatibleLayers(layers: Map<string, LayerDefinition>): Map<string, LayerDefinition> {
    // Implementation for merging compatible layers
    return new Map(layers);
  }

  private removeDuplicateRules(layers: Map<string, LayerDefinition>): Map<string, LayerDefinition> {
    // Implementation for removing duplicate rules
    return new Map(layers);
  }

  private mergeSimilarRules(layers: Map<string, LayerDefinition>): Map<string, LayerDefinition> {
    // Implementation for merging similar rules
    return new Map(layers);
  }

  private countRemovedDuplicates(before: Map<string, LayerDefinition>, after: Map<string, LayerDefinition>): number {
    // Count removed duplicates
    return 0;
  }

  private countMergedRules(before: Map<string, LayerDefinition>, after: Map<string, LayerDefinition>): number {
    // Count merged rules
    return 0;
  }

  private measurePerformance(layers: Map<string, LayerDefinition>): PerformanceMetrics {
    let ruleCount = 0;
    layers.forEach(layer => {
      ruleCount += layer.rules.size;
    });

    return {
      renderTime: 0, // Would measure actual render time
      memoryUsage: 0, // Would measure memory usage
      ruleCount
    };
  }
}

// Supporting interfaces and types
interface LayerDefinition {
  name: string;
  order: number;
  rules: Map<string, LayerRule>;
  parent?: string;
  children: string[];
  conflicts: LayerConflict[];
}

interface LayerRule {
  selector: string;
  properties: Record<string, string>;
  layer: string;
  specificity: number;
  source: 'user' | 'inherited' | 'generated';
}

interface LayerHierarchy {
  layers: Map<string, LayerDefinition>;
  order: string[];
  inheritance: LayerInheritance;
  conflicts: LayerConflict[];
}

interface LayerInheritance {
  parentMap: Map<string, string>;
  childrenMap: Map<string, string[]>;
  rules: Map<string, InheritanceRules>;
}

interface InheritanceRules {
  properties?: string[];
  selectors?: string[];
  cascade: 'inherit' | 'override' | 'merge';
}

interface ResolvedRules {
  conflicts: LayerConflict[];
  resolutions: ResolvedLayerRule[];
  css: string;
}

interface OptimizedCascade {
  originalLayers: number;
  optimizedLayers: number;
  mergedRules: number;
  removedDuplicates: number;
  performance: {
    before: PerformanceMetrics;
    after: PerformanceMetrics;
  };
}

interface PerformanceMetrics {
  renderTime: number;
  memoryUsage: number;
  ruleCount: number;
}
