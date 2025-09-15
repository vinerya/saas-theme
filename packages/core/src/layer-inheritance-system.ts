import type {
  LayerInheritanceConfig,
  EnhancedModernCSSSupport
} from './types';
import { CascadeLayerManager } from './cascade-layer-management';

/**
 * Layer Inheritance System
 * Provides advanced inheritance capabilities for CSS layers,
 * including property inheritance, style merging, and cascade control.
 */
export class LayerInheritanceSystem {
  private layerManager: CascadeLayerManager;
  private inheritanceRules: Map<string, InheritanceRule[]> = new Map();
  private inheritanceCache: Map<string, InheritedStyles> = new Map();
  private support: EnhancedModernCSSSupport;

  constructor(support: EnhancedModernCSSSupport) {
    this.support = support;
    this.layerManager = new CascadeLayerManager(support);
  }

  /**
   * Create inheritance hierarchy from configuration
   */
  createInheritanceHierarchy(config: LayerInheritanceConfig): InheritanceHierarchy {
    const hierarchy: InheritanceHierarchy = {
      layers: new Map(),
      relationships: new Map(),
      inheritanceChains: new Map()
    };

    // Create layers with inheritance configuration
    Object.entries(config.layers).forEach(([layerName, layerConfig]) => {
      const layer = this.layerManager.registerLayer(layerName, {
        priority: layerConfig.priority,
        parent: layerConfig.parent,
        children: layerConfig.children ? new Set(layerConfig.children) : new Set(),
        inheritanceRules: layerConfig.inheritanceRules
      });

      hierarchy.layers.set(layerName, {
        layer,
        inheritanceConfig: layerConfig.inheritanceRules || {},
        computedStyles: new Map(),
        inheritedProperties: new Set()
      });

      // Set up inheritance rules
      if (layerConfig.inheritanceRules) {
        this.setupInheritanceRules(layerName, layerConfig.inheritanceRules);
      }
    });

    // Build inheritance relationships
    this.buildInheritanceRelationships(hierarchy, config);

    // Compute inheritance chains
    this.computeInheritanceChains(hierarchy);

    return hierarchy;
  }

  /**
   * Add inheritance rule for a layer
   */
  addInheritanceRule(
    layerName: string,
    rule: InheritanceRule
  ): void {
    if (!this.inheritanceRules.has(layerName)) {
      this.inheritanceRules.set(layerName, []);
    }

    this.inheritanceRules.get(layerName)!.push(rule);
    this.invalidateCache(layerName);
  }

  /**
   * Remove inheritance rule
   */
  removeInheritanceRule(
    layerName: string,
    ruleId: string
  ): boolean {
    const rules = this.inheritanceRules.get(layerName);
    if (!rules) return false;

    const index = rules.findIndex(rule => rule.id === ruleId);
    if (index === -1) return false;

    rules.splice(index, 1);
    this.invalidateCache(layerName);
    return true;
  }

  /**
   * Compute inherited styles for a layer
   */
  computeInheritedStyles(
    layerName: string,
    selector: string,
    baseStyles: Record<string, string> = {}
  ): InheritedStyles {
    const cacheKey = `${layerName}:${selector}`;

    if (this.inheritanceCache.has(cacheKey)) {
      return this.inheritanceCache.get(cacheKey)!;
    }

    const inheritedStyles: InheritedStyles = {
      selector,
      layerName,
      baseStyles: { ...baseStyles },
      inheritedStyles: {},
      computedStyles: {},
      inheritanceChain: [],
      conflicts: []
    };

    // Get inheritance chain for this layer
    const chain = this.getInheritanceChain(layerName);
    inheritedStyles.inheritanceChain = chain;

    // Apply inheritance from each layer in the chain
    chain.forEach((parentLayerName) => {
      const parentStyles = this.getLayerStyles(parentLayerName, selector);
      const inheritanceRules = this.inheritanceRules.get(layerName) || [];

      // Apply inheritance rules
      inheritanceRules.forEach((rule) => {
        if (this.ruleApplies(rule, parentLayerName, selector)) {
          const inherited = this.applyInheritanceRule(
            rule,
            parentStyles,
            inheritedStyles.inheritedStyles
          );

          // Merge inherited styles
          Object.entries(inherited).forEach(([property, value]) => {
            if (inheritedStyles.inheritedStyles[property] &&
                inheritedStyles.inheritedStyles[property] !== value) {
              // Track conflicts
              inheritedStyles.conflicts.push({
                property,
                values: [inheritedStyles.inheritedStyles[property], value],
                layers: [inheritedStyles.layerName, parentLayerName]
              });
            }
            inheritedStyles.inheritedStyles[property] = value;
          });
        }
      });
    });

    // Compute final styles (base + inherited)
    inheritedStyles.computedStyles = {
      ...inheritedStyles.inheritedStyles,
      ...inheritedStyles.baseStyles
    };

    this.inheritanceCache.set(cacheKey, inheritedStyles);
    return inheritedStyles;
  }

  /**
   * Apply inheritance to all layers
   */
  applyInheritanceToAllLayers(): Map<string, InheritedStyles[]> {
    const results = new Map<string, InheritedStyles[]>();

    // Get all layer names from the layer manager
    const layerNames = this.getAllLayerNames();

    layerNames.forEach((layerName) => {
      const layerStyles: InheritedStyles[] = [];

      // Get all selectors for this layer
      const selectors = this.getLayerSelectors(layerName);

      selectors.forEach((selector) => {
        const baseStyles = this.getLayerStyles(layerName, selector);
        const inherited = this.computeInheritedStyles(layerName, selector, baseStyles);
        layerStyles.push(inherited);
      });

      results.set(layerName, layerStyles);
    });

    return results;
  }

  /**
   * Generate CSS with inheritance applied
   */
  generateInheritedCSS(): string {
    let css = '/* CSS Layers with Inheritance */\n';

    const inheritedStyles = this.applyInheritanceToAllLayers();

    inheritedStyles.forEach((styles, layerName) => {
      css += `\n/* Layer: ${layerName} */\n`;

      if (this.support.cssLayers) {
        css += `@layer ${layerName} {\n`;

        styles.forEach((styleSet) => {
          css += `  ${styleSet.selector} {\n`;
          Object.entries(styleSet.computedStyles).forEach(([property, value]) => {
            css += `    ${property}: ${value};\n`;
          });
          css += `  }\n\n`;
        });

        css += `}\n\n`;
      } else {
        // Fallback without layers
        styles.forEach((styleSet) => {
          css += `${styleSet.selector} {\n`;
          Object.entries(styleSet.computedStyles).forEach(([property, value]) => {
            css += `  ${property}: ${value};\n`;
          });
          css += `}\n\n`;
        });
      }
    });

    return css;
  }

  /**
   * Get inheritance conflicts
   */
  getInheritanceConflicts(): InheritanceConflict[] {
    const conflicts: InheritanceConflict[] = [];

    this.inheritanceCache.forEach((styles) => {
      styles.conflicts.forEach((conflict) => {
        conflicts.push({
          id: this.generateConflictId(styles.layerName, styles.selector, conflict.property),
          layerName: styles.layerName,
          selector: styles.selector,
          property: conflict.property,
          conflictingValues: conflict.values,
          conflictingLayers: conflict.layers,
          severity: this.calculateConflictSeverity(conflict),
          resolution: this.suggestConflictResolution(conflict)
        });
      });
    });

    return conflicts;
  }

  /**
   * Resolve inheritance conflict
   */
  resolveInheritanceConflict(
    conflictId: string,
    resolution: ConflictResolutionStrategy
  ): boolean {
    const conflict = this.findConflictById(conflictId);
    if (!conflict) return false;

    const cacheKey = `${conflict.layerName}:${conflict.selector}`;
    const styles = this.inheritanceCache.get(cacheKey);
    if (!styles) return false;

    // Apply resolution strategy
    switch (resolution.strategy) {
      case 'use-first':
        styles.computedStyles[conflict.property] = conflict.conflictingValues[0];
        break;
      case 'use-last':
        styles.computedStyles[conflict.property] = conflict.conflictingValues[conflict.conflictingValues.length - 1];
        break;
      case 'use-custom':
        if (resolution.customValue) {
          styles.computedStyles[conflict.property] = resolution.customValue;
        }
        break;
      case 'merge':
        if (resolution.mergeFunction) {
          styles.computedStyles[conflict.property] = resolution.mergeFunction(conflict.conflictingValues);
        }
        break;
    }

    // Remove conflict from list
    styles.conflicts = styles.conflicts.filter(c =>
      !(c.property === conflict.property &&
        JSON.stringify(c.values) === JSON.stringify(conflict.conflictingValues))
    );

    return true;
  }

  /**
   * Clear inheritance cache
   */
  clearCache(): void {
    this.inheritanceCache.clear();
  }

  /**
   * Get inheritance debug information
   */
  getDebugInfo(): InheritanceDebugInfo {
    return {
      totalLayers: this.getAllLayerNames().length,
      inheritanceRules: Array.from(this.inheritanceRules.entries()).map(([layer, rules]) => ({
        layer,
        ruleCount: rules.length,
        rules: rules.map(rule => ({
          id: rule.id,
          type: rule.type,
          conditions: rule.conditions
        }))
      })),
      cacheSize: this.inheritanceCache.size,
      conflicts: this.getInheritanceConflicts().length,
      support: this.support.cssLayers
    };
  }

  /**
   * Get all layer names
   */
  private getAllLayerNames(): string[] {
    return Array.from(this.inheritanceRules.keys());
  }

  // Private methods

  private setupInheritanceRules(layerName: string, config: any): void {
    const rules: InheritanceRule[] = [];

    // Convert configuration to inheritance rules
    if (config.inherit) {
      if (Array.isArray(config.inherit)) {
        config.inherit.forEach((inheritConfig: any) => {
          rules.push(this.createInheritanceRule(inheritConfig));
        });
      } else {
        rules.push(this.createInheritanceRule(config.inherit));
      }
    }

    // Add property-specific inheritance rules
    if (config.properties) {
      Object.entries(config.properties).forEach(([property, propertyConfig]: [string, any]) => {
        rules.push({
          id: this.generateRuleId(),
          type: 'property',
          conditions: {
            properties: [property],
            ...propertyConfig.conditions
          },
          inheritance: propertyConfig.inheritance || 'inherit',
          transform: propertyConfig.transform,
          merge: propertyConfig.merge
        });
      });
    }

    this.inheritanceRules.set(layerName, rules);
  }

  private createInheritanceRule(config: any): InheritanceRule {
    return {
      id: this.generateRuleId(),
      type: config.type || 'all',
      conditions: config.conditions || {},
      inheritance: config.inheritance || 'inherit',
      transform: config.transform,
      merge: config.merge
    };
  }

  private buildInheritanceRelationships(
    hierarchy: InheritanceHierarchy,
    config: LayerInheritanceConfig
  ): void {
    Object.entries(config.layers).forEach(([layerName, layerConfig]) => {
      const relationships: LayerRelationship = {
        parent: layerConfig.parent,
        children: new Set(),
        ancestors: new Set(),
        descendants: new Set()
      };

      // Find children
      Object.entries(config.layers).forEach(([childName, childConfig]) => {
        if (childConfig.parent === layerName) {
          relationships.children.add(childName);
        }
      });

      // Compute ancestors and descendants
      this.computeAncestors(layerName, config.layers, relationships.ancestors);
      this.computeDescendants(layerName, config.layers, relationships.descendants);

      hierarchy.relationships.set(layerName, relationships);
    });
  }

  private computeInheritanceChains(hierarchy: InheritanceHierarchy): void {
    hierarchy.layers.forEach((layerInfo, layerName) => {
      const chain = this.getInheritanceChain(layerName);
      hierarchy.inheritanceChains.set(layerName, chain);
    });
  }

  private getInheritanceChain(layerName: string): string[] {
    const chain: string[] = [];
    const visited = new Set<string>();

    const buildChain = (currentLayer: string) => {
      if (visited.has(currentLayer)) return;
      visited.add(currentLayer);

      const relationships = this.getLayerRelationships(currentLayer);
      if (relationships?.parent) {
        buildChain(relationships.parent);
        chain.push(relationships.parent);
      }
    };

    buildChain(layerName);
    return chain;
  }

  private getLayerRelationships(layerName: string): LayerRelationship | undefined {
    // This would get relationships from the hierarchy
    // For now, return undefined as a placeholder
    return undefined;
  }

  private ruleApplies(
    rule: InheritanceRule,
    parentLayerName: string,
    selector: string
  ): boolean {
    // Check if inheritance rule applies to this context
    if (rule.conditions.layers && !rule.conditions.layers.includes(parentLayerName)) {
      return false;
    }

    if (rule.conditions.selectors && !rule.conditions.selectors.some(s => selector.includes(s))) {
      return false;
    }

    return true;
  }

  private applyInheritanceRule(
    rule: InheritanceRule,
    parentStyles: Record<string, string>,
    currentInherited: Record<string, string>
  ): Record<string, string> {
    const result: Record<string, string> = {};

    switch (rule.inheritance) {
      case 'inherit':
        // Inherit all or specific properties
        if (rule.conditions.properties) {
          rule.conditions.properties.forEach(property => {
            if (parentStyles[property]) {
              result[property] = parentStyles[property];
            }
          });
        } else {
          Object.assign(result, parentStyles);
        }
        break;

      case 'initial':
        // Reset to initial values
        if (rule.conditions.properties) {
          rule.conditions.properties.forEach(property => {
            result[property] = 'initial';
          });
        }
        break;

      case 'unset':
        // Unset properties
        if (rule.conditions.properties) {
          rule.conditions.properties.forEach(property => {
            result[property] = 'unset';
          });
        }
        break;

      case 'custom':
        // Apply custom transformation
        if (rule.transform) {
          Object.entries(parentStyles).forEach(([property, value]) => {
            if (!rule.conditions.properties || rule.conditions.properties.includes(property)) {
              result[property] = rule.transform!(value, property, parentStyles);
            }
          });
        }
        break;
    }

    // Apply merge strategy if specified
    if (rule.merge && Object.keys(currentInherited).length > 0) {
      return this.mergeStyles(currentInherited, result, rule.merge);
    }

    return result;
  }

  private mergeStyles(
    existing: Record<string, string>,
    incoming: Record<string, string>,
    mergeStrategy: MergeStrategy
  ): Record<string, string> {
    const merged = { ...existing };

    Object.entries(incoming).forEach(([property, value]) => {
      if (existing[property]) {
        switch (mergeStrategy) {
          case 'override':
            merged[property] = value;
            break;
          case 'append':
            merged[property] = `${existing[property]} ${value}`;
            break;
          case 'prepend':
            merged[property] = `${value} ${existing[property]}`;
            break;
          case 'combine':
            merged[property] = this.combineValues(existing[property], value, property);
            break;
        }
      } else {
        merged[property] = value;
      }
    });

    return merged;
  }

  private combineValues(existing: string, incoming: string, property: string): string {
    // Property-specific combination logic
    switch (property) {
      case 'transform':
        return `${existing} ${incoming}`;
      case 'box-shadow':
      case 'text-shadow':
        return `${existing}, ${incoming}`;
      case 'background':
      case 'background-image':
        return `${incoming}, ${existing}`;
      default:
        return incoming; // Default to override
    }
  }

  private getLayerStyles(layerName: string, selector: string): Record<string, string> {
    // Get styles for a specific layer and selector
    // This would interface with the layer manager
    return {};
  }

  private getLayerSelectors(layerName: string): string[] {
    // Get all selectors for a layer
    // This would interface with the layer manager
    return [];
  }

  private computeAncestors(
    layerName: string,
    layers: Record<string, any>,
    ancestors: Set<string>
  ): void {
    const layer = layers[layerName];
    if (layer?.parent && !ancestors.has(layer.parent)) {
      ancestors.add(layer.parent);
      this.computeAncestors(layer.parent, layers, ancestors);
    }
  }

  private computeDescendants(
    layerName: string,
    layers: Record<string, any>,
    descendants: Set<string>
  ): void {
    Object.entries(layers).forEach(([childName, childConfig]) => {
      if (childConfig.parent === layerName && !descendants.has(childName)) {
        descendants.add(childName);
        this.computeDescendants(childName, layers, descendants);
      }
    });
  }

  private invalidateCache(layerName: string): void {
    // Remove cache entries for this layer and its descendants
    const keysToRemove: string[] = [];

    this.inheritanceCache.forEach((_, key) => {
      if (key.startsWith(`${layerName}:`)) {
        keysToRemove.push(key);
      }
    });

    keysToRemove.forEach(key => {
      this.inheritanceCache.delete(key);
    });
  }

  private calculateConflictSeverity(conflict: StyleConflict): 'low' | 'medium' | 'high' {
    // Calculate severity based on property importance and value differences
    const importantProperties = ['color', 'background-color', 'font-size', 'display'];

    if (importantProperties.includes(conflict.property)) {
      return 'high';
    }

    if (conflict.values.length > 2) {
      return 'medium';
    }

    return 'low';
  }

  private suggestConflictResolution(conflict: StyleConflict): ConflictResolutionStrategy {
    // Suggest resolution based on property type and values
    return {
      strategy: 'use-last',
      reason: 'Use the most specific layer value'
    };
  }

  private findConflictById(conflictId: string): InheritanceConflict | null {
    const conflicts = this.getInheritanceConflicts();
    return conflicts.find(c => c.id === conflictId) || null;
  }

  private generateRuleId(): string {
    return `rule-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateConflictId(layerName: string, selector: string, property: string): string {
    return `${layerName}:${selector}:${property}`;
  }
}

// Supporting interfaces and types
interface InheritanceHierarchy {
  layers: Map<string, LayerInheritanceInfo>;
  relationships: Map<string, LayerRelationship>;
  inheritanceChains: Map<string, string[]>;
}

interface LayerInheritanceInfo {
  layer: any; // LayerInstance from cascade manager
  inheritanceConfig: any;
  computedStyles: Map<string, string>;
  inheritedProperties: Set<string>;
}

interface LayerRelationship {
  parent?: string;
  children: Set<string>;
  ancestors: Set<string>;
  descendants: Set<string>;
}

interface InheritanceRule {
  id: string;
  type: 'all' | 'property' | 'selector' | 'conditional';
  conditions: {
    properties?: string[];
    selectors?: string[];
    layers?: string[];
    mediaQueries?: string[];
  };
  inheritance: 'inherit' | 'initial' | 'unset' | 'custom';
  transform?: (value: string, property: string, allStyles: Record<string, string>) => string;
  merge?: MergeStrategy;
}

interface InheritedStyles {
  selector: string;
  layerName: string;
  baseStyles: Record<string, string>;
  inheritedStyles: Record<string, string>;
  computedStyles: Record<string, string>;
  inheritanceChain: string[];
  conflicts: StyleConflict[];
}

interface StyleConflict {
  property: string;
  values: string[];
  layers: string[];
}

interface InheritanceConflict {
  id: string;
  layerName: string;
  selector: string;
  property: string;
  conflictingValues: string[];
  conflictingLayers: string[];
  severity: 'low' | 'medium' | 'high';
  resolution: ConflictResolutionStrategy;
}

interface ConflictResolutionStrategy {
  strategy: 'use-first' | 'use-last' | 'use-custom' | 'merge';
  customValue?: string;
  mergeFunction?: (values: string[]) => string;
  reason?: string;
}

interface InheritanceDebugInfo {
  totalLayers: number;
  inheritanceRules: Array<{
    layer: string;
    ruleCount: number;
    rules: Array<{
      id: string;
      type: string;
      conditions: any;
    }>;
  }>;
  cacheSize: number;
  conflicts: number;
  support: boolean;
}

type MergeStrategy = 'override' | 'append' | 'prepend' | 'combine';

// Utility functions
export function createInheritanceSystem(support: EnhancedModernCSSSupport): LayerInheritanceSystem {
  return new LayerInheritanceSystem(support);
}

export function generateInheritedCSS(
  config: LayerInheritanceConfig,
  support: EnhancedModernCSSSupport
): string {
  const system = new LayerInheritanceSystem(support);
  system.createInheritanceHierarchy(config);
  return system.generateInheritedCSS();
}

export function resolveInheritanceConflicts(
  system: LayerInheritanceSystem,
  strategy: ConflictResolutionStrategy = { strategy: 'use-last' }
): number {
  const conflicts = system.getInheritanceConflicts();
  let resolved = 0;

  conflicts.forEach(conflict => {
    if (system.resolveInheritanceConflict(conflict.id, strategy)) {
      resolved++;
    }
  });

  return resolved;
}
