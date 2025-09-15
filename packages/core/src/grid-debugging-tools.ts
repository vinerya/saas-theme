import type {
  EnhancedModernCSSSupport,
  GridDebuggingOptions,
  GridDebuggingResult
} from './types';

/**
 * Grid Debugging Tools
 * Provides comprehensive debugging utilities for CSS Grid layouts including
 * visual overlays, grid line visualization, item placement analysis, and performance monitoring.
 */
export class GridDebuggingTools {
  private support: EnhancedModernCSSSupport;
  private cache: Map<string, GridDebuggingResult> = new Map();
  private config: GridDebuggingConfig;
  private activeDebugging: Set<string> = new Set();

  constructor(support: EnhancedModernCSSSupport, config: GridDebuggingConfig = {}) {
    this.support = support;
    this.config = {
      enableVisualOverlays: config.enableVisualOverlays !== false,
      showGridLines: config.showGridLines !== false,
      highlightGaps: config.highlightGaps !== false,
      showItemBounds: config.showItemBounds !== false,
      enablePerformanceMonitoring: config.enablePerformanceMonitoring !== false,
      debugColors: config.debugColors || this.getDefaultDebugColors(),
      ...config
    };
  }

  /**
   * Enable grid debugging for a specific container
   */
  enableDebugging(
    containerSelector: string,
    options: GridDebuggingOptions = {}
  ): GridDebuggingResult {
    const cacheKey = `debug-${containerSelector}-${JSON.stringify(options)}`;

    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const {
      showGridLines = true,
      showItemBounds = true,
      highlightGaps = true,
      showGridNumbers = true,
      enableHover = true,
      enableClick = true,
      showPerformanceMetrics = false
    } = options;

    const debuggingStyles: DebugStyle[] = [];
    const debuggingScripts: string[] = [];

    // Generate grid line visualization
    if (showGridLines) {
      debuggingStyles.push(...this.generateGridLineStyles(containerSelector));
    }

    // Generate item boundary visualization
    if (showItemBounds) {
      debuggingStyles.push(...this.generateItemBoundStyles(containerSelector));
    }

    // Generate gap highlighting
    if (highlightGaps) {
      debuggingStyles.push(...this.generateGapHighlightStyles(containerSelector));
    }

    // Generate grid numbering
    if (showGridNumbers) {
      debuggingStyles.push(...this.generateGridNumberStyles(containerSelector));
      debuggingScripts.push(this.generateGridNumberScript(containerSelector));
    }

    // Generate interactive debugging
    if (enableHover || enableClick) {
      debuggingScripts.push(this.generateInteractiveScript(containerSelector, {
        enableHover,
        enableClick
      }));
    }

    // Generate performance monitoring
    if (showPerformanceMetrics) {
      debuggingScripts.push(this.generatePerformanceScript(containerSelector));
    }

    const result: GridDebuggingResult = {
      containerSelector,
      debuggingStyles,
      debuggingScripts,
      css: this.generateDebuggingCSS(debuggingStyles),
      javascript: debuggingScripts.join('\n\n'),
      isActive: true,
      metadata: {
        features: {
          gridLines: showGridLines,
          itemBounds: showItemBounds,
          gapHighlights: highlightGaps,
          gridNumbers: showGridNumbers,
          interactive: enableHover || enableClick,
          performance: showPerformanceMetrics
        },
        generatedAt: Date.now()
      }
    };

    // Cache result and mark as active
    this.cache.set(cacheKey, result);
    this.activeDebugging.add(containerSelector);

    return result;
  }

  /**
   * Disable grid debugging for a specific container
   */
  disableDebugging(containerSelector: string): void {
    this.activeDebugging.delete(containerSelector);

    // Remove debugging styles and scripts
    const debugElements = document.querySelectorAll(`[data-grid-debug="${containerSelector}"]`);
    debugElements.forEach(element => element.remove());
  }

  /**
   * Generate grid analysis report
   */
  analyzeGrid(containerSelector: string): GridAnalysisResult {
    const container = document.querySelector(containerSelector) as HTMLElement;
    if (!container) {
      throw new Error(`Container not found: ${containerSelector}`);
    }

    const computedStyle = getComputedStyle(container);
    const gridItems = Array.from(container.children) as HTMLElement[];

    const analysis: GridAnalysisResult = {
      containerSelector,
      gridProperties: this.analyzeGridProperties(computedStyle),
      itemAnalysis: this.analyzeGridItems(gridItems),
      layoutMetrics: this.calculateLayoutMetrics(container, gridItems),
      recommendations: this.generateRecommendations(container, gridItems),
      performanceMetrics: this.measurePerformance(container),
      generatedAt: Date.now()
    };

    return analysis;
  }

  /**
   * Generate grid layout visualization
   */
  generateVisualization(
    containerSelector: string,
    options: VisualizationOptions = {}
  ): GridVisualizationResult {
    const {
      includeGridLines = true,
      includeItemLabels = true,
      includeGapVisualization = true,
      colorScheme = 'default',
      exportFormat = 'svg'
    } = options;

    const container = document.querySelector(containerSelector) as HTMLElement;
    if (!container) {
      throw new Error(`Container not found: ${containerSelector}`);
    }

    const visualization = this.createGridVisualization(container, {
      includeGridLines,
      includeItemLabels,
      includeGapVisualization,
      colorScheme
    });

    const result: GridVisualizationResult = {
      containerSelector,
      visualization,
      format: exportFormat,
      metadata: {
        gridColumns: this.getGridColumnCount(container),
        gridRows: this.getGridRowCount(container),
        itemCount: container.children.length,
        generatedAt: Date.now()
      }
    };

    return result;
  }

  /**
   * Monitor grid performance
   */
  startPerformanceMonitoring(containerSelector: string): PerformanceMonitor {
    const monitor = new PerformanceMonitor(containerSelector, {
      trackLayoutShifts: true,
      trackRenderTime: true,
      trackMemoryUsage: true,
      sampleInterval: 1000
    });

    monitor.start();
    return monitor;
  }

  /**
   * Clear all debugging cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private methods

  private getDefaultDebugColors(): DebugColors {
    return {
      gridLines: '#ff0000',
      itemBounds: '#00ff00',
      gaps: '#0000ff',
      numbers: '#ffffff',
      hover: '#ffff00',
      selected: '#ff00ff'
    };
  }

  private generateGridLineStyles(containerSelector: string): DebugStyle[] {
    const styles: DebugStyle[] = [];

    // Grid line overlay
    styles.push({
      selector: `${containerSelector}::before`,
      properties: {
        'content': '""',
        'position': 'absolute',
        'top': '0',
        'left': '0',
        'right': '0',
        'bottom': '0',
        'pointer-events': 'none',
        'z-index': '9999',
        'background-image': this.generateGridLinePattern(),
        'opacity': '0.5'
      },
      type: 'grid-lines'
    });

    // Grid container positioning
    styles.push({
      selector: containerSelector,
      properties: {
        'position': 'relative'
      },
      type: 'container-setup'
    });

    return styles;
  }

  private generateItemBoundStyles(containerSelector: string): DebugStyle[] {
    const styles: DebugStyle[] = [];

    // Item boundary visualization
    styles.push({
      selector: `${containerSelector} > *`,
      properties: {
        'outline': `2px solid ${this.config.debugColors.itemBounds}`,
        'outline-offset': '-1px',
        'position': 'relative'
      },
      type: 'item-bounds'
    });

    // Item labels
    styles.push({
      selector: `${containerSelector} > *::after`,
      properties: {
        'content': 'attr(data-grid-item)',
        'position': 'absolute',
        'top': '2px',
        'left': '2px',
        'background': this.config.debugColors.itemBounds,
        'color': 'white',
        'font-size': '10px',
        'padding': '2px 4px',
        'border-radius': '2px',
        'pointer-events': 'none',
        'z-index': '10000'
      },
      type: 'item-labels'
    });

    return styles;
  }

  private generateGapHighlightStyles(containerSelector: string): DebugStyle[] {
    const styles: DebugStyle[] = [];

    // Gap visualization using pseudo-elements
    styles.push({
      selector: `${containerSelector}[data-debug-gaps]::after`,
      properties: {
        'content': '""',
        'position': 'absolute',
        'top': '0',
        'left': '0',
        'right': '0',
        'bottom': '0',
        'pointer-events': 'none',
        'z-index': '9998',
        'background': this.generateGapPattern(),
        'opacity': '0.3'
      },
      type: 'gap-highlight'
    });

    return styles;
  }

  private generateGridNumberStyles(containerSelector: string): DebugStyle[] {
    const styles: DebugStyle[] = [];

    // Grid line numbers
    styles.push({
      selector: `${containerSelector} .grid-debug-number`,
      properties: {
        'position': 'absolute',
        'background': this.config.debugColors.numbers,
        'color': 'black',
        'font-size': '10px',
        'padding': '1px 3px',
        'border-radius': '2px',
        'pointer-events': 'none',
        'z-index': '10001',
        'font-family': 'monospace'
      },
      type: 'grid-numbers'
    });

    return styles;
  }

  private generateGridLinePattern(): string {
    const color = this.config.debugColors.gridLines;
    return `
      linear-gradient(to right, ${color} 1px, transparent 1px),
      linear-gradient(to bottom, ${color} 1px, transparent 1px)
    `;
  }

  private generateGapPattern(): string {
    const color = this.config.debugColors.gaps;
    return `repeating-linear-gradient(
      45deg,
      ${color},
      ${color} 2px,
      transparent 2px,
      transparent 4px
    )`;
  }

  private generateGridNumberScript(containerSelector: string): string {
    return `
      (function() {
        const container = document.querySelector('${containerSelector}');
        if (!container) return;

        const computedStyle = getComputedStyle(container);
        const columns = computedStyle.gridTemplateColumns.split(' ').length;
        const rows = computedStyle.gridTemplateRows.split(' ').length;

        // Add column numbers
        for (let i = 1; i <= columns + 1; i++) {
          const number = document.createElement('div');
          number.className = 'grid-debug-number';
          number.textContent = i.toString();
          number.style.left = \`calc(\${(i - 1) * (100% / \${columns})} - 6px)\`;
          number.style.top = '-15px';
          container.appendChild(number);
        }

        // Add row numbers
        for (let i = 1; i <= rows + 1; i++) {
          const number = document.createElement('div');
          number.className = 'grid-debug-number';
          number.textContent = i.toString();
          number.style.top = \`calc(\${(i - 1) * (100% / \${rows})} - 6px)\`;
          number.style.left = '-15px';
          container.appendChild(number);
        }

        // Label grid items
        Array.from(container.children).forEach((item, index) => {
          if (!item.classList.contains('grid-debug-number')) {
            item.setAttribute('data-grid-item', \`Item \${index + 1}\`);
          }
        });
      })();
    `;
  }

  private generateInteractiveScript(
    containerSelector: string,
    options: { enableHover: boolean; enableClick: boolean }
  ): string {
    return `
      (function() {
        const container = document.querySelector('${containerSelector}');
        if (!container) return;

        const items = Array.from(container.children).filter(
          child => !child.classList.contains('grid-debug-number')
        );

        ${options.enableHover ? `
        items.forEach(item => {
          item.addEventListener('mouseenter', function() {
            this.style.backgroundColor = '${this.config.debugColors.hover}';
            this.style.opacity = '0.8';

            // Show grid position info
            const computedStyle = getComputedStyle(this);
            const info = document.createElement('div');
            info.className = 'grid-debug-info';
            info.innerHTML = \`
              <div>Column: \${computedStyle.gridColumnStart} / \${computedStyle.gridColumnEnd}</div>
              <div>Row: \${computedStyle.gridRowStart} / \${computedStyle.gridRowEnd}</div>
            \`;
            info.style.cssText = \`
              position: absolute;
              top: -40px;
              left: 0;
              background: black;
              color: white;
              padding: 4px 8px;
              border-radius: 4px;
              font-size: 12px;
              z-index: 10002;
              pointer-events: none;
            \`;
            this.appendChild(info);
          });

          item.addEventListener('mouseleave', function() {
            this.style.backgroundColor = '';
            this.style.opacity = '';
            const info = this.querySelector('.grid-debug-info');
            if (info) info.remove();
          });
        });
        ` : ''}

        ${options.enableClick ? `
        items.forEach(item => {
          item.addEventListener('click', function() {
            // Remove previous selection
            items.forEach(i => i.classList.remove('grid-debug-selected'));

            // Add selection to current item
            this.classList.add('grid-debug-selected');
            this.style.outline = '3px solid ${this.config.debugColors.selected}';

            // Log grid information
            const computedStyle = getComputedStyle(this);
            console.log('Grid Item Debug Info:', {
              element: this,
              gridColumn: computedStyle.gridColumn,
              gridRow: computedStyle.gridRow,
              gridArea: computedStyle.gridArea,
              justifySelf: computedStyle.justifySelf,
              alignSelf: computedStyle.alignSelf
            });
          });
        });
        ` : ''}
      })();
    `;
  }

  private generatePerformanceScript(containerSelector: string): string {
    return `
      (function() {
        const container = document.querySelector('${containerSelector}');
        if (!container) return;

        // Performance monitoring
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach(entry => {
            if (entry.entryType === 'layout-shift') {
              console.log('Layout Shift detected in grid:', {
                container: '${containerSelector}',
                value: entry.value,
                sources: entry.sources
              });
            }
          });
        });

        observer.observe({ entryTypes: ['layout-shift'] });

        // Measure render performance
        const measureRenderTime = () => {
          const start = performance.now();
          requestAnimationFrame(() => {
            const end = performance.now();
            console.log('Grid render time:', {
              container: '${containerSelector}',
              renderTime: end - start,
              timestamp: Date.now()
            });
          });
        };

        // Monitor grid changes
        const mutationObserver = new MutationObserver(measureRenderTime);
        mutationObserver.observe(container, {
          childList: true,
          attributes: true,
          attributeFilter: ['style', 'class']
        });
      })();
    `;
  }

  private analyzeGridProperties(computedStyle: CSSStyleDeclaration): GridProperties {
    return {
      display: computedStyle.display,
      gridTemplateColumns: computedStyle.gridTemplateColumns,
      gridTemplateRows: computedStyle.gridTemplateRows,
      gridTemplateAreas: computedStyle.gridTemplateAreas,
      gap: computedStyle.gap,
      columnGap: computedStyle.columnGap,
      rowGap: computedStyle.rowGap,
      justifyItems: computedStyle.justifyItems,
      alignItems: computedStyle.alignItems,
      justifyContent: computedStyle.justifyContent,
      alignContent: computedStyle.alignContent,
      gridAutoFlow: computedStyle.gridAutoFlow,
      gridAutoColumns: computedStyle.gridAutoColumns,
      gridAutoRows: computedStyle.gridAutoRows
    };
  }

  private analyzeGridItems(items: HTMLElement[]): GridItemAnalysis[] {
    return items.map((item, index) => {
      const computedStyle = getComputedStyle(item);
      return {
        index,
        element: item,
        gridColumn: computedStyle.gridColumn,
        gridRow: computedStyle.gridRow,
        gridArea: computedStyle.gridArea,
        justifySelf: computedStyle.justifySelf,
        alignSelf: computedStyle.alignSelf,
        dimensions: {
          width: item.offsetWidth,
          height: item.offsetHeight
        },
        position: {
          left: item.offsetLeft,
          top: item.offsetTop
        }
      };
    });
  }

  private calculateLayoutMetrics(container: HTMLElement, items: HTMLElement[]): LayoutMetrics {
    const containerRect = container.getBoundingClientRect();
    const itemRects = items.map(item => item.getBoundingClientRect());

    return {
      containerDimensions: {
        width: containerRect.width,
        height: containerRect.height
      },
      totalItems: items.length,
      averageItemSize: {
        width: itemRects.reduce((sum, rect) => sum + rect.width, 0) / itemRects.length,
        height: itemRects.reduce((sum, rect) => sum + rect.height, 0) / itemRects.length
      },
      gridUtilization: this.calculateGridUtilization(container, items),
      overflowItems: this.detectOverflowItems(container, items)
    };
  }

  private generateRecommendations(container: HTMLElement, items: HTMLElement[]): string[] {
    const recommendations: string[] = [];
    const computedStyle = getComputedStyle(container);

    // Check for common issues
    if (computedStyle.display !== 'grid') {
      recommendations.push('Container should have display: grid');
    }

    if (!computedStyle.gridTemplateColumns || computedStyle.gridTemplateColumns === 'none') {
      recommendations.push('Consider defining explicit grid-template-columns');
    }

    if (computedStyle.gap === '0px' || !computedStyle.gap) {
      recommendations.push('Consider adding gap for better visual separation');
    }

    // Check for accessibility
    const hasAriaLabels = items.some(item => item.hasAttribute('aria-label'));
    if (!hasAriaLabels && items.length > 5) {
      recommendations.push('Consider adding aria-labels for better accessibility');
    }

    // Performance recommendations
    if (items.length > 100) {
      recommendations.push('Consider virtualization for large grids to improve performance');
    }

    return recommendations;
  }

  private measurePerformance(container: HTMLElement): PerformanceMetrics {
    const start = performance.now();

    // Force layout calculation
    container.offsetHeight;

    const layoutTime = performance.now() - start;

    return {
      layoutTime,
      memoryUsage: (performance as any).memory ? {
        used: (performance as any).memory.usedJSHeapSize,
        total: (performance as any).memory.totalJSHeapSize,
        limit: (performance as any).memory.jsHeapSizeLimit
      } : null,
      timestamp: Date.now()
    };
  }

  private createGridVisualization(
    container: HTMLElement,
    options: VisualizationRenderOptions
  ): string {
    const rect = container.getBoundingClientRect();
    const computedStyle = getComputedStyle(container);

    // Create SVG visualization
    let svg = `<svg width="${rect.width}" height="${rect.height}" xmlns="http://www.w3.org/2000/svg">`;

    if (options.includeGridLines) {
      svg += this.generateSVGGridLines(container, computedStyle);
    }

    if (options.includeItemLabels) {
      svg += this.generateSVGItemLabels(container);
    }

    if (options.includeGapVisualization) {
      svg += this.generateSVGGapVisualization(container, computedStyle);
    }

    svg += '</svg>';

    return svg;
  }

  private generateSVGGridLines(container: HTMLElement, computedStyle: CSSStyleDeclaration): string {
    // Implementation for SVG grid line generation
    return '<g class="grid-lines"></g>';
  }

  private generateSVGItemLabels(container: HTMLElement): string {
    // Implementation for SVG item label generation
    return '<g class="item-labels"></g>';
  }

  private generateSVGGapVisualization(container: HTMLElement, computedStyle: CSSStyleDeclaration): string {
    // Implementation for SVG gap visualization
    return '<g class="gap-visualization"></g>';
  }

  private getGridColumnCount(container: HTMLElement): number {
    const computedStyle = getComputedStyle(container);
    const columns = computedStyle.gridTemplateColumns;
    return columns === 'none' ? 0 : columns.split(' ').length;
  }

  private getGridRowCount(container: HTMLElement): number {
    const computedStyle = getComputedStyle(container);
    const rows = computedStyle.gridTemplateRows;
    return rows === 'none' ? 0 : rows.split(' ').length;
  }

  private calculateGridUtilization(container: HTMLElement, items: HTMLElement[]): number {
    const columns = this.getGridColumnCount(container);
    const rows = this.getGridRowCount(container);
    const totalCells = columns * rows;

    return totalCells > 0 ? (items.length / totalCells) * 100 : 0;
  }

  private detectOverflowItems(container: HTMLElement, items: HTMLElement[]): HTMLElement[] {
    const containerRect = container.getBoundingClientRect();

    return items.filter(item => {
      const itemRect = item.getBoundingClientRect();
      return itemRect.right > containerRect.right ||
             itemRect.bottom > containerRect.bottom ||
             itemRect.left < containerRect.left ||
             itemRect.top < containerRect.top;
    });
  }

  private generateDebuggingCSS(styles: DebugStyle[]): string {
    let css = '';

    styles.forEach(style => {
      css += `${style.selector} {\n`;
      Object.entries(style.properties).forEach(([property, value]) => {
        css += `  ${property}: ${value};\n`;
      });
      css += '}\n\n';
    });

    return css;
  }
}

// Performance Monitor Class
class PerformanceMonitor {
  private containerSelector: string;
  private config: PerformanceMonitorConfig;
  private isRunning: boolean = false;
  private metrics: PerformanceMetric[] = [];

  constructor(containerSelector: string, config: PerformanceMonitorConfig) {
    this.containerSelector = containerSelector;
    this.config = config;
  }

  start(): void {
    if (this.isRunning) return;

    this.isRunning = true;

    if (this.config.trackLayoutShifts) {
      this.startLayoutShiftTracking();
    }

    if (this.config.trackRenderTime) {
      this.startRenderTimeTracking();
    }

    if (this.config.trackMemoryUsage) {
      this.startMemoryTracking();
    }
  }

  stop(): void {
    this.isRunning = false;
  }

  getMetrics(): PerformanceMetric[] {
    return [...this.metrics];
  }

  private startLayoutShiftTracking(): void {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(entry => {
        this.metrics.push({
          type: 'layout-shift',
          value: (entry as any).value,
          timestamp: Date.now(),
          containerSelector: this.containerSelector
        });
      });
    });

    observer.observe({ entryTypes: ['layout-shift'] });
  }

  private startRenderTimeTracking(): void {
    const container = document.querySelector(this.containerSelector);
    if (!container) return;

    const mutationObserver = new MutationObserver(() => {
      const start = performance.now();
      requestAnimationFrame(() => {
        const end = performance.now();
        this.metrics.push({
          type: 'render-time',
          value: end - start,
          timestamp: Date.now(),
          containerSelector: this.containerSelector
        });
      });
    });

    mutationObserver.observe(container, {
      childList: true,
      attributes: true,
      subtree: true
    });
  }

  private startMemoryTracking(): void {
    if (!(performance as any).memory) return;

    setInterval(() => {
      if (!this.isRunning) return;

      this.metrics.push({
        type: 'memory-usage',
        value: (performance as any).memory.usedJSHeapSize,
        timestamp: Date.now(),
        containerSelector: this.containerSelector
      });
    }, this.config.sampleInterval);
  }
}

// Supporting interfaces and types
interface GridDebuggingConfig {
  enableVisualOverlays?: boolean;
  showGridLines?: boolean;
  highlightGaps?: boolean;
  showItemBounds?: boolean;
  enablePerformanceMonitoring?: boolean;
  debugColors?: DebugColors;
}

interface DebugColors {
  gridLines: string;
  itemBounds: string;
  gaps: string;
  numbers: string;
  hover: string;
  selected: string;
}

interface DebugStyle {
  selector: string;
  properties: Record<string, string>;
  type: string;
}

interface GridAnalysisResult {
  containerSelector: string;
  gridProperties: GridProperties;
  itemAnalysis: GridItemAnalysis[];
  layoutMetrics: LayoutMetrics;
  recommendations: string[];
  performanceMetrics: PerformanceMetrics;
  generatedAt: number;
}

interface GridProperties {
  display: string;
  gridTemplateColumns: string;
  gridTemplateRows: string;
  gridTemplateAreas: string;
  gap: string;
  columnGap: string;
  rowGap: string;
  justifyItems: string;
  alignItems: string;
  justifyContent: string;
  alignContent: string;
  gridAutoFlow: string;
  gridAutoColumns: string;
  gridAutoRows: string;
}

interface GridItemAnalysis {
  index: number;
  element: HTMLElement;
  gridColumn: string;
  gridRow: string;
  gridArea: string;
  justifySelf: string;
  alignSelf: string;
  dimensions: { width: number; height: number };
  position: { left: number; top: number };
}

interface LayoutMetrics {
  containerDimensions: { width: number; height: number };
  totalItems: number;
  averageItemSize: { width: number; height: number };
  gridUtilization: number;
  overflowItems: HTMLElement[];
}

interface PerformanceMetrics {
  layoutTime: number;
  memoryUsage: {
    used: number;
    total: number;
    limit: number;
  } | null;
  timestamp: number;
}

interface VisualizationOptions {
  includeGridLines?: boolean;
  includeItemLabels?: boolean;
  includeGapVisualization?: boolean;
  colorScheme?: string;
  exportFormat?: 'svg' | 'png' | 'pdf';
}

interface VisualizationRenderOptions {
  includeGridLines: boolean;
  includeItemLabels: boolean;
  includeGapVisualization: boolean;
  colorScheme: string;
}

interface GridVisualizationResult {
  containerSelector: string;
  visualization: string;
  format: string;
  metadata: {
    gridColumns: number;
    gridRows: number;
    itemCount: number;
    generatedAt: number;
  };
}

interface PerformanceMonitorConfig {
  trackLayoutShifts: boolean;
  trackRenderTime: boolean;
  trackMemoryUsage: boolean;
  sampleInterval: number;
}

interface PerformanceMetric {
  type: 'layout-shift' | 'render-time' | 'memory-usage';
  value: number;
  timestamp: number;
  containerSelector: string;
}

// Utility functions
export function createGridDebuggingTools(
  support: EnhancedModernCSSSupport,
  config?: GridDebuggingConfig
): GridDebuggingTools {
  return new GridDebuggingTools(support, config);
}

export function enableGridDebugging(
  containerSelector: string,
  support: EnhancedModernCSSSupport,
  options?: GridDebuggingOptions
): GridDebuggingResult {
  const tools = new GridDebuggingTools(support);
  return tools.enableDebugging(containerSelector, options);
}

export function analyzeGridLayout(
  containerSelector: string,
  support: EnhancedModernCSSSupport
): GridAnalysisResult {
  const tools = new GridDebuggingTools(support);
  return tools.analyzeGrid(containerSelector);
}

export function generateGridVisualization(
  containerSelector: string,
  support: EnhancedModernCSSSupport,
  options?: VisualizationOptions
): GridVisualizationResult {
  const tools = new GridDebuggingTools(support);
  return tools.generateVisualization(containerSelector, options);
}
