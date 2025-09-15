import type {
  StyleContainerQueryTokens,
  EnhancedModernCSSSupport
} from './types';

/**
 * Named Container Support
 * Provides advanced named container functionality with automatic registration,
 * query management, and fallback strategies.
 */
export class NamedContainerManager {
  private containers: Map<string, NamedContainerDefinition> = new Map();
  private containerQueries: Map<string, ContainerQuerySet> = new Map();
  private support: EnhancedModernCSSSupport;
  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;

  constructor(support: EnhancedModernCSSSupport) {
    this.support = support;
    this.initializeObservers();
  }

  /**
   * Register a named container
   */
  registerContainer(
    name: string,
    element: HTMLElement,
    config: ContainerConfig = {}
  ): NamedContainer {
    const container: NamedContainerDefinition = {
      name,
      element,
      config: {
        type: config.type || 'size',
        containment: config.containment || 'layout style',
        containerType: config.containerType || 'inline-size',
        ...config
      },
      queries: new Set(),
      active: true
    };

    this.containers.set(name, container);
    this.setupContainer(container);

    return {
      name,
      element,
      addQuery: (condition: string, callback: ContainerQueryCallback) => {
        return this.addQuery(name, condition, callback);
      },
      removeQuery: (queryId: string) => {
        this.removeQuery(name, queryId);
      },
      updateConfig: (newConfig: Partial<ContainerConfig>) => {
        this.updateContainerConfig(name, newConfig);
      },
      destroy: () => {
        this.destroyContainer(name);
      },
      getQueries: () => {
        return Array.from(container.queries);
      }
    };
  }

  /**
   * Create named containers from tokens
   */
  createContainersFromTokens(tokens: StyleContainerQueryTokens): NamedContainer[] {
    const containers: NamedContainer[] = [];

    Object.entries(tokens.namedContainers).forEach(([name, containerToken]) => {
      let element: HTMLElement | null = null;

      // Find element by selector or data attribute
      if (containerToken.element) {
        element = document.querySelector(containerToken.element) as HTMLElement;
      } else {
        element = document.querySelector(`[data-container="${name}"]`) as HTMLElement;
      }

      if (element) {
        const container = this.registerContainer(name, element, {
          type: containerToken.type,
          containment: containerToken.config?.containment,
          containerType: containerToken.config?.containerType
        });
        containers.push(container);
      }
    });

    return containers;
  }

  /**
   * Add a query to a named container
   */
  addQuery(
    containerName: string,
    condition: string,
    callback: ContainerQueryCallback
  ): string {
    const container = this.containers.get(containerName);
    if (!container) {
      throw new Error(`Container "${containerName}" not found`);
    }

    const queryId = this.generateQueryId();
    const query: ContainerQuery = {
      id: queryId,
      condition,
      callback,
      active: false,
      containerName
    };

    container.queries.add(query);

    // Set up query evaluation
    this.evaluateQuery(container, query);

    return queryId;
  }

  /**
   * Remove a query from a container
   */
  removeQuery(containerName: string, queryId: string): void {
    const container = this.containers.get(containerName);
    if (!container) return;

    container.queries.forEach((query) => {
      if (query.id === queryId) {
        container.queries.delete(query);
      }
    });
  }

  /**
   * Generate CSS for named containers
   */
  generateContainerCSS(tokens: StyleContainerQueryTokens): string {
    let css = '/* Named Containers */\n';

    // Generate container declarations
    Object.entries(tokens.namedContainers).forEach(([name, container]) => {
      css += this.generateContainerDeclarationCSS(name, container);
    });

    // Generate responsive breakpoint queries
    Object.entries(tokens.responsiveBreakpoints || {}).forEach(([name, breakpoint]) => {
      css += this.generateResponsiveBreakpointCSS(name, breakpoint);
    });

    return css;
  }

  /**
   * Update container configuration
   */
  updateContainerConfig(name: string, config: Partial<ContainerConfig>): void {
    const container = this.containers.get(name);
    if (!container) return;

    container.config = { ...container.config, ...config };
    this.setupContainer(container);
  }

  /**
   * Get container information
   */
  getContainer(name: string): NamedContainerDefinition | undefined {
    return this.containers.get(name);
  }

  /**
   * Get all registered containers
   */
  getAllContainers(): NamedContainerDefinition[] {
    return Array.from(this.containers.values());
  }

  /**
   * Destroy a named container
   */
  destroyContainer(name: string): void {
    const container = this.containers.get(name);
    if (!container) return;

    // Clean up container element
    this.cleanupContainer(container);

    // Remove from registry
    this.containers.delete(name);
  }

  /**
   * Destroy all containers
   */
  destroyAll(): void {
    this.containers.forEach((container) => {
      this.cleanupContainer(container);
    });
    this.containers.clear();

    // Clean up observers
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
  }

  private initializeObservers(): void {
    // Set up ResizeObserver for container size changes
    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver((entries) => {
        entries.forEach((entry) => {
          this.handleContainerResize(entry);
        });
      });
    }

    // Set up MutationObserver for DOM changes
    this.mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        this.handleDOMChange(mutation);
      });
    });

    // Observe document for new containers
    this.mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-container', 'class', 'style']
    });
  }

  private setupContainer(container: NamedContainerDefinition): void {
    const { element, config } = container;

    if (this.support.namedContainers) {
      // Use native named container support
      element.style.containerName = container.name;
      element.style.containerType = config.containerType || 'inline-size';

      if (config.containment) {
        element.style.contain = config.containment;
      }
    } else {
      // Polyfill setup
      element.setAttribute('data-container', container.name);
      element.setAttribute('data-container-type', config.containerType || 'inline-size');
    }

    // Start observing this container
    if (this.resizeObserver) {
      this.resizeObserver.observe(element);
    }
  }

  private cleanupContainer(container: NamedContainerDefinition): void {
    const { element } = container;

    // Remove container styles/attributes
    if (this.support.namedContainers) {
      element.style.removeProperty('container-name');
      element.style.removeProperty('container-type');
      element.style.removeProperty('contain');
    } else {
      element.removeAttribute('data-container');
      element.removeAttribute('data-container-type');
    }

    // Stop observing
    if (this.resizeObserver) {
      this.resizeObserver.unobserve(element);
    }
  }

  private handleContainerResize(entry: ResizeObserverEntry): void {
    // Find container by element
    const container = Array.from(this.containers.values()).find(
      c => c.element === entry.target
    );

    if (!container) return;

    // Evaluate all queries for this container
    container.queries.forEach((query) => {
      this.evaluateQuery(container, query);
    });
  }

  private handleDOMChange(mutation: MutationRecord): void {
    // Handle new elements with data-container attributes
    if (mutation.type === 'childList') {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const element = node as HTMLElement;
          const containerName = element.getAttribute('data-container');

          if (containerName && !this.containers.has(containerName)) {
            // Auto-register container
            this.registerContainer(containerName, element);
          }
        }
      });
    }
  }

  private evaluateQuery(container: NamedContainerDefinition, query: ContainerQuery): void {
    const matches = this.evaluateCondition(container, query.condition);

    if (matches !== query.active) {
      query.active = matches;
      query.callback(matches, container.element);
    }
  }

  private evaluateCondition(container: NamedContainerDefinition, condition: string): boolean {
    const rect = container.element.getBoundingClientRect();

    // Parse condition (simplified)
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
      case 'width':
        return rect.width === numericValue;
      case 'height':
        return rect.height === numericValue;
      default:
        return false;
    }
  }

  private generateContainerDeclarationCSS(name: string, container: any): string {
    const selector = container.element || `[data-container="${name}"]`;

    let css = `${selector} {\n`;
    css += `  container-name: ${name};\n`;
    css += `  container-type: ${container.config?.containerType || 'inline-size'};\n`;

    if (container.config?.containment) {
      css += `  contain: ${container.config.containment};\n`;
    }

    css += `}\n\n`;

    return css;
  }

  private generateResponsiveBreakpointCSS(name: string, breakpoint: any): string {
    let css = `@container ${breakpoint.containerName} ${breakpoint.condition} {\n`;
    css += `  .${name} {\n`;

    Object.entries(breakpoint.styles).forEach(([property, value]) => {
      css += `    ${property}: ${value};\n`;
    });

    css += `  }\n`;
    css += `}\n\n`;

    return css;
  }

  private generateQueryId(): string {
    return `query-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Supporting interfaces and types
interface NamedContainerDefinition {
  name: string;
  element: HTMLElement;
  config: ContainerConfig;
  queries: Set<ContainerQuery>;
  active: boolean;
}

interface ContainerConfig {
  type?: 'size' | 'style' | 'both';
  containment?: string;
  containerType?: 'normal' | 'size' | 'inline-size';
}

interface ContainerQuery {
  id: string;
  condition: string;
  callback: ContainerQueryCallback;
  active: boolean;
  containerName: string;
}

interface ContainerQuerySet {
  queries: Set<ContainerQuery>;
}

export interface NamedContainer {
  name: string;
  element: HTMLElement;
  addQuery: (condition: string, callback: ContainerQueryCallback) => string;
  removeQuery: (queryId: string) => void;
  updateConfig: (config: Partial<ContainerConfig>) => void;
  destroy: () => void;
  getQueries: () => ContainerQuery[];
}

export type ContainerQueryCallback = (matches: boolean, element: HTMLElement) => void;

// Utility functions
export function createNamedContainer(
  name: string,
  element: HTMLElement,
  config: ContainerConfig = {}
): NamedContainer {
  throw new Error('NamedContainerManager instance required');
}

export function generateNamedContainerCSS(
  tokens: StyleContainerQueryTokens,
  support: EnhancedModernCSSSupport
): string {
  const manager = new NamedContainerManager(support);
  return manager.generateContainerCSS(tokens);
}

// Auto-initialization utility
export function autoRegisterContainers(
  manager: NamedContainerManager,
  selector: string = '[data-container]'
): NamedContainer[] {
  const elements = document.querySelectorAll(selector) as NodeListOf<HTMLElement>;
  const containers: NamedContainer[] = [];

  elements.forEach((element) => {
    const name = element.getAttribute('data-container');
    if (name) {
      const container = manager.registerContainer(name, element);
      containers.push(container);
    }
  });

  return containers;
}
