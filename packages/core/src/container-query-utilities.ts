import type {
  StyleContainerQueryTokens,
  ContainerVariantSystem,
  EnhancedModernCSSSupport,
  BreakpointTokens
} from './types';
import { StyleContainerQueryManager } from './style-container-queries';
import { NamedContainerManager } from './named-container-support';

/**
 * Container Query Utilities
 * Provides high-level utilities for working with container queries,
 * including breakpoint integration, responsive patterns, and debugging tools.
 */
export class ContainerQueryUtilities {
  private styleManager: StyleContainerQueryManager;
  private namedManager: NamedContainerManager;
  private support: EnhancedModernCSSSupport;
  private breakpoints: BreakpointTokens;
  private debugMode: boolean = false;

  constructor(
    support: EnhancedModernCSSSupport,
    breakpoints: BreakpointTokens = {}
  ) {
    this.support = support;
    this.breakpoints = breakpoints;
    this.styleManager = new StyleContainerQueryManager(support);
    this.namedManager = new NamedContainerManager(support);
  }

  /**
   * Create responsive container patterns
   */
  createResponsivePattern(
    containerName: string,
    element: HTMLElement,
    pattern: ResponsivePattern
  ): ResponsiveContainerPattern {
    const container = this.namedManager.registerContainer(containerName, element);
    const queries: ContainerQueryInstance[] = [];

    // Create queries for each breakpoint
    Object.entries(pattern.breakpoints).forEach(([breakpointName, config]) => {
      const breakpointValue = this.breakpoints[breakpointName];
      if (!breakpointValue) {
        console.warn(`Breakpoint "${breakpointName}" not found`);
        return;
      }

      const condition = this.buildBreakpointCondition(breakpointValue, config.direction);
      const queryId = container.addQuery(condition, (matches, element) => {
        this.handleBreakpointChange(containerName, breakpointName, matches, element, config);
      });

      queries.push({
        id: queryId,
        breakpoint: breakpointName,
        condition,
        config
      });
    });

    return {
      containerName,
      element,
      queries,
      destroy: () => {
        container.destroy();
      },
      updatePattern: (newPattern: Partial<ResponsivePattern>) => {
        this.updateResponsivePattern(containerName, newPattern);
      }
    };
  }

  /**
   * Create container variant system
   */
  createVariantSystem(
    containerName: string,
    element: HTMLElement,
    variants: ContainerVariantSystem
  ): ContainerVariantInstance {
    const container = this.namedManager.registerContainer(containerName, element);
    const activeVariants: Set<string> = new Set();

    // Set up queries for each variant
    const variantQueries = Object.entries(variants.variants).map(([variantName, variant]) => {
      const conditions = variant.conditions.map(condition => {
        return this.buildVariantCondition(condition);
      }).join(' and ');

      const queryId = container.addQuery(`(${conditions})`, (matches) => {
        this.handleVariantChange(variantName, matches, element, variant, activeVariants);
      });

      return {
        name: variantName,
        queryId,
        variant,
        active: false
      };
    });

    return {
      containerName,
      element,
      variants: variantQueries,
      getActiveVariants: () => Array.from(activeVariants),
      destroy: () => {
        container.destroy();
      }
    };
  }

  /**
   * Create container-aware component
   */
  createContainerAwareComponent(
    componentName: string,
    element: HTMLElement,
    config: ContainerAwareConfig
  ): ContainerAwareComponent {
    const containerName = `${componentName}-container`;
    const container = this.namedManager.registerContainer(containerName, element, {
      type: config.queryType || 'size'
    });

    const component: ContainerAwareComponent = {
      name: componentName,
      element,
      container,
      queries: new Map(),
      addQuery: (name: string, condition: string, callback: ContainerQueryCallback) => {
        const queryId = container.addQuery(condition, callback);
        component.queries.set(name, queryId);
        return queryId;
      },
      removeQuery: (name: string) => {
        const queryId = component.queries.get(name);
        if (queryId) {
          container.removeQuery(queryId);
          component.queries.delete(name);
        }
      },
      updateStyles: (styles: Record<string, string>) => {
        Object.entries(styles).forEach(([property, value]) => {
          element.style.setProperty(property, value);
        });
      },
      destroy: () => {
        container.destroy();
      }
    };

    // Set up default queries if provided
    if (config.defaultQueries) {
      Object.entries(config.defaultQueries).forEach(([name, query]) => {
        component.addQuery(name, query.condition, (matches) => {
          if (matches) {
            component.updateStyles(query.styles);
          }
        });
      });
    }

    return component;
  }

  /**
   * Generate container query CSS utilities
   */
  generateUtilityCSS(options: UtilityOptions = {}): string {
    let css = '/* Container Query Utilities */\n';

    // Generate responsive utilities
    if (options.includeResponsive !== false) {
      css += this.generateResponsiveUtilities();
    }

    // Generate size utilities
    if (options.includeSizeUtils !== false) {
      css += this.generateSizeUtilities();
    }

    // Generate aspect ratio utilities
    if (options.includeAspectRatio !== false) {
      css += this.generateAspectRatioUtilities();
    }

    // Generate debugging utilities
    if (options.includeDebug !== false || this.debugMode) {
      css += this.generateDebugUtilities();
    }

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
   * Get container information for debugging
   */
  getDebugInfo(): ContainerDebugInfo {
    const containers = this.namedManager.getAllContainers();

    return {
      totalContainers: containers.length,
      containers: containers.map(container => ({
        name: container.name,
        element: container.element.tagName.toLowerCase(),
        queries: container.queries.size,
        dimensions: {
          width: container.element.offsetWidth,
          height: container.element.offsetHeight
        },
        active: container.active
      })),
      support: this.support,
      debugMode: this.debugMode
    };
  }

  /**
   * Create container query from media query
   */
  convertMediaQueryToContainer(
    mediaQuery: string,
    containerName: string
  ): string {
    // Convert media query syntax to container query syntax
    return mediaQuery
      .replace(/@media\s*/, `@container ${containerName} `)
      .replace(/screen\s+and\s+/, '')
      .replace(/\(min-width:\s*([^)]+)\)/, '(min-width: $1)')
      .replace(/\(max-width:\s*([^)]+)\)/, '(max-width: $1)');
  }

  /**
   * Batch create containers from configuration
   */
  batchCreateContainers(configs: ContainerBatchConfig[]): BatchResult {
    const results: BatchResult = {
      successful: [],
      failed: [],
      total: configs.length
    };

    configs.forEach((config) => {
      try {
        const element = document.querySelector(config.selector) as HTMLElement;
        if (!element) {
          throw new Error(`Element not found: ${config.selector}`);
        }

        const container = this.namedManager.registerContainer(
          config.name,
          element,
          config.config
        );

        // Add queries if provided
        if (config.queries) {
          config.queries.forEach((query) => {
            container.addQuery(query.condition, query.callback);
          });
        }

        results.successful.push({
          name: config.name,
          container
        });
      } catch (error) {
        results.failed.push({
          name: config.name,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    return results;
  }

  private buildBreakpointCondition(breakpointValue: string, direction: 'up' | 'down' = 'up'): string {
    const value = parseFloat(breakpointValue);
    const unit = breakpointValue.replace(/[\d.]/g, '');

    if (direction === 'up') {
      return `(min-width: ${value}${unit})`;
    } else {
      return `(max-width: ${value - 0.01}${unit})`;
    }
  }

  private buildVariantCondition(condition: any): string {
    if (condition.type === 'size') {
      const operator = condition.operator || '>=';
      return `${condition.property || 'width'} ${operator} ${condition.value}`;
    } else if (condition.type === 'style') {
      return `style(${condition.property}: ${condition.value})`;
    }
    return '';
  }

  private handleBreakpointChange(
    containerName: string,
    breakpointName: string,
    matches: boolean,
    element: HTMLElement,
    config: BreakpointConfig
  ): void {
    const className = `${containerName}--${breakpointName}`;

    if (matches) {
      element.classList.add(className);
      if (config.styles) {
        Object.entries(config.styles).forEach(([property, value]) => {
          element.style.setProperty(property, value);
        });
      }
    } else {
      element.classList.remove(className);
      if (config.styles) {
        Object.keys(config.styles).forEach((property) => {
          element.style.removeProperty(property);
        });
      }
    }

    // Call callback if provided
    if (config.callback) {
      config.callback(matches, element, breakpointName);
    }
  }

  private handleVariantChange(
    variantName: string,
    matches: boolean,
    element: HTMLElement,
    variant: any,
    activeVariants: Set<string>
  ): void {
    const className = `variant--${variantName}`;

    if (matches) {
      activeVariants.add(variantName);
      element.classList.add(className);

      // Apply variant styles
      Object.entries(variant.styles).forEach(([property, value]) => {
        element.style.setProperty(`--variant-${property}`, String(value));
      });
    } else {
      activeVariants.delete(variantName);
      element.classList.remove(className);

      // Remove variant styles
      Object.keys(variant.styles).forEach((property) => {
        element.style.removeProperty(`--variant-${property}`);
      });
    }
  }

  private updateResponsivePattern(
    containerName: string,
    newPattern: Partial<ResponsivePattern>
  ): void {
    // Implementation for updating responsive patterns
    // This would involve updating existing queries or creating new ones
  }

  private generateResponsiveUtilities(): string {
    let css = '\n/* Responsive Container Utilities */\n';

    Object.entries(this.breakpoints).forEach(([name, value]) => {
      css += `@container (min-width: ${value}) {\n`;
      css += `  .container-${name}\\:block { display: block; }\n`;
      css += `  .container-${name}\\:hidden { display: none; }\n`;
      css += `  .container-${name}\\:flex { display: flex; }\n`;
      css += `  .container-${name}\\:grid { display: grid; }\n`;
      css += `}\n\n`;
    });

    return css;
  }

  private generateSizeUtilities(): string {
    let css = '\n/* Container Size Utilities */\n';

    const sizes = ['sm', 'md', 'lg', 'xl'];
    const sizeValues = ['320px', '768px', '1024px', '1280px'];

    sizes.forEach((size, index) => {
      css += `@container (min-width: ${sizeValues[index]}) {\n`;
      css += `  .container-${size} { /* Container size: ${size} */ }\n`;
      css += `}\n\n`;
    });

    return css;
  }

  private generateAspectRatioUtilities(): string {
    let css = '\n/* Container Aspect Ratio Utilities */\n';

    const ratios = [
      { name: 'square', value: '1/1' },
      { name: 'video', value: '16/9' },
      { name: 'photo', value: '4/3' },
      { name: 'wide', value: '21/9' }
    ];

    ratios.forEach(({ name, value }) => {
      css += `@container (aspect-ratio: ${value}) {\n`;
      css += `  .container-aspect-${name} { /* Aspect ratio: ${value} */ }\n`;
      css += `}\n\n`;
    });

    return css;
  }

  private generateDebugUtilities(): string {
    return `
/* Container Query Debug Utilities */
[data-container] {
  position: relative;
}

[data-container]::before {
  content: attr(data-container);
  position: absolute;
  top: 0;
  left: 0;
  background: rgba(255, 0, 0, 0.8);
  color: white;
  padding: 2px 4px;
  font-size: 10px;
  font-family: monospace;
  z-index: 9999;
  pointer-events: none;
}

.container-debug-info {
  position: fixed;
  top: 10px;
  right: 10px;
  background: rgba(0, 0, 0, 0.9);
  color: white;
  padding: 10px;
  font-family: monospace;
  font-size: 12px;
  z-index: 10000;
  max-width: 300px;
}
`;
  }

  private injectDebugStyles(): void {
    if (typeof document === 'undefined') return;

    const existingStyle = document.getElementById('container-debug-styles');
    if (existingStyle) return;

    const style = document.createElement('style');
    style.id = 'container-debug-styles';
    style.textContent = this.generateDebugUtilities();
    document.head.appendChild(style);
  }

  private removeDebugStyles(): void {
    if (typeof document === 'undefined') return;

    const style = document.getElementById('container-debug-styles');
    if (style) {
      style.remove();
    }
  }
}

// Supporting interfaces and types
interface ResponsivePattern {
  breakpoints: {
    [breakpointName: string]: BreakpointConfig;
  };
}

interface BreakpointConfig {
  direction?: 'up' | 'down';
  styles?: Record<string, string>;
  callback?: (matches: boolean, element: HTMLElement, breakpoint: string) => void;
}

interface ContainerQueryInstance {
  id: string;
  breakpoint: string;
  condition: string;
  config: BreakpointConfig;
}

interface ResponsiveContainerPattern {
  containerName: string;
  element: HTMLElement;
  queries: ContainerQueryInstance[];
  destroy: () => void;
  updatePattern: (pattern: Partial<ResponsivePattern>) => void;
}

interface ContainerVariantInstance {
  containerName: string;
  element: HTMLElement;
  variants: Array<{
    name: string;
    queryId: string;
    variant: any;
    active: boolean;
  }>;
  getActiveVariants: () => string[];
  destroy: () => void;
}

interface ContainerAwareConfig {
  queryType?: 'size' | 'style' | 'both';
  defaultQueries?: {
    [name: string]: {
      condition: string;
      styles: Record<string, string>;
    };
  };
}

interface ContainerAwareComponent {
  name: string;
  element: HTMLElement;
  container: any;
  queries: Map<string, string>;
  addQuery: (name: string, condition: string, callback: ContainerQueryCallback) => string;
  removeQuery: (name: string) => void;
  updateStyles: (styles: Record<string, string>) => void;
  destroy: () => void;
}

interface UtilityOptions {
  includeResponsive?: boolean;
  includeSizeUtils?: boolean;
  includeAspectRatio?: boolean;
  includeDebug?: boolean;
}

interface ContainerDebugInfo {
  totalContainers: number;
  containers: Array<{
    name: string;
    element: string;
    queries: number;
    dimensions: { width: number; height: number };
    active: boolean;
  }>;
  support: EnhancedModernCSSSupport;
  debugMode: boolean;
}

interface ContainerBatchConfig {
  name: string;
  selector: string;
  config?: any;
  queries?: Array<{
    condition: string;
    callback: ContainerQueryCallback;
  }>;
}

interface BatchResult {
  successful: Array<{ name: string; container: any }>;
  failed: Array<{ name: string; error: string }>;
  total: number;
}

export type ContainerQueryCallback = (matches: boolean, element: HTMLElement) => void;

// Utility functions
export function createContainerUtilities(
  support: EnhancedModernCSSSupport,
  breakpoints: BreakpointTokens = {}
): ContainerQueryUtilities {
  return new ContainerQueryUtilities(support, breakpoints);
}

export function generateContainerUtilityCSS(
  support: EnhancedModernCSSSupport,
  breakpoints: BreakpointTokens = {},
  options: UtilityOptions = {}
): string {
  const utilities = new ContainerQueryUtilities(support, breakpoints);
  return utilities.generateUtilityCSS(options);
}
