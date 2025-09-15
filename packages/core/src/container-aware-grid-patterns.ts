import type {
  EnhancedModernCSSSupport,
  ContainerAwareGridTokens,
  GridPatternOptions,
  GridPatternResult
} from './types';

/**
 * Container-Aware Grid Patterns
 * Provides intelligent grid systems that adapt to container dimensions,
 * content requirements, and responsive breakpoints with modern CSS Grid features.
 */
export class ContainerAwareGridManager {
  private support: EnhancedModernCSSSupport;
  private cache: Map<string, GridPatternResult> = new Map();
  private config: GridPatternConfig;

  constructor(support: EnhancedModernCSSSupport, config: GridPatternConfig = {}) {
    this.support = support;
    this.config = {
      cacheResults: config.cacheResults !== false,
      useSubgrid: config.useSubgrid !== false,
      enableIntrinsicSizing: config.enableIntrinsicSizing !== false,
      generateFallbacks: config.generateFallbacks !== false,
      optimizeForPerformance: config.optimizeForPerformance !== false,
      ...config
    };
  }

  /**
   * Generate responsive grid pattern based on container queries
   */
  generateResponsiveGrid(
    containerName: string,
    options: ResponsiveGridOptions
  ): GridPatternResult {
    const cacheKey = `responsive-${containerName}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const {
      minColumns = 1,
      maxColumns = 12,
      minItemWidth = '200px',
      maxItemWidth = '1fr',
      gap = '1rem',
      breakpoints = this.getDefaultBreakpoints()
    } = options;

    const gridRules: GridRule[] = [];
    const containerQueries: string[] = [];

    // Generate base grid
    const baseGrid = this.createBaseGrid({
      columns: minColumns,
      gap,
      itemWidth: minItemWidth
    });

    gridRules.push({
      selector: `.grid-${containerName}`,
      properties: baseGrid.properties,
      containerQuery: null
    });

    // Generate responsive variations
    breakpoints.forEach((breakpoint, index) => {
      const columns = Math.min(maxColumns, minColumns + index + 1);
      const itemWidth = this.calculateOptimalItemWidth(breakpoint.width, columns, gap);

      const responsiveGrid = this.createResponsiveGrid({
        containerName,
        breakpoint,
        columns,
        gap,
        itemWidth
      });

      gridRules.push({
        selector: `.grid-${containerName}`,
        properties: responsiveGrid.properties,
        containerQuery: `@container ${containerName} (min-width: ${breakpoint.width})`
      });

      containerQueries.push(responsiveGrid.containerQuery);
    });

    // Add auto-fit pattern for maximum flexibility
    if (options.enableAutoFit !== false) {
      const autoFitGrid = this.createAutoFitGrid({
        minItemWidth,
        maxItemWidth,
        gap
      });

      gridRules.push({
        selector: `.grid-${containerName}-auto`,
        properties: autoFitGrid.properties,
        containerQuery: null
      });
    }

    const result: GridPatternResult = {
      containerName,
      gridRules,
      containerQueries,
      css: this.generateCSS(gridRules),
      tokens: this.generateGridTokens(containerName, options),
      metadata: {
        type: 'responsive',
        breakpoints: breakpoints.length,
        maxColumns,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, result);
    }

    return result;
  }

  /**
   * Generate content-aware grid that adapts to item content
   */
  generateContentAwareGrid(
    containerName: string,
    options: ContentAwareGridOptions
  ): GridPatternResult {
    const cacheKey = `content-aware-${containerName}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const {
      contentTypes = ['text', 'image', 'mixed'],
      aspectRatios = ['1:1', '16:9', '4:3'],
      densityLevels = ['sparse', 'normal', 'dense'],
      gap = '1rem'
    } = options;

    const gridRules: GridRule[] = [];
    const containerQueries: string[] = [];

    // Generate grids for different content types
    contentTypes.forEach(contentType => {
      aspectRatios.forEach(aspectRatio => {
        densityLevels.forEach(density => {
          const gridConfig = this.getContentAwareConfig(contentType, aspectRatio, density);
          const grid = this.createContentAwareGrid({
            containerName,
            contentType,
            aspectRatio,
            density,
            gap,
            ...gridConfig
          });

          gridRules.push({
            selector: `.grid-${containerName}-${contentType}-${aspectRatio.replace(':', 'x')}-${density}`,
            properties: grid.properties,
            containerQuery: grid.containerQuery
          });

          if (grid.containerQuery) {
            containerQueries.push(grid.containerQuery);
          }
        });
      });
    });

    // Add masonry-style grid for mixed content
    if (this.support.features.cssGrid && options.enableMasonry !== false) {
      const masonryGrid = this.createMasonryGrid({
        containerName,
        gap,
        columns: options.masonryColumns || 'auto-fit'
      });

      gridRules.push({
        selector: `.grid-${containerName}-masonry`,
        properties: masonryGrid.properties,
        containerQuery: null
      });
    }

    const result: GridPatternResult = {
      containerName,
      gridRules,
      containerQueries,
      css: this.generateCSS(gridRules),
      tokens: this.generateContentAwareTokens(containerName, options),
      metadata: {
        type: 'content-aware',
        contentTypes: contentTypes.length,
        aspectRatios: aspectRatios.length,
        densityLevels: densityLevels.length,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, result);
    }

    return result;
  }

  /**
   * Generate adaptive grid that changes based on available space
   */
  generateAdaptiveGrid(
    containerName: string,
    options: AdaptiveGridOptions
  ): GridPatternResult {
    const cacheKey = `adaptive-${containerName}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const {
      minItemSize = '150px',
      maxItemSize = '300px',
      preferredRatio = 1,
      gap = '1rem',
      adaptationStrategy = 'space-optimized'
    } = options;

    const gridRules: GridRule[] = [];
    const containerQueries: string[] = [];

    // Generate adaptive patterns for different container sizes
    const adaptiveBreakpoints = this.generateAdaptiveBreakpoints(minItemSize, maxItemSize, preferredRatio);

    adaptiveBreakpoints.forEach((breakpoint, index) => {
      const grid = this.createAdaptiveGrid({
        containerName,
        breakpoint,
        adaptationStrategy,
        gap,
        itemSize: breakpoint.itemSize,
        columns: breakpoint.columns
      });

      const selector = index === 0 ?
        `.grid-${containerName}-adaptive` :
        `.grid-${containerName}-adaptive`;

      gridRules.push({
        selector,
        properties: grid.properties,
        containerQuery: breakpoint.containerQuery
      });

      if (breakpoint.containerQuery) {
        containerQueries.push(breakpoint.containerQuery);
      }
    });

    // Add intrinsic sizing support
    if (this.config.enableIntrinsicSizing && this.support.features.intrinsicSizing) {
      const intrinsicGrid = this.createIntrinsicGrid({
        containerName,
        gap,
        minSize: minItemSize,
        maxSize: maxItemSize
      });

      gridRules.push({
        selector: `.grid-${containerName}-intrinsic`,
        properties: intrinsicGrid.properties,
        containerQuery: null
      });
    }

    const result: GridPatternResult = {
      containerName,
      gridRules,
      containerQueries,
      css: this.generateCSS(gridRules),
      tokens: this.generateAdaptiveTokens(containerName, options),
      metadata: {
        type: 'adaptive',
        breakpoints: adaptiveBreakpoints.length,
        strategy: adaptationStrategy,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, result);
    }

    return result;
  }

  /**
   * Generate nested grid with subgrid support
   */
  generateNestedGrid(
    containerName: string,
    options: NestedGridOptions
  ): GridPatternResult {
    const cacheKey = `nested-${containerName}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const {
      parentGrid,
      childGrids = [],
      inheritColumns = true,
      inheritRows = false,
      gap = '1rem'
    } = options;

    const gridRules: GridRule[] = [];
    const containerQueries: string[] = [];

    // Create parent grid
    const parentGridRule = this.createParentGrid({
      containerName,
      parentGrid,
      gap
    });

    gridRules.push({
      selector: `.grid-${containerName}-parent`,
      properties: parentGridRule.properties,
      containerQuery: null
    });

    // Create child grids with subgrid support
    childGrids.forEach((childGrid, index) => {
      const childGridRule = this.createChildGrid({
        containerName,
        childGrid,
        parentGrid,
        inheritColumns,
        inheritRows,
        gap,
        index
      });

      gridRules.push({
        selector: `.grid-${containerName}-child-${index + 1}`,
        properties: childGridRule.properties,
        containerQuery: childGridRule.containerQuery
      });

      if (childGridRule.containerQuery) {
        containerQueries.push(childGridRule.containerQuery);
      }
    });

    // Add fallback for browsers without subgrid support
    if (this.config.generateFallbacks && !this.support.features.subgrid) {
      const fallbackRules = this.generateSubgridFallbacks(containerName, parentGrid, childGrids);
      gridRules.push(...fallbackRules);
    }

    const result: GridPatternResult = {
      containerName,
      gridRules,
      containerQueries,
      css: this.generateCSS(gridRules),
      tokens: this.generateNestedTokens(containerName, options),
      metadata: {
        type: 'nested',
        parentGrid: parentGrid.type,
        childGrids: childGrids.length,
        hasSubgrid: this.support.features.subgrid,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, result);
    }

    return result;
  }

  /**
   * Clear grid pattern cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private methods

  private getDefaultBreakpoints(): GridBreakpoint[] {
    return [
      { name: 'sm', width: '320px' },
      { name: 'md', width: '768px' },
      { name: 'lg', width: '1024px' },
      { name: 'xl', width: '1280px' },
      { name: '2xl', width: '1536px' }
    ];
  }

  private createBaseGrid(config: BaseGridConfig): GridResult {
    const { columns, gap, itemWidth } = config;

    return {
      properties: {
        'display': 'grid',
        'grid-template-columns': `repeat(${columns}, ${itemWidth})`,
        'gap': gap,
        'container-type': 'inline-size'
      }
    };
  }

  private createResponsiveGrid(config: ResponsiveGridConfig): GridResult {
    const { containerName, breakpoint, columns, gap, itemWidth } = config;

    return {
      properties: {
        'grid-template-columns': `repeat(${columns}, ${itemWidth})`,
        'gap': gap
      },
      containerQuery: `@container ${containerName} (min-width: ${breakpoint.width})`
    };
  }

  private createAutoFitGrid(config: AutoFitGridConfig): GridResult {
    const { minItemWidth, maxItemWidth, gap } = config;

    return {
      properties: {
        'display': 'grid',
        'grid-template-columns': `repeat(auto-fit, minmax(${minItemWidth}, ${maxItemWidth}))`,
        'gap': gap,
        'container-type': 'inline-size'
      }
    };
  }

  private createContentAwareGrid(config: ContentAwareGridConfig): GridResult {
    const { containerName, contentType, aspectRatio, density, gap } = config;

    const gridConfig = this.getContentGridConfig(contentType, aspectRatio, density);
    const containerQuery = this.getContentContainerQuery(containerName, contentType, density);

    return {
      properties: {
        'display': 'grid',
        'grid-template-columns': gridConfig.columns,
        'grid-template-rows': gridConfig.rows,
        'gap': gap,
        'align-items': gridConfig.alignItems,
        'justify-items': gridConfig.justifyItems
      },
      containerQuery
    };
  }

  private createMasonryGrid(config: MasonryGridConfig): GridResult {
    const { containerName, gap, columns } = config;

    const properties: Record<string, string> = {
      'display': 'grid',
      'gap': gap,
      'align-items': 'start'
    };

    if (typeof columns === 'string') {
      properties['grid-template-columns'] = `repeat(${columns}, minmax(200px, 1fr))`;
    } else {
      properties['grid-template-columns'] = `repeat(${columns}, 1fr)`;
    }

    // Add masonry support when available
    if (this.support.features.masonry) {
      properties['grid-template-rows'] = 'masonry';
    } else {
      // Fallback: use auto-sizing rows
      properties['grid-auto-rows'] = 'min-content';
    }

    return {
      properties
    };
  }

  private createAdaptiveGrid(config: AdaptiveGridConfig): GridResult {
    const { breakpoint, adaptationStrategy, gap, itemSize, columns } = config;

    let gridColumns: string;

    switch (adaptationStrategy) {
      case 'space-optimized':
        gridColumns = `repeat(auto-fit, minmax(${itemSize}, 1fr))`;
        break;
      case 'content-optimized':
        gridColumns = `repeat(${columns}, minmax(${itemSize}, max-content))`;
        break;
      case 'balanced':
        gridColumns = `repeat(auto-fill, minmax(${itemSize}, 1fr))`;
        break;
      default:
        gridColumns = `repeat(auto-fit, minmax(${itemSize}, 1fr))`;
    }

    return {
      properties: {
        'grid-template-columns': gridColumns,
        'gap': gap
      }
    };
  }

  private createIntrinsicGrid(config: IntrinsicGridConfig): GridResult {
    const { gap, minSize, maxSize } = config;

    return {
      properties: {
        'display': 'grid',
        'grid-template-columns': `repeat(auto-fit, minmax(min(${minSize}, 100%), ${maxSize}))`,
        'gap': gap,
        'container-type': 'inline-size'
      }
    };
  }

  private createParentGrid(config: ParentGridConfig): GridResult {
    const { parentGrid, gap } = config;

    const properties: Record<string, string> = {
      'display': 'grid',
      'gap': gap,
      'container-type': 'inline-size'
    };

    if (parentGrid.columns) {
      properties['grid-template-columns'] = parentGrid.columns;
    }

    if (parentGrid.rows) {
      properties['grid-template-rows'] = parentGrid.rows;
    }

    if (parentGrid.areas) {
      properties['grid-template-areas'] = parentGrid.areas;
    }

    return { properties };
  }

  private createChildGrid(config: ChildGridConfig): GridResult {
    const { childGrid, inheritColumns, inheritRows, gap, index } = config;

    const properties: Record<string, string> = {
      'display': 'grid',
      'gap': gap
    };

    // Use subgrid if supported and inheritance is enabled
    if (this.config.useSubgrid && this.support.features.subgrid) {
      if (inheritColumns) {
        properties['grid-template-columns'] = 'subgrid';
      }
      if (inheritRows) {
        properties['grid-template-rows'] = 'subgrid';
      }
    }

    // Override with child-specific configuration
    if (childGrid.columns && !inheritColumns) {
      properties['grid-template-columns'] = childGrid.columns;
    }

    if (childGrid.rows && !inheritRows) {
      properties['grid-template-rows'] = childGrid.rows;
    }

    if (childGrid.span) {
      properties['grid-column'] = `span ${childGrid.span.columns || 1}`;
      properties['grid-row'] = `span ${childGrid.span.rows || 1}`;
    }

    return {
      properties,
      containerQuery: childGrid.containerQuery
    };
  }

  private generateSubgridFallbacks(
    containerName: string,
    parentGrid: ParentGridDefinition,
    childGrids: ChildGridDefinition[]
  ): GridRule[] {
    const fallbackRules: GridRule[] = [];

    childGrids.forEach((childGrid, index) => {
      // Create fallback grid that mimics subgrid behavior
      const fallbackProperties: Record<string, string> = {
        'display': 'grid',
        'grid-template-columns': parentGrid.columns || 'repeat(auto-fit, 1fr)',
        'gap': 'inherit'
      };

      fallbackRules.push({
        selector: `.no-subgrid .grid-${containerName}-child-${index + 1}`,
        properties: fallbackProperties,
        containerQuery: null
      });
    });

    return fallbackRules;
  }

  private calculateOptimalItemWidth(containerWidth: string, columns: number, gap: string): string {
    // Convert container width to pixels for calculation
    const widthValue = parseInt(containerWidth);
    const gapValue = parseInt(gap) || 16;

    const availableWidth = widthValue - (gapValue * (columns - 1));
    const itemWidth = Math.floor(availableWidth / columns);

    return `${itemWidth}px`;
  }

  private generateAdaptiveBreakpoints(
    minItemSize: string,
    maxItemSize: string,
    preferredRatio: number
  ): AdaptiveBreakpoint[] {
    const minSize = parseInt(minItemSize);
    const maxSize = parseInt(maxItemSize);
    const breakpoints: AdaptiveBreakpoint[] = [];

    // Generate breakpoints based on item size constraints
    for (let columns = 1; columns <= 6; columns++) {
      const itemSize = Math.min(maxSize, Math.max(minSize, maxSize / columns));
      const containerWidth = (itemSize * columns) + (16 * (columns - 1)); // 16px gap

      breakpoints.push({
        columns,
        itemSize: `${itemSize}px`,
        containerQuery: columns > 1 ? `@container (min-width: ${containerWidth}px)` : null
      });
    }

    return breakpoints;
  }

  private getContentAwareConfig(
    contentType: string,
    aspectRatio: string,
    density: string
  ): ContentGridConfig {
    const configs: Record<string, Record<string, Record<string, ContentGridConfig>>> = {
      'text': {
        '1:1': {
          'sparse': { columns: 'repeat(auto-fit, minmax(300px, 1fr))', alignItems: 'start' },
          'normal': { columns: 'repeat(auto-fit, minmax(250px, 1fr))', alignItems: 'start' },
          'dense': { columns: 'repeat(auto-fit, minmax(200px, 1fr))', alignItems: 'start' }
        }
      },
      'image': {
        '16:9': {
          'sparse': { columns: 'repeat(auto-fit, minmax(400px, 1fr))', alignItems: 'center' },
          'normal': { columns: 'repeat(auto-fit, minmax(300px, 1fr))', alignItems: 'center' },
          'dense': { columns: 'repeat(auto-fit, minmax(250px, 1fr))', alignItems: 'center' }
        }
      },
      'mixed': {
        '1:1': {
          'sparse': { columns: 'repeat(auto-fit, minmax(350px, 1fr))', alignItems: 'stretch' },
          'normal': { columns: 'repeat(auto-fit, minmax(280px, 1fr))', alignItems: 'stretch' },
          'dense': { columns: 'repeat(auto-fit, minmax(220px, 1fr))', alignItems: 'stretch' }
        }
      }
    };

    return configs[contentType]?.[aspectRatio]?.[density] || {
      columns: 'repeat(auto-fit, minmax(250px, 1fr))',
      alignItems: 'stretch'
    };
  }

  private getContentGridConfig(
    contentType: string,
    aspectRatio: string,
    density: string
  ): ContentGridConfig {
    const config = this.getContentAwareConfig(contentType, aspectRatio, density);

    return {
      columns: config.columns,
      rows: config.rows || 'auto',
      alignItems: config.alignItems || 'stretch',
      justifyItems: config.justifyItems || 'stretch'
    };
  }

  private getContentContainerQuery(
    containerName: string,
    contentType: string,
    density: string
  ): string | null {
    const minWidths: Record<string, Record<string, string>> = {
      'text': { 'sparse': '600px', 'normal': '500px', 'dense': '400px' },
      'image': { 'sparse': '800px', 'normal': '600px', 'dense': '500px' },
      'mixed': { 'sparse': '700px', 'normal': '550px', 'dense': '450px' }
    };

    const minWidth = minWidths[contentType]?.[density];
    return minWidth ? `@container ${containerName} (min-width: ${minWidth})` : null;
  }

  private generateCSS(gridRules: GridRule[]): string {
    let css = '';

    gridRules.forEach(rule => {
      if (rule.containerQuery) {
        css += `${rule.containerQuery} {\n`;
        css += `  ${rule.selector} {\n`;
      } else {
        css += `${rule.selector} {\n`;
      }

      Object.entries(rule.properties).forEach(([property, value]) => {
        const indent = rule.containerQuery ? '    ' : '  ';
        css += `${indent}${property}: ${value};\n`;
      });

      if (rule.containerQuery) {
        css += '  }\n';
        css += '}\n\n';
      } else {
        css += '}\n\n';
      }
    });

    return css;
  }

  private generateGridTokens(
    containerName: string,
    options: ResponsiveGridOptions
  ): ContainerAwareGridTokens {
    return {
      container: containerName,
      minColumns: options.minColumns || 1,
      maxColumns: options.maxColumns || 12,
      minItemWidth: options.minItemWidth || '200px',
      maxItemWidth: options.maxItemWidth || '1fr',
      gap: options.gap || '1rem',
      breakpoints: options.breakpoints || this.getDefaultBreakpoints()
    };
  }

  private generateContentAwareTokens(
    containerName: string,
    options: ContentAwareGridOptions
  ): ContainerAwareGridTokens {
    return {
      container: containerName,
      contentTypes: options.contentTypes || ['text', 'image', 'mixed'],
      aspectRatios: options.aspectRatios || ['1:1', '16:9', '4:3'],
      densityLevels: options.densityLevels || ['sparse', 'normal', 'dense'],
      gap: options.gap || '1rem'
    };
  }

  private generateAdaptiveTokens(
    containerName: string,
    options: AdaptiveGridOptions
  ): ContainerAwareGridTokens {
    return {
      container: containerName,
      minItemSize: options.minItemSize || '150px',
      maxItemSize: options.maxItemSize || '300px',
      preferredRatio: options.preferredRatio || 1,
      adaptationStrategy: options.adaptationStrategy || 'space-optimized',
      gap: options.gap || '1rem'
    };
  }

  private generateNestedTokens(
    containerName: string,
    options: NestedGridOptions
  ): ContainerAwareGridTokens {
    return {
      container: containerName,
      parentGrid: options.parentGrid,
      childGrids: options.childGrids || [],
      inheritColumns: options.inheritColumns !== false,
      inheritRows: options.inheritRows === true,
      gap: options.gap || '1rem'
    };
  }
}

// Supporting interfaces and types
interface GridPatternConfig {
  cacheResults?: boolean;
  useSubgrid?: boolean;
  enableIntrinsicSizing?: boolean;
  generateFallbacks?: boolean;
  optimizeForPerformance?: boolean;
}

interface ResponsiveGridOptions {
  minColumns?: number;
  maxColumns?: number;
  minItemWidth?: string;
  maxItemWidth?: string;
  gap?: string;
  breakpoints?: GridBreakpoint[];
  enableAutoFit?: boolean;
}

interface ContentAwareGridOptions {
  contentTypes?: string[];
  aspectRatios?: string[];
  densityLevels?: string[];
  gap?: string;
  enableMasonry?: boolean;
  masonryColumns?: number | string;
}

interface AdaptiveGridOptions {
  minItemSize?: string;
  maxItemSize?: string;
  preferredRatio?: number;
  gap?: string;
  adaptationStrategy?: 'space-optimized' | 'content-optimized' | 'balanced';
}

interface NestedGridOptions {
  parentGrid: ParentGridDefinition;
  childGrids?: ChildGridDefinition[];
  inheritColumns?: boolean;
  inheritRows?: boolean;
  gap?: string;
}

interface GridBreakpoint {
  name: string;
  width: string;
}

interface GridRule {
  selector: string;
  properties: Record<string, string>;
  containerQuery: string | null;
}

interface GridResult {
  properties: Record<string, string>;
  containerQuery?: string;
}

interface BaseGridConfig {
  columns: number;
  gap: string;
  itemWidth: string;
}

interface ResponsiveGridConfig {
  containerName: string;
  breakpoint: GridBreakpoint;
  columns: number;
  gap: string;
  itemWidth: string;
}

interface AutoFitGridConfig {
  minItemWidth: string;
  maxItemWidth: string;
  gap: string;
}

interface ContentAwareGridConfig {
  containerName: string;
  contentType: string;
  aspectRatio: string;
  density: string;
  gap: string;
}

interface ContentGridConfig {
  columns: string;
  rows?: string;
  alignItems?: string;
  justifyItems?: string;
}

interface MasonryGridConfig {
  containerName: string;
  gap: string;
  columns: number | string;
}

interface AdaptiveGridConfig {
  breakpoint: AdaptiveBreakpoint;
  adaptationStrategy: string;
  gap: string;
  itemSize: string;
  columns: number;
}

interface AdaptiveBreakpoint {
  columns: number;
  itemSize: string;
  containerQuery: string | null;
}

interface IntrinsicGridConfig {
  containerName: string;
  gap: string;
  minSize: string;
  maxSize: string;
}

interface ParentGridConfig {
  containerName: string;
  parentGrid: ParentGridDefinition;
  gap: string;
}

interface ChildGridConfig {
  containerName: string;
  childGrid: ChildGridDefinition;
  parentGrid: ParentGridDefinition;
  inheritColumns: boolean;
  inheritRows: boolean;
  gap: string;
  index: number;
}

interface ParentGridDefinition {
  type: string;
  columns?: string;
  rows?: string;
  areas?: string;
}

interface ChildGridDefinition {
  columns?: string;
  rows?: string;
  span?: {
    columns?: number;
    rows?: number;
  };
  containerQuery?: string;
}

// Utility functions
export function createContainerAwareGridManager(
  support: EnhancedModernCSSSupport,
  config?: GridPatternConfig
): ContainerAwareGridManager {
  return new ContainerAwareGridManager(support, config);
}

export function generateResponsiveGridPattern(
  containerName: string,
  options: ResponsiveGridOptions,
  support: EnhancedModernCSSSupport
): GridPatternResult {
  const manager = new ContainerAwareGridManager(support);
  return manager.generateResponsiveGrid(containerName, options);
}

export function generateContentAwareGridPattern(
  containerName: string,
  options: ContentAwareGridOptions,
  support: EnhancedModernCSSSupport
): GridPatternResult {
  const manager = new ContainerAwareGridManager(support);
  return manager.generateContentAwareGrid(containerName, options);
}

export function generateAdaptiveGridPattern(
  containerName: string,
  options: AdaptiveGridOptions,
  support: EnhancedModernCSSSupport
): GridPatternResult {
  const manager = new ContainerAwareGridManager(support);
  return manager.generateAdaptiveGrid(containerName, options);
}

export function generateNestedGridPattern(
  containerName: string,
  options: NestedGridOptions,
  support: EnhancedModernCSSSupport
): GridPatternResult {
  const manager = new ContainerAwareGridManager(support);
  return manager.generateNestedGrid(containerName, options);
}
