import type {
  StyleContainerQueryTokens,
  ContainerVariantSystem,
  ContainerCondition,
  ComponentVariant,
  EnhancedModernCSSSupport
} from './types';

/**
 * Enhanced Container Query Manager
 * Provides advanced container query capabilities including style queries,
 * named containers, and responsive container patterns.
 */
export class EnhancedContainerQueryManager {
  private styleQueries: Map<string, StyleQueryDefinition> = new Map();
  private namedContainers: Map<string, NamedContainerDefinition> = new Map();
  private containerVariants: Map<string, ContainerVariantDefinition> = new Map();
  private support: EnhancedModernCSSSupport;

  constructor(support: EnhancedModernCSSSupport) {
    this.support = support;
  }

  /**
   * Register a style-based container query
   */
  registerStyleQuery(
    name: string,
    property: string,
    value: string,
    callback: StyleQueryCallback
  ): void {
    const definition: StyleQueryDefinition = {
      name,
      property,
      value,
      callback,
      active: false
    };

    this.styleQueries.set(name, definition);
    this.evaluateStyleQuery(definition);
  }

  /**
   * Create a named container with advanced configuration
   */
  createNamedContainer(
    name: string,
    element: HTMLElement,
    config: ContainerConfig
  ): NamedContainer {
    const container: NamedContainerDefinition = {
      name,
      element,
      config,
      observers: new Set(),
      queries: new Set()
    };

    this.namedContainers.set(name, container);
    this.setupContainerObserver(container);

    return {
      name,
      element,
      addQuery: (condition: string, callback: ContainerQueryCallback) => {
        this.addContainerQuery(name, condition, callback);
      },
      removeQuery: (condition: string) => {
        this.removeContainerQuery(name, condition);
      },
      destroy: () => {
        this.destroyNamedContainer(name);
      }
    };
  }

  /**
   * Generate responsive container queries based on breakpoints
   */
  generateResponsiveQueries(breakpoints: Record<string, string>): ResponsiveContainerQueries {
    const queries: ResponsiveContainerQueries = {
      breakpoints: new Map(),
      css: ''
    };

    Object.entries(breakpoints).forEach(([name, value]) => {
      const query = `(min-width: ${value})`;
      queries.breakpoints.set(name, {
        name,
        condition: query,
        active: false,
        styles: new Map()
      });
    });

    queries.css = this.generateResponsiveCSS(queries);
    return queries;
  }

  /**
   * Optimize container queries for performance
   */
  optimizeContainerQueries(tokens: StyleContainerQueryTokens): OptimizedQueries {
    const optimized: OptimizedQueries = {
      merged: new Map(),
      deduplicated: new Map(),
      performance: {
        originalCount: 0,
        optimizedCount: 0,
        savings: 0
      }
    };

    // Count original queries
    optimized.performance.originalCount =
      Object.keys(tokens.styleQueries).length +
      Object.keys(tokens.namedContainers).length +
      Object.keys(tokens.responsiveBreakpoints).length;

    // Merge similar queries
    this.mergeContainerQueries(tokens, optimized);

    // Deduplicate conditions
    this.deduplicateQueries(optimized);

    // Calculate performance metrics
    optimized.performance.optimizedCount =
      optimized.merged.size + optimized.deduplicated.size;
    optimized.performance.savings =
      optimized.performance.originalCount - optimized.performance.optimizedCount;

    return optimized;
  }

  /**
   * Generate CSS for container queries with fallbacks
   */
  generateCSS(tokens: StyleContainerQueryTokens): string {
    let css = '';

    // Generate named containers
    Object.entries(tokens.namedContainers).forEach(([name, container]) => {
      css += this.generateNamedContainerCSS(name, container);
    });

    // Generate style queries
    Object.entries(tokens.styleQueries).forEach(([name, query]) => {
      css += this.generateStyleQueryCSS(name, query);
    });

    // Generate responsive breakpoints
    Object.entries(tokens.responsiveBreakpoints).forEach(([name, breakpoint]) => {
      css += this.generateResponsiveBreakpointCSS(name, breakpoint);
    });

    // Add fallbacks for unsupported browsers
    if (!this.support.styleContainerQueries) {
      css += this.generateFallbackCSS(tokens);
    }

    return css;
  }

  private evaluateStyleQuery(definition: StyleQueryDefinition): void {
    // Implementation for evaluating style queries
    // This would use the CSS Container Query API when available
    if (this.support.styleContainerQueries) {
      this.evaluateNativeStyleQuery(definition);
    } else {
      this.evaluatePolyfillStyleQuery(definition);
    }
  }

  private evaluateNativeStyleQuery(definition: StyleQueryDefinition): void {
    // Use native container query API
    const mediaQuery = `@container style(${definition.property}: ${definition.value})`;
    // Implementation would use CSS.supports() and matchMedia equivalent for containers
  }

  private evaluatePolyfillStyleQuery(definition: StyleQueryDefinition): void {
    // Polyfill implementation using ResizeObserver and MutationObserver
    // This would monitor style changes and trigger callbacks
  }

  private setupContainerObserver(container: NamedContainerDefinition): void {
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver((entries) => {
        entries.forEach((entry) => {
          this.handleContainerResize(container, entry);
        });
      });
      observer.observe(container.element);
      container.observers.add(observer);
    }
  }

  private handleContainerResize(
    container: NamedContainerDefinition,
    entry: ResizeObserverEntry
  ): void {
    const { contentRect } = entry;
    container.queries.forEach((query) => {
      this.evaluateContainerQuery(query, contentRect);
    });
  }

  private evaluateContainerQuery(
    query: ContainerQueryDefinition,
    rect: DOMRectReadOnly
  ): void {
    // Evaluate container query conditions against current dimensions
    const matches = this.matchesCondition(query.condition, rect);
    if (matches !== query.active) {
      query.active = matches;
      query.callback(matches, rect);
    }
  }

  private matchesCondition(condition: string, rect: DOMRectReadOnly): boolean {
    // Parse and evaluate container query condition
    // This is a simplified implementation
    const match = condition.match(/\(([^:]+):\s*([^)]+)\)/);
    if (!match) return false;

    const [, property, value] = match;
    const numericValue = parseFloat(value);

    switch (property.trim()) {
      case 'min-width':
        return rect.width >= numericValue;
      case 'max-width':
        return rect.width <= numericValue;
      case 'min-height':
        return rect.height >= numericValue;
      case 'max-height':
        return rect.height <= numericValue;
      default:
        return false;
    }
  }

  private addContainerQuery(
    containerName: string,
    condition: string,
    callback: ContainerQueryCallback
  ): void {
    const container = this.namedContainers.get(containerName);
    if (!container) return;

    const query: ContainerQueryDefinition = {
      condition,
      callback,
      active: false
    };

    container.queries.add(query);
  }

  private removeContainerQuery(containerName: string, condition: string): void {
    const container = this.namedContainers.get(containerName);
    if (!container) return;

    container.queries.forEach((query) => {
      if (query.condition === condition) {
        container.queries.delete(query);
      }
    });
  }

  private destroyNamedContainer(name: string): void {
    const container = this.namedContainers.get(name);
    if (!container) return;

    // Clean up observers
    container.observers.forEach((observer) => {
      if (observer instanceof ResizeObserver) {
        observer.disconnect();
      }
    });

    this.namedContainers.delete(name);
  }

  private generateNamedContainerCSS(name: string, container: any): string {
    return `
      .${name} {
        container-name: ${container.name};
        container-type: ${container.config?.containerType || 'inline-size'};
      }
    `;
  }

  private generateStyleQueryCSS(name: string, query: any): string {
    const fallback = query.fallback ?
      Object.entries(query.fallback)
        .map(([prop, value]) => `${prop}: ${value};`)
        .join(' ') : '';

    return `
      @container style(${query.property}: ${query.value}) {
        .${name} {
          ${Object.entries(query.styles)
            .map(([prop, value]) => `${prop}: ${value};`)
            .join(' ')}
        }
      }
      ${fallback ? `.${name} { ${fallback} }` : ''}
    `;
  }

  private generateResponsiveBreakpointCSS(name: string, breakpoint: any): string {
    return `
      @container ${breakpoint.containerName} (${breakpoint.condition}) {
        .${name} {
          ${Object.entries(breakpoint.styles)
            .map(([prop, value]) => `${prop}: ${value};`)
            .join(' ')}
        }
      }
    `;
  }

  private generateResponsiveCSS(queries: ResponsiveContainerQueries): string {
    let css = '';
    queries.breakpoints.forEach((breakpoint) => {
      css += `@container (${breakpoint.condition}) {\n`;
      breakpoint.styles.forEach((styles, selector) => {
        css += `  ${selector} {\n`;
        styles.forEach((value, property) => {
          css += `    ${property}: ${value};\n`;
        });
        css += `  }\n`;
      });
      css += `}\n`;
    });
    return css;
  }

  private generateFallbackCSS(tokens: StyleContainerQueryTokens): string {
    // Generate fallback CSS for browsers without container query support
    let css = '/* Container Query Fallbacks */\n';

    Object.entries(tokens.styleQueries).forEach(([name, query]) => {
      if (query.fallback) {
        css += `.${name} {\n`;
        Object.entries(query.fallback).forEach(([prop, value]) => {
          css += `  ${prop}: ${value};\n`;
        });
        css += `}\n`;
      }
    });

    return css;
  }

  private mergeContainerQueries(
    tokens: StyleContainerQueryTokens,
    optimized: OptimizedQueries
  ): void {
    // Implementation for merging similar container queries
    // This would group queries with similar conditions
  }

  private deduplicateQueries(optimized: OptimizedQueries): void {
    // Implementation for removing duplicate query conditions
  }
}

// Supporting interfaces and types
interface StyleQueryDefinition {
  name: string;
  property: string;
  value: string;
  callback: StyleQueryCallback;
  active: boolean;
}

interface NamedContainerDefinition {
  name: string;
  element: HTMLElement;
  config: ContainerConfig;
  observers: Set<ResizeObserver>;
  queries: Set<ContainerQueryDefinition>;
}

interface ContainerVariantDefinition {
  containerName: string;
  conditions: ContainerCondition[];
  styles: ComponentVariant;
  priority: number;
}

interface ContainerQueryDefinition {
  condition: string;
  callback: ContainerQueryCallback;
  active: boolean;
}

interface ContainerConfig {
  containment?: 'layout' | 'style' | 'paint' | 'size' | 'strict' | 'content';
  containerType?: 'normal' | 'size' | 'inline-size';
}

interface NamedContainer {
  name: string;
  element: HTMLElement;
  addQuery: (condition: string, callback: ContainerQueryCallback) => void;
  removeQuery: (condition: string) => void;
  destroy: () => void;
}

interface ResponsiveContainerQueries {
  breakpoints: Map<string, ResponsiveBreakpoint>;
  css: string;
}

interface ResponsiveBreakpoint {
  name: string;
  condition: string;
  active: boolean;
  styles: Map<string, Map<string, string>>;
}

interface OptimizedQueries {
  merged: Map<string, any>;
  deduplicated: Map<string, any>;
  performance: {
    originalCount: number;
    optimizedCount: number;
    savings: number;
  };
}

// Callback types
export type StyleQueryCallback = (matches: boolean, element?: HTMLElement) => void;
export type ContainerQueryCallback = (matches: boolean, rect: DOMRectReadOnly) => void;
