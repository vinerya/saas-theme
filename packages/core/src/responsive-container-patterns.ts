import type {
  StyleContainerQueryTokens,
  EnhancedModernCSSSupport,
  BreakpointTokens
} from './types';
import { ContainerQueryUtilities } from './container-query-utilities';

/**
 * Responsive Container Patterns
 * Provides pre-built responsive patterns and adaptive layouts
 * using container queries for component-level responsiveness.
 */
export class ResponsiveContainerPatterns {
  private utilities: ContainerQueryUtilities;
  private patterns: Map<string, ResponsivePatternInstance> = new Map();
  private support: EnhancedModernCSSSupport;

  constructor(support: EnhancedModernCSSSupport, breakpoints: BreakpointTokens = {}) {
    this.support = support;
    this.utilities = new ContainerQueryUtilities(support, breakpoints);
  }

  /**
   * Create a card layout pattern that adapts based on container size
   */
  createCardPattern(
    element: HTMLElement,
    config: CardPatternConfig = {}
  ): ResponsivePatternInstance {
    const patternName = `card-${this.generateId()}`;

    const pattern = this.utilities.createResponsivePattern(patternName, element, {
      breakpoints: {
        compact: {
          direction: 'down',
          styles: {
            'flex-direction': 'column',
            'text-align': 'center',
            'padding': config.compactPadding || '1rem'
          }
        },
        comfortable: {
          direction: 'up',
          styles: {
            'flex-direction': 'row',
            'text-align': 'left',
            'padding': config.comfortablePadding || '1.5rem',
            'gap': config.gap || '1rem'
          }
        }
      }
    });

    const instance: ResponsivePatternInstance = {
      name: patternName,
      type: 'card',
      element,
      pattern,
      config,
      updateConfig: (newConfig: Partial<CardPatternConfig>) => {
        this.updateCardPattern(patternName, newConfig);
      },
      destroy: () => {
        pattern.destroy();
        this.patterns.delete(patternName);
      }
    };

    this.patterns.set(patternName, instance);
    return instance;
  }

  /**
   * Create a navigation pattern that collapses/expands based on container size
   */
  createNavigationPattern(
    element: HTMLElement,
    config: NavigationPatternConfig = {}
  ): ResponsivePatternInstance {
    const patternName = `nav-${this.generateId()}`;

    const pattern = this.utilities.createResponsivePattern(patternName, element, {
      breakpoints: {
        collapsed: {
          direction: 'down',
          styles: {
            'flex-direction': 'column',
            'position': config.collapsedPosition || 'relative'
          },
          callback: (matches, element) => {
            this.handleNavigationCollapse(element, matches, config);
          }
        },
        expanded: {
          direction: 'up',
          styles: {
            'flex-direction': 'row',
            'position': 'static'
          },
          callback: (matches, element) => {
            this.handleNavigationExpand(element, matches, config);
          }
        }
      }
    });

    const instance: ResponsivePatternInstance = {
      name: patternName,
      type: 'navigation',
      element,
      pattern,
      config,
      updateConfig: (newConfig: Partial<NavigationPatternConfig>) => {
        this.updateNavigationPattern(patternName, newConfig);
      },
      destroy: () => {
        pattern.destroy();
        this.patterns.delete(patternName);
      }
    };

    this.patterns.set(patternName, instance);
    return instance;
  }

  /**
   * Create a grid pattern that adjusts columns based on container size
   */
  createGridPattern(
    element: HTMLElement,
    config: GridPatternConfig = {}
  ): ResponsivePatternInstance {
    const patternName = `grid-${this.generateId()}`;

    const pattern = this.utilities.createResponsivePattern(patternName, element, {
      breakpoints: {
        single: {
          direction: 'down',
          styles: {
            'grid-template-columns': config.singleColumn || '1fr',
            'gap': config.compactGap || '0.5rem'
          }
        },
        double: {
          styles: {
            'grid-template-columns': config.doubleColumn || 'repeat(2, 1fr)',
            'gap': config.normalGap || '1rem'
          }
        },
        multiple: {
          direction: 'up',
          styles: {
            'grid-template-columns': config.multipleColumns || 'repeat(auto-fit, minmax(250px, 1fr))',
            'gap': config.wideGap || '1.5rem'
          }
        }
      }
    });

    const instance: ResponsivePatternInstance = {
      name: patternName,
      type: 'grid',
      element,
      pattern,
      config,
      updateConfig: (newConfig: Partial<GridPatternConfig>) => {
        this.updateGridPattern(patternName, newConfig);
      },
      destroy: () => {
        pattern.destroy();
        this.patterns.delete(patternName);
      }
    };

    this.patterns.set(patternName, instance);
    return instance;
  }

  /**
   * Create a sidebar pattern that adapts layout based on container size
   */
  createSidebarPattern(
    element: HTMLElement,
    config: SidebarPatternConfig = {}
  ): ResponsivePatternInstance {
    const patternName = `sidebar-${this.generateId()}`;

    const pattern = this.utilities.createResponsivePattern(patternName, element, {
      breakpoints: {
        stacked: {
          direction: 'down',
          styles: {
            'flex-direction': 'column',
            '--sidebar-width': '100%'
          },
          callback: (matches, element) => {
            this.handleSidebarStack(element, matches, config);
          }
        },
        sideBySide: {
          direction: 'up',
          styles: {
            'flex-direction': 'row',
            '--sidebar-width': config.sidebarWidth || '250px'
          },
          callback: (matches, element) => {
            this.handleSidebarExpand(element, matches, config);
          }
        }
      }
    });

    const instance: ResponsivePatternInstance = {
      name: patternName,
      type: 'sidebar',
      element,
      pattern,
      config,
      updateConfig: (newConfig: Partial<SidebarPatternConfig>) => {
        this.updateSidebarPattern(patternName, newConfig);
      },
      destroy: () => {
        pattern.destroy();
        this.patterns.delete(patternName);
      }
    };

    this.patterns.set(patternName, instance);
    return instance;
  }

  /**
   * Create a media object pattern (image + content)
   */
  createMediaObjectPattern(
    element: HTMLElement,
    config: MediaObjectPatternConfig = {}
  ): ResponsivePatternInstance {
    const patternName = `media-${this.generateId()}`;

    const pattern = this.utilities.createResponsivePattern(patternName, element, {
      breakpoints: {
        stacked: {
          direction: 'down',
          styles: {
            'flex-direction': 'column',
            'text-align': 'center'
          }
        },
        horizontal: {
          direction: 'up',
          styles: {
            'flex-direction': config.reverse ? 'row-reverse' : 'row',
            'text-align': 'left',
            'gap': config.gap || '1rem'
          }
        }
      }
    });

    const instance: ResponsivePatternInstance = {
      name: patternName,
      type: 'media-object',
      element,
      pattern,
      config,
      updateConfig: (newConfig: Partial<MediaObjectPatternConfig>) => {
        this.updateMediaObjectPattern(patternName, newConfig);
      },
      destroy: () => {
        pattern.destroy();
        this.patterns.delete(patternName);
      }
    };

    this.patterns.set(patternName, instance);
    return instance;
  }

  /**
   * Create a custom pattern from configuration
   */
  createCustomPattern(
    element: HTMLElement,
    config: CustomPatternConfig
  ): ResponsivePatternInstance {
    const patternName = config.name || `custom-${this.generateId()}`;

    const pattern = this.utilities.createResponsivePattern(patternName, element, {
      breakpoints: config.breakpoints
    });

    const instance: ResponsivePatternInstance = {
      name: patternName,
      type: 'custom',
      element,
      pattern,
      config,
      updateConfig: (newConfig: Partial<CustomPatternConfig>) => {
        this.updateCustomPattern(patternName, newConfig);
      },
      destroy: () => {
        pattern.destroy();
        this.patterns.delete(patternName);
      }
    };

    this.patterns.set(patternName, instance);
    return instance;
  }

  /**
   * Generate CSS for all responsive patterns
   */
  generatePatternCSS(): string {
    let css = '/* Responsive Container Patterns */\n';

    // Card pattern styles
    css += this.generateCardPatternCSS();

    // Navigation pattern styles
    css += this.generateNavigationPatternCSS();

    // Grid pattern styles
    css += this.generateGridPatternCSS();

    // Sidebar pattern styles
    css += this.generateSidebarPatternCSS();

    // Media object pattern styles
    css += this.generateMediaObjectPatternCSS();

    return css;
  }

  /**
   * Auto-detect and apply patterns based on element attributes
   */
  autoApplyPatterns(container: HTMLElement = document.body): ResponsivePatternInstance[] {
    const patterns: ResponsivePatternInstance[] = [];

    // Find elements with pattern attributes
    const cardElements = container.querySelectorAll('[data-pattern="card"]') as NodeListOf<HTMLElement>;
    const navElements = container.querySelectorAll('[data-pattern="navigation"]') as NodeListOf<HTMLElement>;
    const gridElements = container.querySelectorAll('[data-pattern="grid"]') as NodeListOf<HTMLElement>;
    const sidebarElements = container.querySelectorAll('[data-pattern="sidebar"]') as NodeListOf<HTMLElement>;
    const mediaElements = container.querySelectorAll('[data-pattern="media-object"]') as NodeListOf<HTMLElement>;

    // Apply card patterns
    cardElements.forEach((element) => {
      const config = this.parseConfigFromElement(element);
      patterns.push(this.createCardPattern(element, config));
    });

    // Apply navigation patterns
    navElements.forEach((element) => {
      const config = this.parseConfigFromElement(element);
      patterns.push(this.createNavigationPattern(element, config));
    });

    // Apply grid patterns
    gridElements.forEach((element) => {
      const config = this.parseConfigFromElement(element);
      patterns.push(this.createGridPattern(element, config));
    });

    // Apply sidebar patterns
    sidebarElements.forEach((element) => {
      const config = this.parseConfigFromElement(element);
      patterns.push(this.createSidebarPattern(element, config));
    });

    // Apply media object patterns
    mediaElements.forEach((element) => {
      const config = this.parseConfigFromElement(element);
      patterns.push(this.createMediaObjectPattern(element, config));
    });

    return patterns;
  }

  /**
   * Get all active patterns
   */
  getAllPatterns(): ResponsivePatternInstance[] {
    return Array.from(this.patterns.values());
  }

  /**
   * Get pattern by name
   */
  getPattern(name: string): ResponsivePatternInstance | undefined {
    return this.patterns.get(name);
  }

  /**
   * Destroy all patterns
   */
  destroyAll(): void {
    this.patterns.forEach((pattern) => {
      pattern.destroy();
    });
    this.patterns.clear();
  }

  // Private helper methods

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  private parseConfigFromElement(element: HTMLElement): any {
    const config: any = {};

    // Parse data attributes for configuration
    Array.from(element.attributes).forEach((attr) => {
      if (attr.name.startsWith('data-config-')) {
        const key = attr.name.replace('data-config-', '').replace(/-([a-z])/g, (g) => g[1].toUpperCase());
        config[key] = attr.value;
      }
    });

    return config;
  }

  private handleNavigationCollapse(element: HTMLElement, matches: boolean, config: NavigationPatternConfig): void {
    if (matches && config.onCollapse) {
      config.onCollapse(element);
    }
  }

  private handleNavigationExpand(element: HTMLElement, matches: boolean, config: NavigationPatternConfig): void {
    if (matches && config.onExpand) {
      config.onExpand(element);
    }
  }

  private handleSidebarStack(element: HTMLElement, matches: boolean, config: SidebarPatternConfig): void {
    if (matches && config.onStack) {
      config.onStack(element);
    }
  }

  private handleSidebarExpand(element: HTMLElement, matches: boolean, config: SidebarPatternConfig): void {
    if (matches && config.onExpand) {
      config.onExpand(element);
    }
  }

  private updateCardPattern(name: string, config: Partial<CardPatternConfig>): void {
    const pattern = this.patterns.get(name);
    if (pattern) {
      pattern.config = { ...pattern.config, ...config };
      // Re-apply pattern with new config
    }
  }

  private updateNavigationPattern(name: string, config: Partial<NavigationPatternConfig>): void {
    const pattern = this.patterns.get(name);
    if (pattern) {
      pattern.config = { ...pattern.config, ...config };
    }
  }

  private updateGridPattern(name: string, config: Partial<GridPatternConfig>): void {
    const pattern = this.patterns.get(name);
    if (pattern) {
      pattern.config = { ...pattern.config, ...config };
    }
  }

  private updateSidebarPattern(name: string, config: Partial<SidebarPatternConfig>): void {
    const pattern = this.patterns.get(name);
    if (pattern) {
      pattern.config = { ...pattern.config, ...config };
    }
  }

  private updateMediaObjectPattern(name: string, config: Partial<MediaObjectPatternConfig>): void {
    const pattern = this.patterns.get(name);
    if (pattern) {
      pattern.config = { ...pattern.config, ...config };
    }
  }

  private updateCustomPattern(name: string, config: Partial<CustomPatternConfig>): void {
    const pattern = this.patterns.get(name);
    if (pattern) {
      pattern.config = { ...pattern.config, ...config };
    }
  }

  private generateCardPatternCSS(): string {
    return `
/* Card Pattern */
[data-pattern="card"] {
  display: flex;
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: var(--border-radius, 0.5rem);
  overflow: hidden;
  transition: all 0.2s ease;
}

[data-pattern="card"] .card-image {
  flex-shrink: 0;
  width: var(--card-image-width, 200px);
  height: var(--card-image-height, auto);
}

[data-pattern="card"] .card-content {
  flex: 1;
  padding: var(--card-content-padding, 1rem);
}

@container (max-width: 400px) {
  [data-pattern="card"] .card-image {
    width: 100%;
    height: var(--card-image-height-compact, 200px);
  }
}
`;
  }

  private generateNavigationPatternCSS(): string {
    return `
/* Navigation Pattern */
[data-pattern="navigation"] {
  display: flex;
  align-items: center;
  gap: var(--nav-gap, 1rem);
}

[data-pattern="navigation"] .nav-toggle {
  display: none;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.5rem;
}

[data-pattern="navigation"] .nav-menu {
  display: flex;
  gap: var(--nav-menu-gap, 1rem);
  list-style: none;
  margin: 0;
  padding: 0;
}

@container (max-width: 600px) {
  [data-pattern="navigation"] .nav-toggle {
    display: block;
  }

  [data-pattern="navigation"] .nav-menu {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: var(--nav-bg, white);
    flex-direction: column;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    transform: translateY(-10px);
    opacity: 0;
    visibility: hidden;
    transition: all 0.2s ease;
  }

  [data-pattern="navigation"] .nav-menu.active {
    transform: translateY(0);
    opacity: 1;
    visibility: visible;
  }
}
`;
  }

  private generateGridPatternCSS(): string {
    return `
/* Grid Pattern */
[data-pattern="grid"] {
  display: grid;
  gap: var(--grid-gap, 1rem);
}

@container (max-width: 400px) {
  [data-pattern="grid"] {
    grid-template-columns: 1fr;
  }
}

@container (min-width: 401px) and (max-width: 800px) {
  [data-pattern="grid"] {
    grid-template-columns: repeat(2, 1fr);
  }
}

@container (min-width: 801px) {
  [data-pattern="grid"] {
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  }
}
`;
  }

  private generateSidebarPatternCSS(): string {
    return `
/* Sidebar Pattern */
[data-pattern="sidebar"] {
  display: flex;
  gap: var(--sidebar-gap, 1rem);
}

[data-pattern="sidebar"] .sidebar {
  width: var(--sidebar-width, 250px);
  flex-shrink: 0;
}

[data-pattern="sidebar"] .main-content {
  flex: 1;
  min-width: 0;
}

@container (max-width: 768px) {
  [data-pattern="sidebar"] .sidebar {
    width: 100%;
  }
}
`;
  }

  private generateMediaObjectPatternCSS(): string {
    return `
/* Media Object Pattern */
[data-pattern="media-object"] {
  display: flex;
  align-items: flex-start;
  gap: var(--media-gap, 1rem);
}

[data-pattern="media-object"] .media-figure {
  flex-shrink: 0;
}

[data-pattern="media-object"] .media-body {
  flex: 1;
  min-width: 0;
}

@container (max-width: 400px) {
  [data-pattern="media-object"] {
    flex-direction: column;
    text-align: center;
  }

  [data-pattern="media-object"] .media-figure {
    align-self: center;
  }
}
`;
  }
}

// Supporting interfaces and types
interface ResponsivePatternInstance {
  name: string;
  type: string;
  element: HTMLElement;
  pattern: any;
  config: any;
  updateConfig: (config: any) => void;
  destroy: () => void;
}

interface CardPatternConfig {
  compactPadding?: string;
  comfortablePadding?: string;
  gap?: string;
}

interface NavigationPatternConfig {
  collapsedPosition?: string;
  onCollapse?: (element: HTMLElement) => void;
  onExpand?: (element: HTMLElement) => void;
}

interface GridPatternConfig {
  singleColumn?: string;
  doubleColumn?: string;
  multipleColumns?: string;
  compactGap?: string;
  normalGap?: string;
  wideGap?: string;
}

interface SidebarPatternConfig {
  sidebarWidth?: string;
  onStack?: (element: HTMLElement) => void;
  onExpand?: (element: HTMLElement) => void;
}

interface MediaObjectPatternConfig {
  reverse?: boolean;
  gap?: string;
}

interface CustomPatternConfig {
  name?: string;
  breakpoints: {
    [breakpointName: string]: {
      direction?: 'up' | 'down';
      styles?: Record<string, string>;
      callback?: (matches: boolean, element: HTMLElement, breakpoint: string) => void;
    };
  };
}

// Utility functions
export function createResponsivePatterns(
  support: EnhancedModernCSSSupport,
  breakpoints: BreakpointTokens = {}
): ResponsiveContainerPatterns {
  return new ResponsiveContainerPatterns(support, breakpoints);
}

export function generateResponsivePatternCSS(
  support: EnhancedModernCSSSupport,
  breakpoints: BreakpointTokens = {}
): string {
  const patterns = new ResponsiveContainerPatterns(support, breakpoints);
  return patterns.generatePatternCSS();
}

// Auto-initialization for common patterns
export function autoInitializePatterns(
  support: EnhancedModernCSSSupport,
  breakpoints: BreakpointTokens = {},
  container: HTMLElement = document.body
): ResponsivePatternInstance[] {
  const patterns = new ResponsiveContainerPatterns(support, breakpoints);
  return patterns.autoApplyPatterns(container);
}
