import type {
  EnhancedModernCSSSupport,
  ResponsiveGridUtilityOptions,
  ResponsiveGridUtilityResult
} from './types';

/**
 * Responsive Grid Utilities
 * Provides utility classes and functions for creating responsive grid layouts
 * with container queries, breakpoint management, and dynamic grid adjustments.
 */
export class ResponsiveGridUtilities {
  private support: EnhancedModernCSSSupport;
  private cache: Map<string, ResponsiveGridUtilityResult> = new Map();
  private config: ResponsiveGridConfig;

  constructor(support: EnhancedModernCSSSupport, config: ResponsiveGridConfig = {}) {
    this.support = support;
    this.config = {
      cacheResults: config.cacheResults !== false,
      generateUtilityClasses: config.generateUtilityClasses !== false,
      includeBreakpointHelpers: config.includeBreakpointHelpers !== false,
      optimizeForPerformance: config.optimizeForPerformance !== false,
      customBreakpoints: config.customBreakpoints || this.getDefaultBreakpoints(),
      ...config
    };
  }

  /**
   * Generate responsive grid utility classes
   */
  generateUtilityClasses(options: UtilityClassOptions = {}): ResponsiveGridUtilityResult {
    const cacheKey = `utility-classes-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const {
      prefix = 'grid',
      includeColumns = true,
      includeRows = true,
      includeGap = true,
      includeAlignment = true,
      includeSpanning = true,
      maxColumns = 12,
      maxRows = 6
    } = options;

    const utilities: GridUtility[] = [];
    const breakpoints = this.config.customBreakpoints || this.getDefaultBreakpoints();

    // Generate base grid utilities
    if (includeColumns) {
      utilities.push(...this.generateColumnUtilities(prefix, maxColumns));
    }

    if (includeRows) {
      utilities.push(...this.generateRowUtilities(prefix, maxRows));
    }

    if (includeGap) {
      utilities.push(...this.generateGapUtilities(prefix));
    }

    if (includeAlignment) {
      utilities.push(...this.generateAlignmentUtilities(prefix));
    }

    if (includeSpanning) {
      utilities.push(...this.generateSpanningUtilities(prefix, maxColumns, maxRows));
    }

    // Generate responsive variants for each breakpoint
    const responsiveUtilities: GridUtility[] = [];
    breakpoints.forEach(breakpoint => {
      utilities.forEach(utility => {
        const responsiveUtility = this.createResponsiveVariant(utility, breakpoint);
        responsiveUtilities.push(responsiveUtility);
      });
    });

    utilities.push(...responsiveUtilities);

    // Generate auto-fit and auto-fill utilities
    utilities.push(...this.generateAutoUtilities(prefix));

    // Generate container query utilities
    if (this.support.containerQueries) {
      utilities.push(...this.generateContainerQueryUtilities(prefix));
    }

    const result: ResponsiveGridUtilityResult = {
      utilities,
      css: this.generateUtilityCSS(utilities),
      breakpoints,
      metadata: {
        totalUtilities: utilities.length,
        breakpoints: breakpoints.length,
        hasContainerQueries: this.support.containerQueries,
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
   * Generate responsive grid system with custom breakpoints
   */
  generateResponsiveSystem(options: ResponsiveSystemOptions): ResponsiveGridUtilityResult {
    const cacheKey = `responsive-system-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const {
      containerName = 'main',
      columns = 12,
      gutters = ['0', '0.5rem', '1rem', '1.5rem', '2rem', '3rem'],
      breakpoints = this.config.customBreakpoints
    } = options;

    const utilities: GridUtility[] = [];

    // Generate base grid container
    utilities.push({
      className: `${containerName}-grid`,
      properties: {
        'display': 'grid',
        'container-type': 'inline-size',
        'width': '100%'
      },
      containerQuery: null,
      breakpoint: null
    });

    // Generate column utilities for each breakpoint
    breakpoints.forEach(breakpoint => {
      for (let i = 1; i <= columns; i++) {
        utilities.push({
          className: `${containerName}-cols-${i}`,
          properties: {
            'grid-template-columns': `repeat(${i}, 1fr)`
          },
          containerQuery: `@container ${containerName} (min-width: ${breakpoint.minWidth})`,
          breakpoint: breakpoint.name
        });
      }

      // Generate gap utilities for each breakpoint
      gutters.forEach((gutter, index) => {
        utilities.push({
          className: `${containerName}-gap-${index}`,
          properties: {
            'gap': gutter
          },
          containerQuery: breakpoint.minWidth !== '0' ?
            `@container ${containerName} (min-width: ${breakpoint.minWidth})` : null,
          breakpoint: breakpoint.name
        });
      });
    });

    // Generate item utilities
    utilities.push(...this.generateItemUtilities(containerName, columns));

    // Generate auto-placement utilities
    utilities.push(...this.generateAutoPlacementUtilities(containerName));

    const result: ResponsiveGridUtilityResult = {
      utilities,
      css: this.generateUtilityCSS(utilities),
      breakpoints,
      metadata: {
        totalUtilities: utilities.length,
        columns,
        gutters: gutters.length,
        containerName,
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
   * Generate dynamic grid utilities that adapt to content
   */
  generateDynamicUtilities(options: DynamicUtilityOptions): ResponsiveGridUtilityResult {
    const cacheKey = `dynamic-utilities-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const {
      prefix = 'dynamic',
      minItemWidth = '200px',
      maxItemWidth = '1fr',
      aspectRatios = ['1:1', '16:9', '4:3', '3:2'],
      densities = ['sparse', 'normal', 'dense']
    } = options;

    const utilities: GridUtility[] = [];

    // Generate auto-fit utilities with different item sizes
    const itemSizes = ['150px', '200px', '250px', '300px', '350px'];
    itemSizes.forEach((size, index) => {
      utilities.push({
        className: `${prefix}-auto-${index + 1}`,
        properties: {
          'display': 'grid',
          'grid-template-columns': `repeat(auto-fit, minmax(${size}, 1fr))`,
          'gap': '1rem'
        },
        containerQuery: null,
        breakpoint: null
      });
    });

    // Generate aspect ratio utilities
    aspectRatios.forEach(ratio => {
      const [width, height] = ratio.split(':').map(Number);
      const aspectValue = (height / width * 100).toFixed(2);

      utilities.push({
        className: `${prefix}-aspect-${ratio.replace(':', 'x')}`,
        properties: {
          'aspect-ratio': ratio,
          // Fallback for browsers without aspect-ratio support
          'position': 'relative'
        },
        containerQuery: null,
        breakpoint: null
      });

      // Add fallback pseudo-element for aspect ratio
      utilities.push({
        className: `${prefix}-aspect-${ratio.replace(':', 'x')}::before`,
        properties: {
          'content': '""',
          'display': 'block',
          'padding-top': `${aspectValue}%`
        },
        containerQuery: null,
        breakpoint: null
      });
    });

    // Generate density utilities
    densities.forEach(density => {
      const densityConfig = this.getDensityConfig(density);

      utilities.push({
        className: `${prefix}-${density}`,
        properties: {
          'grid-template-columns': densityConfig.columns,
          'gap': densityConfig.gap,
          'align-items': densityConfig.alignItems
        },
        containerQuery: null,
        breakpoint: null
      });
    });

    // Generate masonry utilities
    if (this.support.masonry) {
      utilities.push({
        className: `${prefix}-masonry`,
        properties: {
          'display': 'grid',
          'grid-template-columns': 'repeat(auto-fit, minmax(250px, 1fr))',
          'grid-template-rows': 'masonry',
          'gap': '1rem'
        },
        containerQuery: null,
        breakpoint: null
      });
    }

    // Generate subgrid utilities
    if (this.support.subgrid) {
      utilities.push({
        className: `${prefix}-subgrid`,
        properties: {
          'display': 'grid',
          'grid-template-columns': 'subgrid',
          'grid-template-rows': 'subgrid'
        },
        containerQuery: null,
        breakpoint: null
      });
    }

    const result: ResponsiveGridUtilityResult = {
      utilities,
      css: this.generateUtilityCSS(utilities),
      breakpoints: this.config.customBreakpoints,
      metadata: {
        totalUtilities: utilities.length,
        aspectRatios: aspectRatios.length,
        densities: densities.length,
        hasMasonry: this.support.masonry,
        hasSubgrid: this.support.subgrid,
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
   * Generate breakpoint-specific utilities
   */
  generateBreakpointUtilities(
    breakpoint: GridBreakpoint,
    options: BreakpointUtilityOptions = {}
  ): ResponsiveGridUtilityResult {
    const cacheKey = `breakpoint-${breakpoint.name}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const {
      prefix = breakpoint.name,
      includeColumns = true,
      includeRows = true,
      includeGap = true,
      includeVisibility = true,
      maxColumns = 12
    } = options;

    const utilities: GridUtility[] = [];

    if (includeColumns) {
      for (let i = 1; i <= maxColumns; i++) {
        utilities.push({
          className: `${prefix}:cols-${i}`,
          properties: {
            'grid-template-columns': `repeat(${i}, 1fr)`
          },
          containerQuery: `@container (min-width: ${breakpoint.minWidth})`,
          breakpoint: breakpoint.name
        });
      }
    }

    if (includeRows) {
      for (let i = 1; i <= 6; i++) {
        utilities.push({
          className: `${prefix}:rows-${i}`,
          properties: {
            'grid-template-rows': `repeat(${i}, 1fr)`
          },
          containerQuery: `@container (min-width: ${breakpoint.minWidth})`,
          breakpoint: breakpoint.name
        });
      }
    }

    if (includeGap) {
      const gaps = ['0', '0.25rem', '0.5rem', '1rem', '1.5rem', '2rem', '3rem'];
      gaps.forEach((gap, index) => {
        utilities.push({
          className: `${prefix}:gap-${index}`,
          properties: {
            'gap': gap
          },
          containerQuery: `@container (min-width: ${breakpoint.minWidth})`,
          breakpoint: breakpoint.name
        });
      });
    }

    if (includeVisibility) {
      utilities.push({
        className: `${prefix}:hidden`,
        properties: {
          'display': 'none'
        },
        containerQuery: `@container (min-width: ${breakpoint.minWidth})`,
        breakpoint: breakpoint.name
      });

      utilities.push({
        className: `${prefix}:grid`,
        properties: {
          'display': 'grid'
        },
        containerQuery: `@container (min-width: ${breakpoint.minWidth})`,
        breakpoint: breakpoint.name
      });
    }

    const result: ResponsiveGridUtilityResult = {
      utilities,
      css: this.generateUtilityCSS(utilities),
      breakpoints: [breakpoint],
      metadata: {
        totalUtilities: utilities.length,
        breakpoint: breakpoint.name,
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
   * Clear utility cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private methods

  private getDefaultBreakpoints(): GridBreakpoint[] {
    return [
      { name: 'xs', minWidth: '0', maxWidth: '575px' },
      { name: 'sm', minWidth: '576px', maxWidth: '767px' },
      { name: 'md', minWidth: '768px', maxWidth: '991px' },
      { name: 'lg', minWidth: '992px', maxWidth: '1199px' },
      { name: 'xl', minWidth: '1200px', maxWidth: '1399px' },
      { name: '2xl', minWidth: '1400px', maxWidth: null }
    ];
  }

  private generateColumnUtilities(prefix: string, maxColumns: number): GridUtility[] {
    const utilities: GridUtility[] = [];

    for (let i = 1; i <= maxColumns; i++) {
      utilities.push({
        className: `${prefix}-cols-${i}`,
        properties: {
          'grid-template-columns': `repeat(${i}, 1fr)`
        },
        containerQuery: null,
        breakpoint: null
      });
    }

    return utilities;
  }

  private generateRowUtilities(prefix: string, maxRows: number): GridUtility[] {
    const utilities: GridUtility[] = [];

    for (let i = 1; i <= maxRows; i++) {
      utilities.push({
        className: `${prefix}-rows-${i}`,
        properties: {
          'grid-template-rows': `repeat(${i}, 1fr)`
        },
        containerQuery: null,
        breakpoint: null
      });
    }

    return utilities;
  }

  private generateGapUtilities(prefix: string): GridUtility[] {
    const gaps = [
      { name: '0', value: '0' },
      { name: 'px', value: '1px' },
      { name: '0.5', value: '0.125rem' },
      { name: '1', value: '0.25rem' },
      { name: '1.5', value: '0.375rem' },
      { name: '2', value: '0.5rem' },
      { name: '2.5', value: '0.625rem' },
      { name: '3', value: '0.75rem' },
      { name: '3.5', value: '0.875rem' },
      { name: '4', value: '1rem' },
      { name: '5', value: '1.25rem' },
      { name: '6', value: '1.5rem' },
      { name: '7', value: '1.75rem' },
      { name: '8', value: '2rem' },
      { name: '10', value: '2.5rem' },
      { name: '12', value: '3rem' }
    ];

    return gaps.map(gap => ({
      className: `${prefix}-gap-${gap.name}`,
      properties: {
        'gap': gap.value
      },
      containerQuery: null,
      breakpoint: null
    }));
  }

  private generateAlignmentUtilities(prefix: string): GridUtility[] {
    const alignments = [
      { name: 'start', value: 'start' },
      { name: 'end', value: 'end' },
      { name: 'center', value: 'center' },
      { name: 'stretch', value: 'stretch' }
    ];

    const utilities: GridUtility[] = [];

    // Justify items
    alignments.forEach(alignment => {
      utilities.push({
        className: `${prefix}-justify-${alignment.name}`,
        properties: {
          'justify-items': alignment.value
        },
        containerQuery: null,
        breakpoint: null
      });
    });

    // Align items
    alignments.forEach(alignment => {
      utilities.push({
        className: `${prefix}-items-${alignment.name}`,
        properties: {
          'align-items': alignment.value
        },
        containerQuery: null,
        breakpoint: null
      });
    });

    // Justify content
    alignments.forEach(alignment => {
      utilities.push({
        className: `${prefix}-justify-content-${alignment.name}`,
        properties: {
          'justify-content': alignment.value
        },
        containerQuery: null,
        breakpoint: null
      });
    });

    // Align content
    alignments.forEach(alignment => {
      utilities.push({
        className: `${prefix}-content-${alignment.name}`,
        properties: {
          'align-content': alignment.value
        },
        containerQuery: null,
        breakpoint: null
      });
    });

    return utilities;
  }

  private generateSpanningUtilities(prefix: string, maxColumns: number, maxRows: number): GridUtility[] {
    const utilities: GridUtility[] = [];

    // Column spanning
    for (let i = 1; i <= maxColumns; i++) {
      utilities.push({
        className: `${prefix}-col-span-${i}`,
        properties: {
          'grid-column': `span ${i} / span ${i}`
        },
        containerQuery: null,
        breakpoint: null
      });
    }

    // Row spanning
    for (let i = 1; i <= maxRows; i++) {
      utilities.push({
        className: `${prefix}-row-span-${i}`,
        properties: {
          'grid-row': `span ${i} / span ${i}`
        },
        containerQuery: null,
        breakpoint: null
      });
    }

    // Column start/end
    for (let i = 1; i <= maxColumns + 1; i++) {
      utilities.push({
        className: `${prefix}-col-start-${i}`,
        properties: {
          'grid-column-start': i.toString()
        },
        containerQuery: null,
        breakpoint: null
      });

      utilities.push({
        className: `${prefix}-col-end-${i}`,
        properties: {
          'grid-column-end': i.toString()
        },
        containerQuery: null,
        breakpoint: null
      });
    }

    // Row start/end
    for (let i = 1; i <= maxRows + 1; i++) {
      utilities.push({
        className: `${prefix}-row-start-${i}`,
        properties: {
          'grid-row-start': i.toString()
        },
        containerQuery: null,
        breakpoint: null
      });

      utilities.push({
        className: `${prefix}-row-end-${i}`,
        properties: {
          'grid-row-end': i.toString()
        },
        containerQuery: null,
        breakpoint: null
      });
    }

    return utilities;
  }

  private generateAutoUtilities(prefix: string): GridUtility[] {
    return [
      {
        className: `${prefix}-auto-fit`,
        properties: {
          'grid-template-columns': 'repeat(auto-fit, minmax(200px, 1fr))'
        },
        containerQuery: null,
        breakpoint: null
      },
      {
        className: `${prefix}-auto-fill`,
        properties: {
          'grid-template-columns': 'repeat(auto-fill, minmax(200px, 1fr))'
        },
        containerQuery: null,
        breakpoint: null
      },
      {
        className: `${prefix}-auto-rows-min`,
        properties: {
          'grid-auto-rows': 'min-content'
        },
        containerQuery: null,
        breakpoint: null
      },
      {
        className: `${prefix}-auto-rows-max`,
        properties: {
          'grid-auto-rows': 'max-content'
        },
        containerQuery: null,
        breakpoint: null
      },
      {
        className: `${prefix}-auto-rows-fr`,
        properties: {
          'grid-auto-rows': '1fr'
        },
        containerQuery: null,
        breakpoint: null
      }
    ];
  }

  private generateContainerQueryUtilities(prefix: string): GridUtility[] {
    const utilities: GridUtility[] = [];
    const containerSizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];
    const containerWidths = ['320px', '576px', '768px', '992px', '1200px', '1400px'];

    containerSizes.forEach((size, index) => {
      utilities.push({
        className: `${prefix}-container-${size}`,
        properties: {
          'container-type': 'inline-size',
          'container-name': size
        },
        containerQuery: null,
        breakpoint: null
      });

      // Generate responsive utilities for this container
      for (let cols = 1; cols <= 12; cols++) {
        utilities.push({
          className: `${prefix}-${size}-cols-${cols}`,
          properties: {
            'grid-template-columns': `repeat(${cols}, 1fr)`
          },
          containerQuery: `@container ${size} (min-width: ${containerWidths[index]})`,
          breakpoint: size
        });
      }
    });

    return utilities;
  }

  private generateItemUtilities(containerName: string, maxColumns: number): GridUtility[] {
    const utilities: GridUtility[] = [];

    // Generate column span utilities
    for (let i = 1; i <= maxColumns; i++) {
      utilities.push({
        className: `${containerName}-col-${i}`,
        properties: {
          'grid-column': `span ${i} / span ${i}`
        },
        containerQuery: null,
        breakpoint: null
      });
    }

    // Generate placement utilities
    utilities.push({
      className: `${containerName}-col-auto`,
      properties: {
        'grid-column': 'auto'
      },
      containerQuery: null,
      breakpoint: null
    });

    utilities.push({
      className: `${containerName}-row-auto`,
      properties: {
        'grid-row': 'auto'
      },
      containerQuery: null,
      breakpoint: null
    });

    return utilities;
  }

  private generateAutoPlacementUtilities(containerName: string): GridUtility[] {
    return [
      {
        className: `${containerName}-flow-row`,
        properties: {
          'grid-auto-flow': 'row'
        },
        containerQuery: null,
        breakpoint: null
      },
      {
        className: `${containerName}-flow-col`,
        properties: {
          'grid-auto-flow': 'column'
        },
        containerQuery: null,
        breakpoint: null
      },
      {
        className: `${containerName}-flow-dense`,
        properties: {
          'grid-auto-flow': 'row dense'
        },
        containerQuery: null,
        breakpoint: null
      }
    ];
  }

  private createResponsiveVariant(utility: GridUtility, breakpoint: GridBreakpoint): GridUtility {
    return {
      className: `${breakpoint.name}:${utility.className}`,
      properties: utility.properties,
      containerQuery: `@container (min-width: ${breakpoint.minWidth})`,
      breakpoint: breakpoint.name
    };
  }

  private getDensityConfig(density: string): DensityConfig {
    const configs: Record<string, DensityConfig> = {
      'sparse': {
        columns: 'repeat(auto-fit, minmax(350px, 1fr))',
        gap: '2rem',
        alignItems: 'start'
      },
      'normal': {
        columns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '1.5rem',
        alignItems: 'stretch'
      },
      'dense': {
        columns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1rem',
        alignItems: 'stretch'
      }
    };

    return configs[density] || configs['normal'];
  }

  private generateUtilityCSS(utilities: GridUtility[]): string {
    let css = '';

    utilities.forEach(utility => {
      if (utility.containerQuery) {
        css += `${utility.containerQuery} {\n`;
        css += `  .${utility.className} {\n`;
      } else {
        css += `.${utility.className} {\n`;
      }

      Object.entries(utility.properties).forEach(([property, value]) => {
        const indent = utility.containerQuery ? '    ' : '  ';
        css += `${indent}${property}: ${value};\n`;
      });

      if (utility.containerQuery) {
        css += '  }\n';
        css += '}\n\n';
      } else {
        css += '}\n\n';
      }
    });

    return css;
  }
}

// Supporting interfaces and types
interface ResponsiveGridConfig {
  cacheResults?: boolean;
  generateUtilityClasses?: boolean;
  includeBreakpointHelpers?: boolean;
  optimizeForPerformance?: boolean;
  customBreakpoints?: GridBreakpoint[];
}

interface UtilityClassOptions {
  prefix?: string;
  includeColumns?: boolean;
  includeRows?: boolean;
  includeGap?: boolean;
  includeAlignment?: boolean;
  includeSpanning?: boolean;
  maxColumns?: number;
  maxRows?: number;
}

interface ResponsiveSystemOptions {
  containerName?: string;
  columns?: number;
  gutters?: string[];
  breakpoints?: GridBreakpoint[];
}

interface DynamicUtilityOptions {
  prefix?: string;
  minItemWidth?: string;
  maxItemWidth?: string;
  aspectRatios?: string[];
  densities?: string[];
}

interface BreakpointUtilityOptions {
  prefix?: string;
  includeColumns?: boolean;
  includeRows?: boolean;
  includeGap?: boolean;
  includeVisibility?: boolean;
  maxColumns?: number;
}

interface GridBreakpoint {
  name: string;
  minWidth: string;
  maxWidth?: string | null;
}

interface GridUtility {
  className: string;
  properties: Record<string, string>;
  containerQuery: string | null;
  breakpoint: string | null;
}

interface DensityConfig {
  columns: string;
  gap: string;
  alignItems: string;
}

// Utility functions
export function createResponsiveGridUtilities(
  support: EnhancedModernCSSSupport,
  config?: ResponsiveGridConfig
): ResponsiveGridUtilities {
  return new ResponsiveGridUtilities(support, config);
}

export function generateGridUtilityClasses(
  support: EnhancedModernCSSSupport,
  options?: UtilityClassOptions
): ResponsiveGridUtilityResult {
  const utilities = new ResponsiveGridUtilities(support);
  return utilities.generateUtilityClasses(options);
}

export function generateResponsiveGridSystem(
  support: EnhancedModernCSSSupport,
  options: ResponsiveSystemOptions
): ResponsiveGridUtilityResult {
  const utilities = new ResponsiveGridUtilities(support);
  return utilities.generateResponsiveSystem(options);
}

export function generateDynamicGridUtilities(
  support: EnhancedModernCSSSupport,
  options?: DynamicUtilityOptions
): ResponsiveGridUtilityResult {
  const utilities = new ResponsiveGridUtilities(support);
  return utilities.generateDynamicUtilities(options);
}
