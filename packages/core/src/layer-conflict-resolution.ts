import type {
  EnhancedModernCSSSupport
} from './types';
import { CascadeLayerManager } from './cascade-layer-management';
import { LayerInheritanceSystem } from './layer-inheritance-system';

/**
 * Layer Conflict Resolution
 * Provides advanced conflict detection and resolution for CSS layers,
 * including automatic resolution strategies and manual conflict management.
 */
export class LayerConflictResolver {
  private layerManager: CascadeLayerManager;
  private inheritanceSystem: LayerInheritanceSystem;
  private support: EnhancedModernCSSSupport;
  private conflicts: Map<string, LayerConflict> = new Map();
  private resolutionStrategies: Map<string, ConflictResolutionStrategy> = new Map();
  private autoResolve: boolean = false;

  constructor(
    layerManager: CascadeLayerManager,
    inheritanceSystem: LayerInheritanceSystem,
    support: EnhancedModernCSSSupport
  ) {
    this.layerManager = layerManager;
    this.inheritanceSystem = inheritanceSystem;
    this.support = support;
    this.setupDefaultStrategies();
  }

  /**
   * Detect conflicts across all layers
   */
  detectConflicts(): LayerConflict[] {
    const conflicts: LayerConflict[] = [];
    const processedPairs = new Set<string>();

    // Get all layers and their rules
    const layerHierarchy = this.layerManager.getLayerHierarchy();

    // Compare each layer with every other layer
    layerHierarchy.roots.forEach(rootLayer => {
      this.detectConflictsRecursive(rootLayer, layerHierarchy, conflicts, processedPairs);
    });

    // Store conflicts for later resolution
    conflicts.forEach(conflict => {
      this.conflicts.set(conflict.id, conflict);
    });

    return conflicts;
  }

  /**
   * Resolve a specific conflict
   */
  resolveConflict(
    conflictId: string,
    strategy?: ConflictResolutionStrategy
  ): ConflictResolution | null {
    const conflict = this.conflicts.get(conflictId);
    if (!conflict) return null;

    const resolutionStrategy = strategy || this.getResolutionStrategy(conflict);
    const resolution = this.applyResolutionStrategy(conflict, resolutionStrategy);

    if (resolution.success) {
      // Remove resolved conflict
      this.conflicts.delete(conflictId);

      // Apply the resolution to the layer manager
      this.applyResolution(conflict, resolution);
    }

    return resolution;
  }

  /**
   * Resolve all conflicts automatically
   */
  resolveAllConflicts(
    globalStrategy?: ConflictResolutionStrategy
  ): ConflictResolutionSummary {
    const summary: ConflictResolutionSummary = {
      totalConflicts: this.conflicts.size,
      resolved: 0,
      failed: 0,
      resolutions: []
    };

    const conflictIds = Array.from(this.conflicts.keys());

    conflictIds.forEach(conflictId => {
      const resolution = this.resolveConflict(conflictId, globalStrategy);
      if (resolution) {
        summary.resolutions.push(resolution);
        if (resolution.success) {
          summary.resolved++;
        } else {
          summary.failed++;
        }
      }
    });

    return summary;
  }

  /**
   * Set resolution strategy for a specific conflict type
   */
  setResolutionStrategy(
    conflictType: ConflictType,
    strategy: ConflictResolutionStrategy
  ): void {
    this.resolutionStrategies.set(conflictType, strategy);
  }

  /**
   * Enable or disable automatic conflict resolution
   */
  setAutoResolve(enabled: boolean): void {
    this.autoResolve = enabled;
  }

  /**
   * Get conflict analysis
   */
  analyzeConflicts(): ConflictAnalysis {
    const conflicts = Array.from(this.conflicts.values());

    const analysis: ConflictAnalysis = {
      totalConflicts: conflicts.length,
      conflictsByType: new Map(),
      conflictsBySeverity: new Map(),
      conflictsByLayer: new Map(),
      mostConflictedProperties: new Map(),
      resolutionRecommendations: []
    };

    // Analyze by type
    conflicts.forEach(conflict => {
      // By type
      const typeCount = analysis.conflictsByType.get(conflict.type) || 0;
      analysis.conflictsByType.set(conflict.type, typeCount + 1);

      // By severity
      const severityCount = analysis.conflictsBySeverity.get(conflict.severity) || 0;
      analysis.conflictsBySeverity.set(conflict.severity, severityCount + 1);

      // By layer
      conflict.layers.forEach(layer => {
        const layerCount = analysis.conflictsByLayer.get(layer) || 0;
        analysis.conflictsByLayer.set(layer, layerCount + 1);
      });

      // By property
      conflict.properties.forEach(property => {
        const propertyCount = analysis.mostConflictedProperties.get(property) || 0;
        analysis.mostConflictedProperties.set(property, propertyCount + 1);
      });
    });

    // Generate recommendations
    analysis.resolutionRecommendations = this.generateRecommendations(analysis);

    return analysis;
  }

  /**
   * Preview conflict resolution
   */
  previewResolution(
    conflictId: string,
    strategy: ConflictResolutionStrategy
  ): ConflictResolutionPreview {
    const conflict = this.conflicts.get(conflictId);
    if (!conflict) {
      throw new Error(`Conflict ${conflictId} not found`);
    }

    const preview: ConflictResolutionPreview = {
      conflictId,
      strategy,
      beforeState: this.captureConflictState(conflict),
      afterState: this.simulateResolution(conflict, strategy),
      impact: this.calculateResolutionImpact(conflict, strategy),
      warnings: this.generateResolutionWarnings(conflict, strategy)
    };

    return preview;
  }

  /**
   * Create custom resolution strategy
   */
  createCustomStrategy(
    name: string,
    config: CustomStrategyConfig
  ): ConflictResolutionStrategy {
    const strategy: ConflictResolutionStrategy = {
      type: 'custom',
      name,
      priority: config.priority || 'medium',
      conditions: config.conditions || [],
      actions: config.actions || [],
      fallback: config.fallback,
      description: config.description
    };

    return strategy;
  }

  /**
   * Get all active conflicts
   */
  getActiveConflicts(): LayerConflict[] {
    return Array.from(this.conflicts.values());
  }

  /**
   * Get conflicts by layer
   */
  getConflictsByLayer(layerName: string): LayerConflict[] {
    return Array.from(this.conflicts.values()).filter(
      conflict => conflict.layers.includes(layerName)
    );
  }

  /**
   * Get conflicts by property
   */
  getConflictsByProperty(property: string): LayerConflict[] {
    return Array.from(this.conflicts.values()).filter(
      conflict => conflict.properties.includes(property)
    );
  }

  /**
   * Clear all conflicts
   */
  clearConflicts(): void {
    this.conflicts.clear();
  }

  // Private methods

  private setupDefaultStrategies(): void {
    // Layer order strategy
    this.resolutionStrategies.set('layer-order', {
      type: 'layer-order',
      name: 'Layer Order Priority',
      priority: 'high',
      description: 'Resolve based on layer cascade order'
    });

    // Specificity strategy
    this.resolutionStrategies.set('specificity', {
      type: 'specificity',
      name: 'CSS Specificity',
      priority: 'medium',
      description: 'Resolve based on CSS selector specificity'
    });

    // Importance strategy
    this.resolutionStrategies.set('importance', {
      type: 'importance',
      name: 'Important Declaration',
      priority: 'high',
      description: 'Prioritize !important declarations'
    });

    // Source order strategy
    this.resolutionStrategies.set('source-order', {
      type: 'source-order',
      name: 'Source Order',
      priority: 'low',
      description: 'Last declaration wins'
    });
  }

  private detectConflictsRecursive(
    layerName: string,
    hierarchy: any,
    conflicts: LayerConflict[],
    processedPairs: Set<string>
  ): void {
    const relationships = hierarchy.relationships.get(layerName);
    if (!relationships) return;

    // Check conflicts with children
    relationships.children.forEach((childLayer: string) => {
      const pairKey = `${layerName}:${childLayer}`;
      if (!processedPairs.has(pairKey)) {
        processedPairs.add(pairKey);
        const layerConflicts = this.detectLayerConflicts(layerName, childLayer);
        conflicts.push(...layerConflicts);
      }

      // Recurse into children
      this.detectConflictsRecursive(childLayer, hierarchy, conflicts, processedPairs);
    });
  }

  private detectLayerConflicts(layer1: string, layer2: string): LayerConflict[] {
    const conflicts: LayerConflict[] = [];

    // Get rules from both layers
    const layer1Rules = this.getLayerRules(layer1);
    const layer2Rules = this.getLayerRules(layer2);

    // Compare rules for conflicts
    layer1Rules.forEach(rule1 => {
      layer2Rules.forEach(rule2 => {
        const conflict = this.checkRuleConflict(rule1, rule2, layer1, layer2);
        if (conflict) {
          conflicts.push(conflict);
        }
      });
    });

    return conflicts;
  }

  private checkRuleConflict(
    rule1: LayerRule,
    rule2: LayerRule,
    layer1: string,
    layer2: string
  ): LayerConflict | null {
    // Check if selectors overlap
    if (!this.selectorsOverlap(rule1.selector, rule2.selector)) {
      return null;
    }

    // Check if properties conflict
    const conflictingProperties = this.findConflictingProperties(rule1.styles, rule2.styles);
    if (conflictingProperties.length === 0) {
      return null;
    }

    // Create conflict object
    const conflict: LayerConflict = {
      id: this.generateConflictId(layer1, layer2, rule1.selector),
      type: this.determineConflictType(rule1, rule2),
      severity: this.calculateConflictSeverity(rule1, rule2, conflictingProperties),
      layers: [layer1, layer2],
      selectors: [rule1.selector, rule2.selector],
      properties: conflictingProperties,
      rules: [rule1, rule2],
      description: this.generateConflictDescription(rule1, rule2, conflictingProperties),
      detectedAt: new Date()
    };

    return conflict;
  }

  private selectorsOverlap(selector1: string, selector2: string): boolean {
    // Simplified overlap detection - in practice, this would be more sophisticated
    return selector1 === selector2 ||
           selector1.includes(selector2) ||
           selector2.includes(selector1);
  }

  private findConflictingProperties(
    styles1: Record<string, string>,
    styles2: Record<string, string>
  ): string[] {
    const conflicting: string[] = [];

    Object.keys(styles1).forEach(property => {
      if (styles2[property] && styles1[property] !== styles2[property]) {
        conflicting.push(property);
      }
    });

    return conflicting;
  }

  private determineConflictType(rule1: LayerRule, rule2: LayerRule): ConflictType {
    if (rule1.important || rule2.important) {
      return 'importance';
    }

    if (rule1.selector === rule2.selector) {
      return 'same-selector';
    }

    return 'specificity';
  }

  private calculateConflictSeverity(
    rule1: LayerRule,
    rule2: LayerRule,
    properties: string[]
  ): ConflictSeverity {
    const criticalProperties = ['display', 'position', 'z-index', 'visibility'];
    const hasCritical = properties.some(prop => criticalProperties.includes(prop));

    if (hasCritical) return 'high';
    if (properties.length > 3) return 'medium';
    return 'low';
  }

  private generateConflictDescription(
    rule1: LayerRule,
    rule2: LayerRule,
    properties: string[]
  ): string {
    return `Conflicting ${properties.join(', ')} properties between selectors "${rule1.selector}" and "${rule2.selector}"`;
  }

  private getResolutionStrategy(conflict: LayerConflict): ConflictResolutionStrategy {
    // Get strategy based on conflict type
    const strategy = this.resolutionStrategies.get(conflict.type);
    if (strategy) return strategy;

    // Fallback to default strategy
    return this.resolutionStrategies.get('layer-order')!;
  }

  private applyResolutionStrategy(
    conflict: LayerConflict,
    strategy: ConflictResolutionStrategy
  ): ConflictResolution {
    const resolution: ConflictResolution = {
      conflictId: conflict.id,
      strategy: strategy.type,
      success: false,
      appliedAt: new Date(),
      changes: [],
      warnings: []
    };

    try {
      switch (strategy.type) {
        case 'layer-order':
          this.resolveByLayerOrder(conflict, resolution);
          break;
        case 'specificity':
          this.resolveBySpecificity(conflict, resolution);
          break;
        case 'importance':
          this.resolveByImportance(conflict, resolution);
          break;
        case 'source-order':
          this.resolveBySourceOrder(conflict, resolution);
          break;
        case 'custom':
          this.resolveByCustomStrategy(conflict, resolution, strategy);
          break;
        default:
          throw new Error(`Unknown resolution strategy: ${strategy.type}`);
      }

      resolution.success = true;
    } catch (error) {
      resolution.success = false;
      resolution.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return resolution;
  }

  private resolveByLayerOrder(conflict: LayerConflict, resolution: ConflictResolution): void {
    // Get layer order from layer manager
    const layerOrder = this.layerManager.getDebugInfo().layerOrder;
    const [layer1, layer2] = conflict.layers;

    const layer1Index = layerOrder.indexOf(layer1);
    const layer2Index = layerOrder.indexOf(layer2);

    const winningLayer = layer1Index > layer2Index ? layer1 : layer2;
    const losingLayer = winningLayer === layer1 ? layer2 : layer1;

    resolution.changes.push({
      type: 'layer-priority',
      layer: winningLayer,
      action: 'prioritize',
      details: `Layer "${winningLayer}" takes precedence over "${losingLayer}"`
    });
  }

  private resolveBySpecificity(conflict: LayerConflict, resolution: ConflictResolution): void {
    const [rule1, rule2] = conflict.rules;
    const spec1 = this.calculateSpecificity(rule1.selector);
    const spec2 = this.calculateSpecificity(rule2.selector);

    const winningRule = spec1 > spec2 ? rule1 : rule2;
    const winningLayer = spec1 > spec2 ? conflict.layers[0] : conflict.layers[1];

    resolution.changes.push({
      type: 'specificity',
      layer: winningLayer,
      action: 'prioritize',
      details: `Selector "${winningRule.selector}" has higher specificity`
    });
  }

  private resolveByImportance(conflict: LayerConflict, resolution: ConflictResolution): void {
    const [rule1, rule2] = conflict.rules;

    if (rule1.important && !rule2.important) {
      resolution.changes.push({
        type: 'importance',
        layer: conflict.layers[0],
        action: 'prioritize',
        details: 'Rule has !important declaration'
      });
    } else if (rule2.important && !rule1.important) {
      resolution.changes.push({
        type: 'importance',
        layer: conflict.layers[1],
        action: 'prioritize',
        details: 'Rule has !important declaration'
      });
    } else {
      // Both or neither have !important, fall back to layer order
      this.resolveByLayerOrder(conflict, resolution);
    }
  }

  private resolveBySourceOrder(conflict: LayerConflict, resolution: ConflictResolution): void {
    // Last rule wins (simplified - would need actual source order tracking)
    const winningLayer = conflict.layers[conflict.layers.length - 1];

    resolution.changes.push({
      type: 'source-order',
      layer: winningLayer,
      action: 'prioritize',
      details: 'Last declaration in source order wins'
    });
  }

  private resolveByCustomStrategy(
    conflict: LayerConflict,
    resolution: ConflictResolution,
    strategy: ConflictResolutionStrategy
  ): void {
    // Apply custom strategy actions
    if (strategy.actions) {
      strategy.actions.forEach(action => {
        resolution.changes.push({
          type: 'custom',
          layer: action.targetLayer || conflict.layers[0],
          action: action.type,
          details: action.description || 'Custom resolution action'
        });
      });
    }
  }

  private applyResolution(conflict: LayerConflict, resolution: ConflictResolution): void {
    // Apply the resolution changes to the layer manager
    resolution.changes.forEach(change => {
      switch (change.type) {
        case 'layer-priority':
          // Update layer priorities
          break;
        case 'specificity':
          // Modify selectors if needed
          break;
        case 'importance':
          // Add or remove !important
          break;
        // Add more cases as needed
      }
    });
  }

  private calculateSpecificity(selector: string): number {
    // Simplified specificity calculation
    let specificity = 0;

    // Count IDs
    specificity += (selector.match(/#/g) || []).length * 100;

    // Count classes, attributes, pseudo-classes
    specificity += (selector.match(/\.|:|\[/g) || []).length * 10;

    // Count elements
    specificity += (selector.match(/[a-zA-Z]/g) || []).length;

    return specificity;
  }

  private getLayerRules(layerName: string): LayerRule[] {
    // Get rules from layer manager - placeholder implementation
    return [];
  }

  private captureConflictState(conflict: LayerConflict): ConflictState {
    return {
      layers: conflict.layers.map(layer => ({
        name: layer,
        rules: this.getLayerRules(layer)
      })),
      properties: conflict.properties,
      currentWinner: this.determineCurrentWinner(conflict)
    };
  }

  private simulateResolution(
    conflict: LayerConflict,
    strategy: ConflictResolutionStrategy
  ): ConflictState {
    // Simulate the resolution without actually applying it
    const mockResolution: ConflictResolution = {
      conflictId: conflict.id,
      strategy: strategy.type,
      success: true,
      appliedAt: new Date(),
      changes: [],
      warnings: []
    };

    this.applyResolutionStrategy(conflict, strategy);

    return {
      layers: conflict.layers.map(layer => ({
        name: layer,
        rules: this.getLayerRules(layer)
      })),
      properties: conflict.properties,
      currentWinner: this.determineWinnerAfterResolution(conflict, mockResolution)
    };
  }

  private calculateResolutionImpact(
    conflict: LayerConflict,
    strategy: ConflictResolutionStrategy
  ): ResolutionImpact {
    return {
      affectedLayers: conflict.layers,
      affectedProperties: conflict.properties,
      cascadeChanges: this.estimateCascadeChanges(conflict, strategy),
      performanceImpact: 'low', // Simplified
      breakingChanges: this.identifyBreakingChanges(conflict, strategy)
    };
  }

  private generateResolutionWarnings(
    conflict: LayerConflict,
    strategy: ConflictResolutionStrategy
  ): string[] {
    const warnings: string[] = [];

    if (conflict.severity === 'high') {
      warnings.push('High severity conflict - review carefully');
    }

    if (strategy.type === 'importance') {
      warnings.push('Using !important may make future overrides difficult');
    }

    return warnings;
  }

  private generateRecommendations(analysis: ConflictAnalysis): ResolutionRecommendation[] {
    const recommendations: ResolutionRecommendation[] = [];

    // High conflict layers
    const highConflictLayers = Array.from(analysis.conflictsByLayer.entries())
      .filter(([_, count]) => count > 5)
      .map(([layer, _]) => layer);

    if (highConflictLayers.length > 0) {
      recommendations.push({
        type: 'layer-restructure',
        priority: 'high',
        description: `Consider restructuring layers: ${highConflictLayers.join(', ')}`,
        affectedLayers: highConflictLayers
      });
    }

    return recommendations;
  }

  private determineCurrentWinner(conflict: LayerConflict): string {
    // Determine which layer currently wins the conflict
    return conflict.layers[0]; // Simplified
  }

  private determineWinnerAfterResolution(
    conflict: LayerConflict,
    resolution: ConflictResolution
  ): string {
    // Determine winner after resolution
    const prioritizedChange = resolution.changes.find(c => c.action === 'prioritize');
    return prioritizedChange?.layer || conflict.layers[0];
  }

  private estimateCascadeChanges(
    conflict: LayerConflict,
    strategy: ConflictResolutionStrategy
  ): number {
    // Estimate how many other rules might be affected
    return conflict.properties.length * 2; // Simplified
  }

  private identifyBreakingChanges(
    conflict: LayerConflict,
    strategy: ConflictResolutionStrategy
  ): string[] {
    const breaking: string[] = [];

    if (conflict.properties.includes('display')) {
      breaking.push('Display property changes may affect layout');
    }

    return breaking;
  }

  private generateConflictId(layer1: string, layer2: string, selector: string): string {
    return `${layer1}:${layer2}:${selector}:${Date.now()}`;
  }
}

// Supporting interfaces and types
interface LayerConflict {
  id: string;
  type: ConflictType;
  severity: ConflictSeverity;
  layers: string[];
  selectors: string[];
  properties: string[];
  rules: LayerRule[];
  description: string;
  detectedAt: Date;
}

interface LayerRule {
  id: string;
  selector: string;
  styles: Record<string, string>;
  important: boolean;
  layerName: string;
}

interface ConflictResolutionStrategy {
  type: 'layer-order' | 'specificity' | 'importance' | 'source-order' | 'custom';
  name: string;
  priority: 'low' | 'medium' | 'high';
  description?: string;
  conditions?: ConflictCondition[];
  actions?: ResolutionAction[];
  fallback?: ConflictResolutionStrategy;
}

interface ConflictResolution {
  conflictId: string;
  strategy: string;
  success: boolean;
  appliedAt: Date;
  changes: ResolutionChange[];
  warnings: string[];
  error?: string;
}

interface ConflictResolutionSummary {
  totalConflicts: number;
  resolved: number;
  failed: number;
  resolutions: ConflictResolution[];
}

interface ConflictAnalysis {
  totalConflicts: number;
  conflictsByType: Map<ConflictType, number>;
  conflictsBySeverity: Map<ConflictSeverity, number>;
  conflictsByLayer: Map<string, number>;
  mostConflictedProperties: Map<string, number>;
  resolutionRecommendations: ResolutionRecommendation[];
}

interface ConflictResolutionPreview {
  conflictId: string;
  strategy: ConflictResolutionStrategy;
  beforeState: ConflictState;
  afterState: ConflictState;
  impact: ResolutionImpact;
  warnings: string[];
}

interface ConflictState {
  layers: Array<{
    name: string;
    rules: LayerRule[];
  }>;
  properties: string[];
  currentWinner: string;
}

interface ResolutionImpact {
  affectedLayers: string[];
  affectedProperties: string[];
  cascadeChanges: number;
  performanceImpact: 'low' | 'medium' | 'high';
  breakingChanges: string[];
}

interface ResolutionRecommendation {
  type: string;
  priority: 'low' | 'medium' | 'high';
  description: string;
  affectedLayers: string[];
}

interface CustomStrategyConfig {
  priority?: 'low' | 'medium' | 'high';
  conditions?: ConflictCondition[];
  actions?: ResolutionAction[];
  fallback?: ConflictResolutionStrategy;
  description?: string;
}

interface ConflictCondition {
  type: 'property' | 'selector' | 'layer' | 'severity';
  value: string | string[];
  operator: 'equals' | 'contains' | 'matches';
}

interface ResolutionAction {
  type: 'prioritize' | 'modify' | 'remove' | 'merge';
  targetLayer?: string;
  targetProperty?: string;
  value?: string;
  description?: string;
}

interface ResolutionChange {
  type: string;
  layer: string;
  action: string;
  details: string;
}

type ConflictType = 'layer-order' | 'specificity' | 'importance' | 'same-selector' | 'inheritance';
type ConflictSeverity = 'low' | 'medium' | 'high';

// Utility functions
export function createConflictResolver(
  layerManager: CascadeLayerManager,
  inheritanceSystem: LayerInheritanceSystem,
  support: EnhancedModernCSSSupport
): LayerConflictResolver {
  return new LayerConflictResolver(layerManager, inheritanceSystem, support);
}

export function autoResolveConflicts(
  resolver: LayerConflictResolver,
  strategy: ConflictResolutionStrategy
): ConflictResolutionSummary {
  resolver.detectConflicts();
  return resolver.resolveAllConflicts(strategy);
}
