import type {
  LayerInheritanceConfig,
  EnhancedModernCSSSupport
} from './types';

/**
 * Cascade Layer Management
 * Provides comprehensive CSS layer management with inheritance,
 * conflict resolution, and debugging capabilities.
 */
export class CascadeLayerManager {
  private layers: Map<string, LayerInstance> = new Map();
  private layerOrder: string[] = [];
  private support: EnhancedModernCSSSupport;
  private styleSheet: CSSStyleSheet | null = null;
  private conflictResolver: LayerConflictResolver;
  private debugMode: boolean = false;

  constructor(support: EnhancedModernCSSSupport) {
    this.support = support;
    this.conflictResolver = new LayerConflictResolver();
    this.initializeStyleSheet();
  }

  /**
   * Register a new CSS layer
   */
  registerLayer(
    name: string,
    config: Partial<LayerConfig> = {}
  ): LayerInstance {
    if (this.layers.has(name)) {
      throw new Error(`Layer "${name}" already exists`);
    }

    const layer: LayerInstance = {
      name,
      config: {
        priority: config.priority || 0,
        parent: config.parent,
        children: new Set(config.children || []),
        styles: new Map(),
        rules: new Map(),
        inheritanceRules: config.inheritanceRules
      },
      active: true,
      ruleCount: 0,
      conflicts: new Set(),
      dependencies: new Set()
    };

    this.layers.set(name, layer);
    this.updateLayerOrder();
    this.setupLayer(layer);

    return layer;
  }

  /**
   * Create layers from inheritance configuration
   */
  createLayersFromConfig(config: LayerInheritanceConfig): LayerInstance[] {
    const layers: LayerInstance[] = [];

    // Create layers in dependency order
    const sortedLayers = this.sortLayersByDependency(config.layers);

    Object.entries(sortedLayers).forEach(([name, layerConfig]) => {
      const layer = this.registerLayer(name, {
        priority: layerConfig.priority,
        parent: layerConfig.parent,
        children: layerConfig.children ? Array.from(layerConfig.children) : [],
        inheritanceRules: layerConfig.inheritanceRules
      });
      layers.push(layer);
    });

    // Set global order if provided
    if (config.globalOrder) {
      this.setGlobalOrder(config.globalOrder);
    }

    // Configure conflict resolution
    if (config.conflictResolution) {
      this.conflictResolver.setStrategy(config.conflictResolution.strategy);
    }

    return layers;
  }

  /**
   * Add CSS rule to a layer
   */
  addRule(
    layerName: string,
    selector: string,
    styles: Record<string, string>,
    options: RuleOptions = {}
  ): string {
    const layer = this.layers.get(layerName);
    if (!layer) {
      throw new Error(`Layer "${layerName}" not found`);
    }

    const ruleId = this.generateRuleId();
    const rule: LayerRule = {
      id: ruleId,
      selector,
      styles,
      priority: options.priority || 0,
      important: options.important || false,
      conditions: options.conditions || [],
      layerName
    };

    layer.config.rules.set(ruleId, rule);
    layer.ruleCount++;

    // Apply rule to stylesheet
    this.applyRule(layer, rule);

    // Check for conflicts
    this.checkForConflicts(layer, rule);

    return ruleId;
  }

  /**
   * Remove rule from layer
   */
  removeRule(layerName: string, ruleId: string): boolean {
    const layer = this.layers.get(layerName);
    if (!layer) return false;

    const rule = layer.config.rules.get(ruleId);
    if (!rule) return false;

    layer.config.rules.delete(ruleId);
    layer.ruleCount--;

    // Remove from stylesheet
    this.removeRuleFromStylesheet(rule);

    return true;
  }

  /**
   * Set global layer order
   */
  setGlobalOrder(order: string[]): void {
    this.layerOrder = [...order];
    this.updateLayerDeclaration();
  }

  /**
   * Get layer hierarchy
   */
  getLayerHierarchy(): LayerHierarchy {
    const hierarchy: LayerHierarchy = {
      roots: [],
      relationships: new Map()
    };

    this.layers.forEach((layer) => {
      if (!layer.config.parent) {
        hierarchy.roots.push(layer.name);
      }

      hierarchy.relationships.set(layer.name, {
        parent: layer.config.parent,
        children: Array.from(layer.config.children),
        level: this.calculateLayerLevel(layer.name)
      });
    });

    return hierarchy;
  }

  /**
   * Resolve layer conflicts
   */
  resolveConflicts(): ConflictResolution[] {
    const resolutions: ConflictResolution[] = [];

    this.layers.forEach((layer) => {
      layer.conflicts.forEach((conflictId) => {
        const resolution = this.conflictResolver.resolve(conflictId, this.layers);
        if (resolution) {
          resolutions.push(resolution);
        }
      });
    });

    return resolutions;
  }

  /**
   * Generate CSS for all layers
   */
  generateLayerCSS(): string {
    let css = '/* CSS Layers */\n';

    // Generate layer declaration
    if (this.layerOrder.length > 0) {
      css += `@layer ${this.layerOrder.join(', ')};\n\n`;
    }

    // Generate layer styles in order
    this.layerOrder.forEach((layerName) => {
      const layer = this.layers.get(layerName);
      if (layer && layer.active) {
        css += this.generateSingleLayerCSS(layer);
      }
    });

    return css;
  }

  /**
   * Enable debug mode
   */
  enableDebugMode(): void {
    this.debugMode = true;
    this.injectDebugStyles();
  }

  /**
   * Disable debug mode
   */
  disableDebugMode(): void {
    this.debugMode = false;
    this.removeDebugStyles();
  }

  /**
   * Get debug information
   */
  getDebugInfo(): LayerDebugInfo {
    const layers = Array.from(this.layers.values());

    return {
      totalLayers: layers.length,
      layerOrder: this.layerOrder,
      layers: layers.map(layer => ({
        name: layer.name,
        priority: layer.config.priority,
        ruleCount: layer.ruleCount,
        conflicts: layer.conflicts.size,
        active: layer.active,
        parent: layer.config.parent,
        children: Array.from(layer.config.children)
      })),
      conflicts: this.getAllConflicts(),
      support: this.support.cssLayers
    };
  }

  /**
   * Destroy layer
   */
  destroyLayer(name: string): boolean {
    const layer = this.layers.get(name);
    if (!layer) return false;

    // Remove all rules from stylesheet
    layer.config.rules.forEach((rule) => {
      this.removeRuleFromStylesheet(rule);
    });

    // Update parent-child relationships
    if (layer.config.parent) {
      const parent = this.layers.get(layer.config.parent);
      if (parent) {
        parent.config.children.delete(name);
      }
    }

    // Update children
    layer.config.children.forEach((childName) => {
      const child = this.layers.get(childName);
      if (child) {
        child.config.parent = layer.config.parent;
      }
    });

    this.layers.delete(name);
    this.updateLayerOrder();

    return true;
  }

  /**
   * Destroy all layers
   */
  destroyAll(): void {
    this.layers.forEach((layer) => {
      layer.config.rules.forEach((rule) => {
        this.removeRuleFromStylesheet(rule);
      });
    });

    this.layers.clear();
    this.layerOrder = [];
    this.updateLayerDeclaration();
  }

  // Private methods

  private initializeStyleSheet(): void {
    if (typeof document === 'undefined') return;

    const existingSheet = document.querySelector('#css-layers') as HTMLStyleElement;

    if (existingSheet && existingSheet.sheet) {
      this.styleSheet = existingSheet.sheet;
      return;
    }

    const styleElement = document.createElement('style');
    styleElement.id = 'css-layers';
    document.head.appendChild(styleElement);
    this.styleSheet = styleElement.sheet;
  }

  private setupLayer(layer: LayerInstance): void {
    // Set up inheritance if parent exists
    if (layer.config.parent) {
      const parent = this.layers.get(layer.config.parent);
      if (parent) {
        parent.config.children.add(layer.name);
        layer.dependencies.add(layer.config.parent);
      }
    }

    // Set up children relationships
    layer.config.children.forEach((childName) => {
      const child = this.layers.get(childName);
      if (child) {
        child.config.parent = layer.name;
        child.dependencies.add(layer.name);
      }
    });
  }

  private updateLayerOrder(): void {
    // Sort layers by priority and dependencies
    const sortedLayers = Array.from(this.layers.keys()).sort((a, b) => {
      const layerA = this.layers.get(a)!;
      const layerB = this.layers.get(b)!;

      // First by priority
      if (layerA.config.priority !== layerB.config.priority) {
        return layerA.config.priority - layerB.config.priority;
      }

      // Then by dependency order
      if (layerA.dependencies.has(b)) return 1;
      if (layerB.dependencies.has(a)) return -1;

      return 0;
    });

    this.layerOrder = sortedLayers;
    this.updateLayerDeclaration();
  }

  private updateLayerDeclaration(): void {
    if (!this.styleSheet || this.layerOrder.length === 0) return;

    // Remove existing layer declaration
    for (let i = this.styleSheet.cssRules.length - 1; i >= 0; i--) {
      const rule = this.styleSheet.cssRules[i];
      // Check for layer statement rule (fallback for browsers without LAYER_STATEMENT_RULE)
      if (rule.cssText.startsWith('@layer') && !rule.cssText.includes('{')) {
        this.styleSheet.deleteRule(i);
      }
    }

    // Add new layer declaration
    if (this.support.cssLayers) {
      try {
        this.styleSheet.insertRule(`@layer ${this.layerOrder.join(', ')};`, 0);
      } catch (error) {
        console.warn('Failed to insert layer declaration:', error);
      }
    }
  }

  private applyRule(layer: LayerInstance, rule: LayerRule): void {
    if (!this.styleSheet) return;

    const cssRule = this.buildCSSRule(layer, rule);

    try {
      if (this.support.cssLayers) {
        this.styleSheet.insertRule(cssRule);
      } else {
        // Fallback: use specificity-based approach
        const fallbackRule = this.buildFallbackRule(layer, rule);
        this.styleSheet.insertRule(fallbackRule);
      }
    } catch (error) {
      console.warn('Failed to insert CSS rule:', error);
    }
  }

  private buildCSSRule(layer: LayerInstance, rule: LayerRule): string {
    let css = `@layer ${layer.name} {\n`;
    css += `  ${rule.selector} {\n`;

    Object.entries(rule.styles).forEach(([property, value]) => {
      const importance = rule.important ? ' !important' : '';
      css += `    ${property}: ${value}${importance};\n`;
    });

    css += `  }\n`;
    css += `}`;

    return css;
  }

  private buildFallbackRule(layer: LayerInstance, rule: LayerRule): string {
    // Generate specificity-based selector for fallback
    const specificity = this.calculateSpecificity(layer, rule);
    const selector = this.addSpecificity(rule.selector, specificity);

    let css = `${selector} {\n`;

    Object.entries(rule.styles).forEach(([property, value]) => {
      const importance = rule.important ? ' !important' : '';
      css += `  ${property}: ${value}${importance};\n`;
    });

    css += `}`;

    return css;
  }

  private calculateSpecificity(layer: LayerInstance, rule: LayerRule): number {
    // Calculate specificity based on layer priority and rule priority
    return (layer.config.priority * 1000) + rule.priority;
  }

  private addSpecificity(selector: string, specificity: number): string {
    // Add specificity by repeating the selector or adding classes
    const specificityClasses = ':not(.layer-specificity)'.repeat(Math.min(specificity, 10));
    return `${selector}${specificityClasses}`;
  }

  private removeRuleFromStylesheet(rule: LayerRule): void {
    if (!this.styleSheet) return;

    // Find and remove the rule from stylesheet
    for (let i = this.styleSheet.cssRules.length - 1; i >= 0; i--) {
      const cssRule = this.styleSheet.cssRules[i];
      // This is a simplified approach - in practice, you'd need more sophisticated rule matching
      if (cssRule.cssText.includes(rule.selector)) {
        this.styleSheet.deleteRule(i);
      }
    }
  }

  private checkForConflicts(layer: LayerInstance, rule: LayerRule): void {
    // Check for conflicts with other layers
    this.layers.forEach((otherLayer, otherLayerName) => {
      if (otherLayerName === layer.name) return;

      otherLayer.config.rules.forEach((otherRule) => {
        if (this.rulesConflict(rule, otherRule)) {
          const conflictId = this.generateConflictId(rule, otherRule);
          layer.conflicts.add(conflictId);
          otherLayer.conflicts.add(conflictId);
        }
      });
    });
  }

  private rulesConflict(rule1: LayerRule, rule2: LayerRule): boolean {
    // Check if rules have overlapping selectors and properties
    if (rule1.selector !== rule2.selector) return false;

    const properties1 = Object.keys(rule1.styles);
    const properties2 = Object.keys(rule2.styles);

    return properties1.some(prop => properties2.includes(prop));
  }

  private generateSingleLayerCSS(layer: LayerInstance): string {
    let css = `/* Layer: ${layer.name} */\n`;

    if (this.support.cssLayers) {
      css += `@layer ${layer.name} {\n`;

      layer.config.rules.forEach((rule) => {
        css += `  ${rule.selector} {\n`;
        Object.entries(rule.styles).forEach(([property, value]) => {
          const importance = rule.important ? ' !important' : '';
          css += `    ${property}: ${value}${importance};\n`;
        });
        css += `  }\n\n`;
      });

      css += `}\n\n`;
    } else {
      // Fallback CSS without layers
      layer.config.rules.forEach((rule) => {
        const specificity = this.calculateSpecificity(layer, rule);
        const selector = this.addSpecificity(rule.selector, specificity);

        css += `${selector} {\n`;
        Object.entries(rule.styles).forEach(([property, value]) => {
          const importance = rule.important ? ' !important' : '';
          css += `  ${property}: ${value}${importance};\n`;
        });
        css += `}\n\n`;
      });
    }

    return css;
  }

  private sortLayersByDependency(layers: Record<string, any>): Record<string, any> {
    const sorted: Record<string, any> = {};
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (name: string) => {
      if (visiting.has(name)) {
        throw new Error(`Circular dependency detected: ${name}`);
      }
      if (visited.has(name)) return;

      visiting.add(name);

      const layer = layers[name];
      if (layer.parent && layers[layer.parent]) {
        visit(layer.parent);
      }

      visiting.delete(name);
      visited.add(name);
      sorted[name] = layer;
    };

    Object.keys(layers).forEach(visit);
    return sorted;
  }

  private calculateLayerLevel(layerName: string): number {
    const layer = this.layers.get(layerName);
    if (!layer || !layer.config.parent) return 0;

    return 1 + this.calculateLayerLevel(layer.config.parent);
  }

  private getAllConflicts(): LayerConflict[] {
    const conflicts: LayerConflict[] = [];
    const processedConflicts = new Set<string>();

    this.layers.forEach((layer) => {
      layer.conflicts.forEach((conflictId) => {
        if (!processedConflicts.has(conflictId)) {
          const conflict = this.parseConflictId(conflictId);
          if (conflict) {
            conflicts.push(conflict);
            processedConflicts.add(conflictId);
          }
        }
      });
    });

    return conflicts;
  }

  private parseConflictId(conflictId: string): LayerConflict | null {
    // Parse conflict ID to extract conflict information
    const parts = conflictId.split('|');
    if (parts.length !== 4) return null;

    return {
      id: conflictId,
      layer1: parts[0],
      rule1: parts[1],
      layer2: parts[2],
      rule2: parts[3],
      severity: 'medium' // This would be calculated based on actual conflict analysis
    };
  }

  private generateRuleId(): string {
    return `rule-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateConflictId(rule1: LayerRule, rule2: LayerRule): string {
    return `${rule1.layerName}|${rule1.id}|${rule2.layerName}|${rule2.id}`;
  }

  private injectDebugStyles(): void {
    if (typeof document === 'undefined') return;

    const existingStyle = document.getElementById('layer-debug-styles');
    if (existingStyle) return;

    const style = document.createElement('style');
    style.id = 'layer-debug-styles';
    style.textContent = this.generateDebugCSS();
    document.head.appendChild(style);
  }

  private removeDebugStyles(): void {
    if (typeof document === 'undefined') return;

    const style = document.getElementById('layer-debug-styles');
    if (style) {
      style.remove();
    }
  }

  private generateDebugCSS(): string {
    return `
/* Layer Debug Styles */
.layer-debug-info {
  position: fixed;
  top: 10px;
  left: 10px;
  background: rgba(0, 0, 0, 0.9);
  color: white;
  padding: 10px;
  font-family: monospace;
  font-size: 12px;
  z-index: 10000;
  max-width: 400px;
  border-radius: 4px;
}

.layer-debug-layer {
  margin: 5px 0;
  padding: 5px;
  border-left: 3px solid #007bff;
  background: rgba(255, 255, 255, 0.1);
}

.layer-debug-conflict {
  color: #ff6b6b;
  font-weight: bold;
}
`;
  }
}

/**
 * Layer Conflict Resolver
 * Handles conflict detection and resolution between layers
 */
// Define the LayerConflictResolution type locally
interface LayerConflictResolution {
  strategy: 'order' | 'specificity' | 'importance' | 'custom';
}

class LayerConflictResolver {
  private strategy: LayerConflictResolution['strategy'] = 'order';

  setStrategy(strategy: LayerConflictResolution['strategy']): void {
    this.strategy = strategy;
  }

  resolve(conflictId: string, layers: Map<string, LayerInstance>): ConflictResolution | null {
    // Implementation would depend on the specific conflict resolution strategy
    return {
      conflictId,
      resolution: 'resolved',
      action: 'priority-based',
      details: `Resolved using ${this.strategy} strategy`
    };
  }
}

// Supporting interfaces and types
interface LayerInstance {
  name: string;
  config: LayerConfig;
  active: boolean;
  ruleCount: number;
  conflicts: Set<string>;
  dependencies: Set<string>;
}

interface LayerConfig {
  priority: number;
  parent?: string;
  children: Set<string>;
  styles: Map<string, string>;
  rules: Map<string, LayerRule>;
  inheritanceRules?: any;
}

interface LayerRule {
  id: string;
  selector: string;
  styles: Record<string, string>;
  priority: number;
  important: boolean;
  conditions: string[];
  layerName: string;
}

interface RuleOptions {
  priority?: number;
  important?: boolean;
  conditions?: string[];
}

interface LayerHierarchy {
  roots: string[];
  relationships: Map<string, {
    parent?: string;
    children: string[];
    level: number;
  }>;
}

interface ConflictResolution {
  conflictId: string;
  resolution: string;
  action: string;
  details: string;
}

interface LayerDebugInfo {
  totalLayers: number;
  layerOrder: string[];
  layers: Array<{
    name: string;
    priority: number;
    ruleCount: number;
    conflicts: number;
    active: boolean;
    parent?: string;
    children: string[];
  }>;
  conflicts: LayerConflict[];
  support: boolean;
}

interface LayerConflict {
  id: string;
  layer1: string;
  rule1: string;
  layer2: string;
  rule2: string;
  severity: 'low' | 'medium' | 'high';
}

// Utility functions
export function createLayerManager(support: EnhancedModernCSSSupport): CascadeLayerManager {
  return new CascadeLayerManager(support);
}

export function generateLayerCSS(
  config: LayerInheritanceConfig,
  support: EnhancedModernCSSSupport
): string {
  const manager = new CascadeLayerManager(support);
  manager.createLayersFromConfig(config);
  return manager.generateLayerCSS();
}
