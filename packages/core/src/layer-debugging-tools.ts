import type {
  EnhancedModernCSSSupport
} from './types';
import { CascadeLayerManager } from './cascade-layer-management';
import { LayerInheritanceSystem } from './layer-inheritance-system';
import { LayerConflictResolver } from './layer-conflict-resolution';

/**
 * Layer Debugging Tools
 * Provides comprehensive debugging capabilities for CSS layers,
 * including visual debugging, performance monitoring, and diagnostic tools.
 */
export class LayerDebuggingTools {
  private layerManager: CascadeLayerManager;
  private inheritanceSystem: LayerInheritanceSystem;
  private conflictResolver: LayerConflictResolver;
  private support: EnhancedModernCSSSupport;
  private debugPanel: HTMLElement | null = null;
  private isActive: boolean = false;
  private observers: Map<string, ResizeObserver | MutationObserver> = new Map();
  private performanceMetrics: PerformanceMetrics = {
    layerApplicationTime: 0,
    conflictResolutionTime: 0,
    inheritanceComputationTime: 0,
    totalRules: 0,
    activeConflicts: 0
  };

  constructor(
    layerManager: CascadeLayerManager,
    inheritanceSystem: LayerInheritanceSystem,
    conflictResolver: LayerConflictResolver,
    support: EnhancedModernCSSSupport
  ) {
    this.layerManager = layerManager;
    this.inheritanceSystem = inheritanceSystem;
    this.conflictResolver = conflictResolver;
    this.support = support;
  }

  /**
   * Activate debugging tools
   */
  activate(options: DebuggingOptions = {}): void {
    if (this.isActive) return;

    this.isActive = true;

    // Create debug panel
    if (options.showPanel !== false) {
      this.createDebugPanel();
    }

    // Start performance monitoring
    if (options.monitorPerformance !== false) {
      this.startPerformanceMonitoring();
    }

    // Enable visual debugging
    if (options.visualDebugging !== false) {
      this.enableVisualDebugging();
    }

    // Set up observers
    if (options.watchChanges !== false) {
      this.setupObservers();
    }

    // Inject debug styles
    this.injectDebugStyles();

    console.log('Layer debugging tools activated');
  }

  /**
   * Deactivate debugging tools
   */
  deactivate(): void {
    if (!this.isActive) return;

    this.isActive = false;

    // Remove debug panel
    if (this.debugPanel) {
      this.debugPanel.remove();
      this.debugPanel = null;
    }

    // Stop observers
    this.observers.forEach(observer => {
      observer.disconnect();
    });
    this.observers.clear();

    // Remove debug styles
    this.removeDebugStyles();

    console.log('Layer debugging tools deactivated');
  }

  /**
   * Get comprehensive debug report
   */
  generateDebugReport(): LayerDebugReport {
    const layerInfo = this.layerManager.getDebugInfo();
    const inheritanceInfo = this.inheritanceSystem.getDebugInfo();
    const conflicts = this.conflictResolver.getActiveConflicts();
    const analysis = this.conflictResolver.analyzeConflicts();

    return {
      timestamp: new Date(),
      layers: {
        total: layerInfo.totalLayers,
        order: layerInfo.layerOrder,
        details: layerInfo.layers
      },
      inheritance: {
        rules: inheritanceInfo.inheritanceRules,
        cacheSize: inheritanceInfo.cacheSize,
        conflicts: inheritanceInfo.conflicts
      },
      conflicts: {
        active: conflicts.length,
        analysis,
        details: conflicts
      },
      performance: this.performanceMetrics,
      support: {
        cssLayers: this.support.cssLayers,
        containerQueries: this.support.containerQueries,
        logicalProperties: this.support.logicalProperties
      },
      recommendations: this.generateRecommendations()
    };
  }

  /**
   * Visualize layer hierarchy
   */
  visualizeHierarchy(): LayerVisualization {
    const hierarchy = this.layerManager.getLayerHierarchy();
    const visualization: LayerVisualization = {
      nodes: [],
      edges: [],
      layout: 'hierarchical'
    };

    // Create nodes for each layer
    hierarchy.relationships.forEach((relationship, layerName) => {
      const layerInfo = this.layerManager.getDebugInfo().layers.find(l => l.name === layerName);

      visualization.nodes.push({
        id: layerName,
        label: layerName,
        level: relationship.level,
        ruleCount: layerInfo?.ruleCount || 0,
        conflicts: layerInfo?.conflicts || 0,
        active: layerInfo?.active || false,
        color: this.getLayerColor(layerName, layerInfo?.conflicts || 0)
      });

      // Create edges for parent-child relationships
      if (relationship.parent) {
        visualization.edges.push({
          from: relationship.parent,
          to: layerName,
          type: 'inheritance'
        });
      }
    });

    return visualization;
  }

  /**
   * Analyze layer performance
   */
  analyzePerformance(): PerformanceAnalysis {
    const startTime = performance.now();

    // Measure layer application time
    const layerApplicationStart = performance.now();
    this.layerManager.generateLayerCSS();
    const layerApplicationTime = performance.now() - layerApplicationStart;

    // Measure inheritance computation time
    const inheritanceStart = performance.now();
    this.inheritanceSystem.applyInheritanceToAllLayers();
    const inheritanceTime = performance.now() - inheritanceStart;

    // Measure conflict detection time
    const conflictStart = performance.now();
    this.conflictResolver.detectConflicts();
    const conflictTime = performance.now() - conflictStart;

    const totalTime = performance.now() - startTime;

    return {
      totalTime,
      layerApplicationTime,
      inheritanceComputationTime: inheritanceTime,
      conflictDetectionTime: conflictTime,
      breakdown: {
        layerApplication: (layerApplicationTime / totalTime) * 100,
        inheritanceComputation: (inheritanceTime / totalTime) * 100,
        conflictDetection: (conflictTime / totalTime) * 100
      },
      recommendations: this.generatePerformanceRecommendations({
        layerApplicationTime,
        inheritanceComputationTime: inheritanceTime,
        conflictDetectionTime: conflictTime
      })
    };
  }

  /**
   * Inspect specific layer
   */
  inspectLayer(layerName: string): LayerInspection {
    const debugInfo = this.layerManager.getDebugInfo();
    const layerInfo = debugInfo.layers.find(l => l.name === layerName);

    if (!layerInfo) {
      throw new Error(`Layer "${layerName}" not found`);
    }

    const conflicts = this.conflictResolver.getConflictsByLayer(layerName);
    const inheritanceInfo = this.inheritanceSystem.getDebugInfo();
    const layerRules = inheritanceInfo.inheritanceRules.find(r => r.layer === layerName);

    return {
      name: layerName,
      priority: layerInfo.priority,
      ruleCount: layerInfo.ruleCount,
      conflicts: conflicts.length,
      conflictDetails: conflicts,
      parent: layerInfo.parent,
      children: layerInfo.children,
      inheritanceRules: layerRules?.rules || [],
      css: this.generateLayerCSS(layerName),
      computedStyles: this.getComputedStyles(layerName),
      affectedElements: this.getAffectedElements(layerName)
    };
  }

  /**
   * Trace style application
   */
  traceStyleApplication(
    element: HTMLElement,
    property: string
  ): StyleTrace {
    const trace: StyleTrace = {
      element: this.getElementSelector(element),
      property,
      finalValue: getComputedStyle(element).getPropertyValue(property),
      layers: [],
      conflicts: [],
      inheritanceChain: []
    };

    // Get all layers that might affect this element
    const debugInfo = this.layerManager.getDebugInfo();

    debugInfo.layers.forEach(layer => {
      const layerTrace = this.traceLayerApplication(element, property, layer.name);
      if (layerTrace.applies) {
        trace.layers.push(layerTrace);
      }
    });

    // Sort by layer order
    trace.layers.sort((a, b) => {
      const aIndex = debugInfo.layerOrder.indexOf(a.layerName);
      const bIndex = debugInfo.layerOrder.indexOf(b.layerName);
      return aIndex - bIndex;
    });

    // Find conflicts
    trace.conflicts = this.findPropertyConflicts(element, property);

    // Get inheritance chain
    trace.inheritanceChain = this.getInheritanceChain(element, property);

    return trace;
  }

  /**
   * Monitor layer changes
   */
  monitorChanges(callback: (change: LayerChange) => void): () => void {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(mutation => {
        if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
          const element = mutation.target as HTMLElement;
          callback({
            type: 'style-change',
            element: this.getElementSelector(element),
            timestamp: new Date(),
            details: {
              oldValue: mutation.oldValue,
              newValue: element.getAttribute('style')
            }
          });
        }
      });
    });

    observer.observe(document.body, {
      attributes: true,
      attributeOldValue: true,
      subtree: true,
      attributeFilter: ['style', 'class']
    });

    return () => observer.disconnect();
  }

  /**
   * Export debug data
   */
  exportDebugData(format: 'json' | 'csv' | 'html' = 'json'): string {
    const report = this.generateDebugReport();

    switch (format) {
      case 'json':
        return JSON.stringify(report, null, 2);
      case 'csv':
        return this.convertToCSV(report);
      case 'html':
        return this.convertToHTML(report);
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  /**
   * Create debug snapshot
   */
  createSnapshot(): LayerSnapshot {
    return {
      timestamp: new Date(),
      layers: this.layerManager.getDebugInfo(),
      inheritance: this.inheritanceSystem.getDebugInfo(),
      conflicts: this.conflictResolver.getActiveConflicts(),
      performance: { ...this.performanceMetrics },
      dom: this.captureDOMState()
    };
  }

  /**
   * Compare snapshots
   */
  compareSnapshots(
    snapshot1: LayerSnapshot,
    snapshot2: LayerSnapshot
  ): SnapshotComparison {
    return {
      layerChanges: this.compareLayerStates(snapshot1.layers, snapshot2.layers),
      conflictChanges: this.compareConflicts(snapshot1.conflicts, snapshot2.conflicts),
      performanceChanges: this.comparePerformance(snapshot1.performance, snapshot2.performance),
      domChanges: this.compareDOMStates(snapshot1.dom, snapshot2.dom)
    };
  }

  // Private methods

  private createDebugPanel(): void {
    if (typeof document === 'undefined') return;

    this.debugPanel = document.createElement('div');
    this.debugPanel.id = 'layer-debug-panel';
    this.debugPanel.innerHTML = this.generateDebugPanelHTML();

    document.body.appendChild(this.debugPanel);
    this.setupDebugPanelEvents();
  }

  private generateDebugPanelHTML(): string {
    const report = this.generateDebugReport();

    return `
      <div class="debug-panel-header">
        <h3>CSS Layer Debugger</h3>
        <button class="debug-panel-close">×</button>
      </div>
      <div class="debug-panel-content">
        <div class="debug-section">
          <h4>Layers (${report.layers.total})</h4>
          <div class="layer-list">
            ${report.layers.details.map(layer => `
              <div class="layer-item ${layer.active ? 'active' : 'inactive'}">
                <span class="layer-name">${layer.name}</span>
                <span class="layer-rules">${layer.ruleCount} rules</span>
                <span class="layer-conflicts">${layer.conflicts} conflicts</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="debug-section">
          <h4>Conflicts (${report.conflicts.active})</h4>
          <div class="conflict-summary">
            ${Array.from(report.conflicts.analysis.conflictsBySeverity.entries()).map(([severity, count]) => `
              <span class="conflict-${severity}">${severity}: ${count}</span>
            `).join('')}
          </div>
        </div>

        <div class="debug-section">
          <h4>Performance</h4>
          <div class="performance-metrics">
            <div>Layer Application: ${report.performance.layerApplicationTime.toFixed(2)}ms</div>
            <div>Inheritance: ${report.performance.inheritanceComputationTime.toFixed(2)}ms</div>
            <div>Conflict Resolution: ${report.performance.conflictResolutionTime.toFixed(2)}ms</div>
          </div>
        </div>
      </div>
    `;
  }

  private setupDebugPanelEvents(): void {
    if (!this.debugPanel) return;

    const closeButton = this.debugPanel.querySelector('.debug-panel-close');
    if (closeButton) {
      closeButton.addEventListener('click', () => {
        this.deactivate();
      });
    }

    // Add layer inspection on click
    const layerItems = this.debugPanel.querySelectorAll('.layer-item');
    layerItems.forEach(item => {
      item.addEventListener('click', () => {
        const layerName = item.querySelector('.layer-name')?.textContent;
        if (layerName) {
          console.log('Layer inspection:', this.inspectLayer(layerName));
        }
      });
    });
  }

  private startPerformanceMonitoring(): void {
    // Monitor performance metrics periodically
    setInterval(() => {
      this.updatePerformanceMetrics();
    }, 1000);
  }

  private updatePerformanceMetrics(): void {
    const debugInfo = this.layerManager.getDebugInfo();
    const conflicts = this.conflictResolver.getActiveConflicts();

    this.performanceMetrics.totalRules = debugInfo.layers.reduce((sum, layer) => sum + layer.ruleCount, 0);
    this.performanceMetrics.activeConflicts = conflicts.length;
  }

  private enableVisualDebugging(): void {
    // Add visual indicators to elements affected by layers
    const style = document.createElement('style');
    style.id = 'layer-visual-debug';
    style.textContent = `
      [data-layer-debug] {
        outline: 2px solid rgba(255, 0, 0, 0.5);
        position: relative;
      }

      [data-layer-debug]::before {
        content: attr(data-layer-debug);
        position: absolute;
        top: -20px;
        left: 0;
        background: rgba(255, 0, 0, 0.8);
        color: white;
        padding: 2px 4px;
        font-size: 10px;
        font-family: monospace;
        z-index: 10000;
      }
    `;
    document.head.appendChild(style);
  }

  private setupObservers(): void {
    // Observe DOM changes that might affect layers
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(mutation => {
        if (mutation.type === 'childList' || mutation.type === 'attributes') {
          this.updateDebugPanel();
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      attributes: true,
      subtree: true
    });

    this.observers.set('dom-observer', observer);
  }

  private updateDebugPanel(): void {
    if (!this.debugPanel) return;

    // Throttle updates
    if (!this.updateDebugPanel.timeout) {
      this.updateDebugPanel.timeout = setTimeout(() => {
        const content = this.debugPanel?.querySelector('.debug-panel-content');
        if (content) {
          content.innerHTML = this.generateDebugPanelHTML().match(/<div class="debug-panel-content">(.*)<\/div>/s)?.[1] || '';
        }
        delete this.updateDebugPanel.timeout;
      }, 100);
    }
  }

  private injectDebugStyles(): void {
    if (typeof document === 'undefined') return;

    const style = document.createElement('style');
    style.id = 'layer-debug-styles';
    style.textContent = `
      #layer-debug-panel {
        position: fixed;
        top: 20px;
        right: 20px;
        width: 400px;
        max-height: 600px;
        background: white;
        border: 1px solid #ccc;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 12px;
        z-index: 10000;
        overflow: hidden;
      }

      .debug-panel-header {
        background: #f5f5f5;
        padding: 12px;
        border-bottom: 1px solid #ddd;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .debug-panel-header h3 {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
      }

      .debug-panel-close {
        background: none;
        border: none;
        font-size: 18px;
        cursor: pointer;
        padding: 0;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .debug-panel-content {
        padding: 12px;
        max-height: 500px;
        overflow-y: auto;
      }

      .debug-section {
        margin-bottom: 16px;
      }

      .debug-section h4 {
        margin: 0 0 8px 0;
        font-size: 13px;
        font-weight: 600;
        color: #333;
      }

      .layer-item {
        display: flex;
        justify-content: space-between;
        padding: 6px 8px;
        margin: 2px 0;
        background: #f8f9fa;
        border-radius: 4px;
        cursor: pointer;
      }

      .layer-item:hover {
        background: #e9ecef;
      }

      .layer-item.inactive {
        opacity: 0.6;
      }

      .layer-name {
        font-weight: 500;
      }

      .layer-rules, .layer-conflicts {
        font-size: 11px;
        color: #666;
      }

      .conflict-summary {
        display: flex;
        gap: 12px;
      }

      .conflict-high { color: #dc3545; }
      .conflict-medium { color: #fd7e14; }
      .conflict-low { color: #28a745; }

      .performance-metrics div {
        margin: 4px 0;
        font-family: monospace;
      }
    `;

    document.head.appendChild(style);
  }

  private removeDebugStyles(): void {
    if (typeof document === 'undefined') return;

    const styles = ['layer-debug-styles', 'layer-visual-debug'];
    styles.forEach(id => {
      const style = document.getElementById(id);
      if (style) style.remove();
    });
  }

  private getLayerColor(layerName: string, conflicts: number): string {
    if (conflicts > 5) return '#dc3545'; // Red for high conflicts
    if (conflicts > 2) return '#fd7e14'; // Orange for medium conflicts
    if (conflicts > 0) return '#ffc107'; // Yellow for low conflicts
    return '#28a745'; // Green for no conflicts
  }

  private generateLayerCSS(layerName: string): string {
    // Generate CSS for a specific layer
    return `/* Layer: ${layerName} */\n/* Implementation would generate actual CSS */`;
  }

  private getComputedStyles(layerName: string): Record<string, string> {
    // Get computed styles for layer
    return {};
  }

  private getAffectedElements(layerName: string): HTMLElement[] {
    // Find elements affected by this layer
    return [];
  }

  private getElementSelector(element: HTMLElement): string {
    if (element.id) return `#${element.id}`;
    if (element.className) return `.${element.className.split(' ')[0]}`;
    return element.tagName.toLowerCase();
  }

  private traceLayerApplication(
    element: HTMLElement,
    property: string,
    layerName: string
  ): LayerApplicationTrace {
    return {
      layerName,
      applies: false,
      value: '',
      specificity: 0,
      important: false,
      selector: ''
    };
  }

  private findPropertyConflicts(element: HTMLElement, property: string): PropertyConflict[] {
    return [];
  }

  private getInheritanceChain(element: HTMLElement, property: string): InheritanceStep[] {
    return [];
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];
    const conflicts = this.conflictResolver.getActiveConflicts();

    if (conflicts.length > 10) {
      recommendations.push('Consider reducing layer complexity - high number of conflicts detected');
    }

    if (this.performanceMetrics.layerApplicationTime > 50) {
      recommendations.push('Layer application time is high - consider optimizing layer structure');
    }

    return recommendations;
  }

  private generatePerformanceRecommendations(metrics: any): string[] {
    const recommendations: string[] = [];

    if (metrics.layerApplicationTime > 50) {
      recommendations.push('Consider reducing the number of layers or rules');
    }

    if (metrics.inheritanceComputationTime > 30) {
      recommendations.push('Simplify inheritance rules to improve performance');
    }

    return recommendations;
  }

  private convertToCSV(report: LayerDebugReport): string {
    // Convert report to CSV format
    let csv = 'Layer,Rules,Conflicts,Active\n';
    report.layers.details.forEach(layer => {
      csv += `${layer.name},${layer.ruleCount},${layer.conflicts},${layer.active}\n`;
    });
    return csv;
  }

  private convertToHTML(report: LayerDebugReport): string {
    // Convert report to HTML format
    return `
      <html>
        <head><title>Layer Debug Report</title></head>
        <body>
          <h1>CSS Layer Debug Report</h1>
          <p>Generated: ${report.timestamp}</p>
          <h2>Layers</h2>
          <ul>
            ${report.layers.details.map(layer =>
              `<li>${layer.name}: ${layer.ruleCount} rules, ${layer.conflicts} conflicts</li>`
            ).join('')}
          </ul>
        </body>
      </html>
    `;
  }

  private captureDOMState(): DOMState {
    return {
      elementCount: document.querySelectorAll('*').length,
      layerElements: document.querySelectorAll('[data-layer]').length,
      timestamp: new Date()
    };
  }

  private compareLayerStates(state1: any, state2: any): LayerStateChanges {
    return {
      added: [],
      removed: [],
      modified: []
    };
  }

  private compareConflicts(conflicts1: any[], conflicts2: any[]): ConflictChanges {
    return {
      resolved: [],
      new: [],
      modified: []
    };
  }

  private comparePerformance(perf1: PerformanceMetrics, perf2: PerformanceMetrics): PerformanceChanges {
    return {
      layerApplicationDelta: perf2.layerApplicationTime - perf1.layerApplicationTime,
      inheritanceDelta: perf2.inheritanceComputationTime - perf1.inheritanceComputationTime,
      conflictDelta: perf2.conflictResolutionTime - perf1.conflictResolutionTime
    };
  }

  private compareDOMStates(dom1: DOMState, dom2: DOMState): DOMChanges {
    return {
      elementCountDelta: dom2.elementCount - dom1.elementCount,
      layerElementDelta: dom2.layerElements - dom1.layerElements
    };
  }
}

// Supporting interfaces and types
interface DebuggingOptions {
  showPanel?: boolean;
  monitorPerformance?: boolean;
  visualDebugging?: boolean;
  watchChanges?: boolean;
}

interface PerformanceMetrics {
  layerApplicationTime: number;
  conflictResolutionTime: number;
  inheritanceComputationTime: number;
  totalRules: number;
  activeConflicts: number;
}

interface LayerDebugReport {
  timestamp: Date;
  layers: {
    total: number;
    order: string[];
    details: any[];
  };
  inheritance: {
    rules: any[];
    cacheSize: number;
    conflicts: number;
  };
  conflicts: {
    active: number;
    analysis: any;
    details: any[];
  };
  performance: PerformanceMetrics;
  support: {
    cssLayers: boolean;
    containerQueries: boolean;
    logicalProperties: boolean;
  };
  recommendations: string[];
}

interface LayerVisualization {
  nodes: VisualizationNode[];
  edges: VisualizationEdge[];
  layout: 'hierarchical' | 'force' | 'circular';
}

interface VisualizationNode {
  id: string;
  label: string;
  level: number;
  ruleCount: number;
  conflicts: number;
  active: boolean;
  color: string;
}

interface VisualizationEdge {
  from: string;
  to: string;
  type: 'inheritance' | 'conflict';
}

interface PerformanceAnalysis {
  totalTime: number;
  layerApplicationTime: number;
  inheritanceComputationTime: number;
  conflictDetectionTime: number;
  breakdown: {
    layerApplication: number;
    inheritanceComputation: number;
    conflictDetection: number;
  };
  recommendations: string[];
}

interface LayerInspection {
  name: string;
  priority: number;
  ruleCount: number;
  conflicts: number;
  conflictDetails: any[];
  parent?: string;
  children: string[];
  inheritanceRules: any[];
  css: string;
  computedStyles: Record<string, string>;
  affectedElements: HTMLElement[];
}

interface StyleTrace {
  element: string;
  property: string;
  finalValue: string;
  layers: LayerApplicationTrace[];
  conflicts: PropertyConflict[];
  inheritanceChain: InheritanceStep[];
}

interface LayerApplicationTrace {
  layerName: string;
  applies: boolean;
  value: string;
  specificity: number;
  important: boolean;
  selector: string;
}

interface PropertyConflict {
  property: string;
  layers: string[];
  values: string[];
  winner: string;
}

interface InheritanceStep {
  layer: string;
  property: string;
  value: string;
  inherited: boolean;
}

interface LayerChange {
  type: 'style-change' | 'layer-change' | 'conflict-change';
  element?: string;
  layer?: string;
  timestamp: Date;
  details: any;
}

interface LayerSnapshot {
  timestamp: Date;
  layers: any;
  inheritance: any;
  conflicts: any[];
  performance: PerformanceMetrics;
  dom: DOMState;
}

interface DOMState {
  elementCount: number;
  layerElements: number;
  timestamp: Date;
}

interface SnapshotComparison {
  layerChanges: LayerStateChanges;
  conflictChanges: ConflictChanges;
  performanceChanges: PerformanceChanges;
  domChanges: DOMChanges;
}

interface LayerStateChanges {
  added: string[];
  removed: string[];
  modified: string[];
}

interface ConflictChanges {
  resolved: string[];
  new: string[];
  modified: string[];
}

interface PerformanceChanges {
  layerApplicationDelta: number;
  inheritanceDelta: number;
  conflictDelta: number;
}

interface DOMChanges {
  elementCountDelta: number;
  layerElementDelta: number;
}

// Utility functions
export function createLayerDebugger(
  layerManager: CascadeLayerManager,
  inheritanceSystem: LayerInheritanceSystem,
  conflictResolver: LayerConflictResolver,
  support: EnhancedModernCSSSupport
): LayerDebuggingTools {
  return new LayerDebuggingTools(layerManager, inheritanceSystem, conflictResolver, support);
}

export function quickDebug(
  layerManager: CascadeLayerManager,
  inheritanceSystem: LayerInheritanceSystem,
  conflictResolver: LayerConflictResolver,
  support: EnhancedModernCSSSupport
): LayerDebugReport {
  const debugTools = new LayerDebuggingTools(layerManager, inheritanceSystem, conflictResolver, support);
  return debugTools.generateDebugReport();
}
