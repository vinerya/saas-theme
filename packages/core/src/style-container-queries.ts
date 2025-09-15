import type {
  StyleContainerQueryTokens,
  ContainerCondition,
  EnhancedModernCSSSupport
} from './types';

/**
 * Style Container Query Implementation
 * Provides style-based container queries that respond to CSS property values
 * rather than just size changes.
 */
export class StyleContainerQueryManager {
  private styleObservers: Map<string, StyleObserver> = new Map();
  private styleQueries: Map<string, StyleQueryDefinition> = new Map();
  protected support: EnhancedModernCSSSupport;

  constructor(support: EnhancedModernCSSSupport) {
    this.support = support;
  }

  /**
   * Register a style-based container query
   */
  registerStyleQuery(
    name: string,
    containerElement: HTMLElement,
    property: string,
    value: string,
    styles: Record<string, string>,
    options: StyleQueryOptions = {}
  ): StyleQuery {
    const query: StyleQueryDefinition = {
      name,
      containerElement,
      property,
      value,
      styles,
      operator: options.operator || '=',
      fallback: options.fallback,
      active: false,
      callback: options.callback
    };

    this.styleQueries.set(name, query);

    // Set up observation
    if (this.support.styleContainerQueries) {
      this.setupNativeStyleQuery(query);
    } else {
      this.setupPolyfillStyleQuery(query);
    }

    return {
      name,
      update: () => this.updateStyleQuery(name),
      destroy: () => this.destroyStyleQuery(name),
      isActive: () => query.active
    };
  }

  /**
   * Create style query from tokens
   */
  createStyleQueriesFromTokens(tokens: StyleContainerQueryTokens): StyleQuery[] {
    const queries: StyleQuery[] = [];

    Object.entries(tokens.styleQueries).forEach(([name, queryToken]) => {
      // Find container element (this would need to be provided by the implementation)
      const containerElement = document.querySelector(`[data-container="${name}"]`) as HTMLElement;

      if (containerElement) {
        const query = this.registerStyleQuery(
          name,
          containerElement,
          queryToken.property,
          queryToken.value,
          queryToken.styles,
          {
            operator: queryToken.operator,
            fallback: queryToken.fallback
          }
        );
        queries.push(query);
      }
    });

    return queries;
  }

  /**
   * Generate CSS for style container queries
   */
  generateStyleQueryCSS(tokens: StyleContainerQueryTokens): string {
    let css = '/* Style Container Queries */\n';

    Object.entries(tokens.styleQueries).forEach(([name, query]) => {
      if (this.support.styleContainerQueries) {
        // Native style container query
        css += this.generateNativeStyleQueryCSS(name, query);
      } else {
        // Polyfill fallback
        css += this.generatePolyfillStyleQueryCSS(name, query);
      }
    });

    return css;
  }

  /**
   * Update all style queries
   */
  updateAllStyleQueries(): void {
    this.styleQueries.forEach((query, name) => {
      this.updateStyleQuery(name);
    });
  }

  private setupNativeStyleQuery(query: StyleQueryDefinition): void {
    // Use native CSS style container queries
    const styleSheet = this.getOrCreateStyleSheet();
    const condition = this.buildStyleCondition(query);

    const rule = `@container style(${condition}) {
      .${query.name} {
        ${Object.entries(query.styles)
          .map(([prop, value]) => `${prop}: ${value};`)
          .join('\n        ')}
      }
    }`;

    try {
      styleSheet.insertRule(rule);
    } catch (error) {
      console.warn('Failed to insert native style container query rule:', error);
      // Fallback to polyfill
      this.setupPolyfillStyleQuery(query);
    }
  }

  private setupPolyfillStyleQuery(query: StyleQueryDefinition): void {
    const observer = new StyleObserver(
      query.containerElement,
      query.property,
      (currentValue) => {
        const matches = this.evaluateStyleCondition(currentValue, query.value, query.operator);
        this.handleStyleQueryChange(query, matches);
      }
    );

    this.styleObservers.set(query.name, observer);
    observer.start();
  }

  private updateStyleQuery(name: string): void {
    const query = this.styleQueries.get(name);
    if (!query) return;

    if (this.support.styleContainerQueries) {
      // Native queries update automatically
      return;
    }

    // Update polyfill observer
    const observer = this.styleObservers.get(name);
    if (observer) {
      observer.update();
    }
  }

  private destroyStyleQuery(name: string): void {
    const observer = this.styleObservers.get(name);
    if (observer) {
      observer.destroy();
      this.styleObservers.delete(name);
    }

    this.styleQueries.delete(name);
  }

  private buildStyleCondition(query: StyleQueryDefinition): string {
    const { property, value, operator } = query;

    switch (operator) {
      case '=':
        return `${property}: ${value}`;
      case '>':
        return `${property} > ${value}`;
      case '<':
        return `${property} < ${value}`;
      case '>=':
        return `${property} >= ${value}`;
      case '<=':
        return `${property} <= ${value}`;
      default:
        return `${property}: ${value}`;
    }
  }

  private evaluateStyleCondition(currentValue: string, targetValue: string, operator: string): boolean {
    switch (operator) {
      case '=':
        return currentValue === targetValue;
      case '>':
        return parseFloat(currentValue) > parseFloat(targetValue);
      case '<':
        return parseFloat(currentValue) < parseFloat(targetValue);
      case '>=':
        return parseFloat(currentValue) >= parseFloat(targetValue);
      case '<=':
        return parseFloat(currentValue) <= parseFloat(targetValue);
      default:
        return currentValue === targetValue;
    }
  }

  private handleStyleQueryChange(query: StyleQueryDefinition, matches: boolean): void {
    if (query.active === matches) return;

    query.active = matches;

    // Apply or remove styles
    const targetElements = document.querySelectorAll(`.${query.name}`);

    targetElements.forEach((element) => {
      if (matches) {
        // Apply query styles
        Object.entries(query.styles).forEach(([property, value]) => {
          (element as HTMLElement).style.setProperty(property, value);
        });
      } else {
        // Remove query styles (restore to fallback or default)
        Object.keys(query.styles).forEach((property) => {
          if (query.fallback && query.fallback[property]) {
            (element as HTMLElement).style.setProperty(property, query.fallback[property]);
          } else {
            (element as HTMLElement).style.removeProperty(property);
          }
        });
      }
    });

    // Call callback if provided
    if (query.callback) {
      query.callback(matches, query.containerElement);
    }
  }

  private generateNativeStyleQueryCSS(name: string, query: any): string {
    const condition = `${query.property}${query.operator || ':'} ${query.value}`;

    let css = `@container style(${condition}) {\n`;
    css += `  .${name} {\n`;

    Object.entries(query.styles).forEach(([property, value]) => {
      css += `    ${property}: ${value};\n`;
    });

    css += `  }\n`;
    css += `}\n\n`;

    // Add fallback styles if provided
    if (query.fallback) {
      css += `/* Fallback styles for ${name} */\n`;
      css += `.${name} {\n`;

      Object.entries(query.fallback).forEach(([property, value]) => {
        css += `  ${property}: ${value};\n`;
      });

      css += `}\n\n`;
    }

    return css;
  }

  private generatePolyfillStyleQueryCSS(name: string, query: any): string {
    let css = `/* Polyfill styles for ${name} */\n`;

    // Generate classes for active and inactive states
    css += `.${name}--style-active {\n`;
    Object.entries(query.styles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });
    css += `}\n\n`;

    if (query.fallback) {
      css += `.${name}--style-inactive {\n`;
      Object.entries(query.fallback).forEach(([property, value]) => {
        css += `  ${property}: ${value};\n`;
      });
      css += `}\n\n`;
    }

    return css;
  }

  private getOrCreateStyleSheet(): CSSStyleSheet {
    const existingSheet = document.querySelector('#style-container-queries') as HTMLStyleElement;

    if (existingSheet && existingSheet.sheet) {
      return existingSheet.sheet;
    }

    const styleElement = document.createElement('style');
    styleElement.id = 'style-container-queries';
    document.head.appendChild(styleElement);

    return styleElement.sheet!;
  }
}

/**
 * Style Observer
 * Observes changes to CSS property values on an element
 */
class StyleObserver {
  private element: HTMLElement;
  private property: string;
  private callback: (value: string) => void;
  private currentValue: string = '';
  private observer: MutationObserver | null = null;
  private rafId: number | null = null;

  constructor(element: HTMLElement, property: string, callback: (value: string) => void) {
    this.element = element;
    this.property = property;
    this.callback = callback;
  }

  start(): void {
    this.currentValue = this.getCurrentValue();

    // Use MutationObserver to watch for attribute changes
    this.observer = new MutationObserver(() => {
      this.scheduleUpdate();
    });

    this.observer.observe(this.element, {
      attributes: true,
      attributeFilter: ['style', 'class'],
      subtree: false
    });

    // Also watch for computed style changes
    this.scheduleUpdate();
  }

  update(): void {
    const newValue = this.getCurrentValue();

    if (newValue !== this.currentValue) {
      this.currentValue = newValue;
      this.callback(newValue);
    }
  }

  destroy(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private getCurrentValue(): string {
    const computedStyle = window.getComputedStyle(this.element);
    return computedStyle.getPropertyValue(this.property).trim();
  }

  private scheduleUpdate(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
    }

    this.rafId = requestAnimationFrame(() => {
      this.update();
      this.rafId = null;
    });
  }
}

// Supporting interfaces and types
interface StyleQueryDefinition {
  name: string;
  containerElement: HTMLElement;
  property: string;
  value: string;
  styles: Record<string, string>;
  operator: string;
  fallback?: Record<string, string>;
  active: boolean;
  callback?: (matches: boolean, element: HTMLElement) => void;
}

interface StyleQueryOptions {
  operator?: '=' | '>' | '<' | '>=' | '<=';
  fallback?: Record<string, string>;
  callback?: (matches: boolean, element: HTMLElement) => void;
}

export interface StyleQuery {
  name: string;
  update: () => void;
  destroy: () => void;
  isActive: () => boolean;
}

// Utility functions
export function createStyleQuery(
  name: string,
  containerElement: HTMLElement,
  property: string,
  value: string,
  styles: Record<string, string>,
  options: StyleQueryOptions = {}
): StyleQuery {
  // This would typically be called with a global instance
  throw new Error('StyleContainerQueryManager instance required');
}

export function generateStyleQueryCSS(tokens: StyleContainerQueryTokens, support: EnhancedModernCSSSupport): string {
  const manager = new StyleContainerQueryManager(support);
  return manager.generateStyleQueryCSS(tokens);
}
