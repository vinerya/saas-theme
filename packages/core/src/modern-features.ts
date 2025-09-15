import type { Theme, ThemeTokens, AdvancedCSSFeatures } from './types';

// Modern CSS features support
export interface ModernCSSFeatures {
  grid: GridTokens;
  containerQueries: ContainerQueryTokens;
  layers: LayerTokens;
  customProperties: CustomPropertyTokens;
  logicalProperties: LogicalPropertyTokens;
  colorFunctions: ColorFunctionTokens;
  advanced?: AdvancedCSSFeatures;
}

export interface GridTokens {
  templates: {
    [key: string]: string; // e.g., 'sidebar': 'auto 1fr'
  };
  areas: {
    [key: string]: string; // e.g., 'layout': '"header header" "sidebar main" "footer footer"'
  };
  gaps: {
    [key: string]: string; // e.g., 'sm': '0.5rem', 'responsive': 'clamp(0.5rem, 2vw, 2rem)'
  };
  autoFit: {
    [key: string]: string; // e.g., 'cards': 'repeat(auto-fit, minmax(300px, 1fr))'
  };
  autoFill: {
    [key: string]: string; // e.g., 'gallery': 'repeat(auto-fill, minmax(200px, 1fr))'
  };
}

export interface ContainerQueryTokens {
  containers: {
    [key: string]: {
      type: 'inline-size' | 'block-size' | 'size' | 'style';
      name?: string;
    };
  };
  queries: {
    [key: string]: {
      condition: string; // e.g., '(min-width: 400px)'
      styles: Record<string, string>;
    };
  };
}

export interface LayerTokens {
  order: string[]; // e.g., ['reset', 'base', 'components', 'utilities']
  definitions: {
    [key: string]: {
      styles: Record<string, string>;
      priority?: number;
    };
  };
}

export interface CustomPropertyTokens {
  fallbacks: {
    [key: string]: string; // e.g., '--color-primary': '#007bff'
  };
  spaces: {
    [key: string]: string; // e.g., 'component': '--comp-'
  };
}

export interface LogicalPropertyTokens {
  inlineSize: {
    [key: string]: string; // e.g., 'container': 'clamp(320px, 90vw, 1200px)'
  };
  blockSize: {
    [key: string]: string;
  };
  insetInline: {
    [key: string]: string; // e.g., 'center': 'auto'
  };
  insetBlock: {
    [key: string]: string;
  };
  marginInline: {
    [key: string]: string;
  };
  marginBlock: {
    [key: string]: string;
  };
  paddingInline: {
    [key: string]: string;
  };
  paddingBlock: {
    [key: string]: string;
  };
}

export interface ColorFunctionTokens {
  oklch: {
    [key: string]: string; // e.g., 'primary': 'oklch(0.7 0.15 200)'
  };
  oklab: {
    [key: string]: string;
  };
  lch: {
    [key: string]: string;
  };
  lab: {
    [key: string]: string;
  };
  colorMix: {
    [key: string]: string; // e.g., 'accent': 'color-mix(in oklch, var(--color-primary) 80%, white)'
  };
}

// Enhanced theme interface with modern features
export interface ModernTheme extends Theme {
  tokens: ThemeTokens & {
    modern?: ModernCSSFeatures;
  };
}

// CSS generation utilities for modern features
export class ModernCSSGenerator {
  generateGridCSS(gridTokens: GridTokens): string {
    let css = '';

    // Grid templates
    Object.entries(gridTokens.templates || {}).forEach(([key, value]) => {
      css += `  --grid-template-${key}: ${value};\n`;
    });

    // Grid areas
    Object.entries(gridTokens.areas || {}).forEach(([key, value]) => {
      css += `  --grid-area-${key}: ${value};\n`;
    });

    // Grid gaps
    Object.entries(gridTokens.gaps || {}).forEach(([key, value]) => {
      css += `  --grid-gap-${key}: ${value};\n`;
    });

    // Auto-fit patterns
    Object.entries(gridTokens.autoFit || {}).forEach(([key, value]) => {
      css += `  --grid-auto-fit-${key}: ${value};\n`;
    });

    // Auto-fill patterns
    Object.entries(gridTokens.autoFill || {}).forEach(([key, value]) => {
      css += `  --grid-auto-fill-${key}: ${value};\n`;
    });

    return css;
  }

  generateContainerQueryCSS(containerTokens: ContainerQueryTokens): string {
    let css = '';

    // Container definitions
    Object.entries(containerTokens.containers || {}).forEach(([key, config]) => {
      css += `.container-${key} {\n`;
      css += `  container-type: ${config.type};\n`;
      if (config.name) {
        css += `  container-name: ${config.name};\n`;
      }
      css += `}\n\n`;
    });

    // Container queries
    Object.entries(containerTokens.queries || {}).forEach(([key, query]) => {
      css += `@container ${query.condition} {\n`;
      css += `  .cq-${key} {\n`;
      Object.entries(query.styles).forEach(([prop, value]) => {
        css += `    ${prop}: ${value};\n`;
      });
      css += `  }\n`;
      css += `}\n\n`;
    });

    return css;
  }

  generateLayersCSS(layerTokens: LayerTokens): string {
    let css = '';

    // Layer order declaration
    if (layerTokens.order && layerTokens.order.length > 0) {
      css += `@layer ${layerTokens.order.join(', ')};\n\n`;
    }

    // Layer definitions
    Object.entries(layerTokens.definitions || {}).forEach(([layerName, config]) => {
      css += `@layer ${layerName} {\n`;
      Object.entries(config.styles).forEach(([selector, styles]) => {
        css += `  ${selector} {\n`;
        if (typeof styles === 'string') {
          css += `    ${styles}\n`;
        } else {
          Object.entries(styles as Record<string, string>).forEach(([prop, value]) => {
            css += `    ${prop}: ${value};\n`;
          });
        }
        css += `  }\n`;
      });
      css += `}\n\n`;
    });

    return css;
  }

  generateLogicalPropertiesCSS(logicalTokens: LogicalPropertyTokens): string {
    let css = '';

    // Inline size
    Object.entries(logicalTokens.inlineSize || {}).forEach(([key, value]) => {
      css += `  --inline-size-${key}: ${value};\n`;
    });

    // Block size
    Object.entries(logicalTokens.blockSize || {}).forEach(([key, value]) => {
      css += `  --block-size-${key}: ${value};\n`;
    });

    // Inset properties
    Object.entries(logicalTokens.insetInline || {}).forEach(([key, value]) => {
      css += `  --inset-inline-${key}: ${value};\n`;
    });

    Object.entries(logicalTokens.insetBlock || {}).forEach(([key, value]) => {
      css += `  --inset-block-${key}: ${value};\n`;
    });

    // Margin properties
    Object.entries(logicalTokens.marginInline || {}).forEach(([key, value]) => {
      css += `  --margin-inline-${key}: ${value};\n`;
    });

    Object.entries(logicalTokens.marginBlock || {}).forEach(([key, value]) => {
      css += `  --margin-block-${key}: ${value};\n`;
    });

    // Padding properties
    Object.entries(logicalTokens.paddingInline || {}).forEach(([key, value]) => {
      css += `  --padding-inline-${key}: ${value};\n`;
    });

    Object.entries(logicalTokens.paddingBlock || {}).forEach(([key, value]) => {
      css += `  --padding-block-${key}: ${value};\n`;
    });

    return css;
  }

  generateColorFunctionsCSS(colorTokens: ColorFunctionTokens): string {
    let css = '';

    // OKLCH colors
    Object.entries(colorTokens.oklch || {}).forEach(([key, value]) => {
      css += `  --color-oklch-${key}: ${value};\n`;
    });

    // OKLAB colors
    Object.entries(colorTokens.oklab || {}).forEach(([key, value]) => {
      css += `  --color-oklab-${key}: ${value};\n`;
    });

    // LCH colors
    Object.entries(colorTokens.lch || {}).forEach(([key, value]) => {
      css += `  --color-lch-${key}: ${value};\n`;
    });

    // LAB colors
    Object.entries(colorTokens.lab || {}).forEach(([key, value]) => {
      css += `  --color-lab-${key}: ${value};\n`;
    });

    // Color-mix functions
    Object.entries(colorTokens.colorMix || {}).forEach(([key, value]) => {
      css += `  --color-mix-${key}: ${value};\n`;
    });

    return css;
  }

  generateModernCSS(modernFeatures: ModernCSSFeatures): string {
    let css = ':root {\n';

    // Add all modern CSS custom properties
    if (modernFeatures.grid) {
      css += this.generateGridCSS(modernFeatures.grid);
    }

    if (modernFeatures.logicalProperties) {
      css += this.generateLogicalPropertiesCSS(modernFeatures.logicalProperties);
    }

    if (modernFeatures.colorFunctions) {
      css += this.generateColorFunctionsCSS(modernFeatures.colorFunctions);
    }

    css += '}\n\n';

    // Add container queries
    if (modernFeatures.containerQueries) {
      css += this.generateContainerQueryCSS(modernFeatures.containerQueries);
    }

    // Add CSS layers
    if (modernFeatures.layers) {
      css += this.generateLayersCSS(modernFeatures.layers);
    }

    return css;
  }
}

// Utility functions for modern CSS features
export function createResponsiveGrid(minWidth: string = '300px'): string {
  return `repeat(auto-fit, minmax(${minWidth}, 1fr))`;
}

export function createFluidSpacing(min: string, preferred: string, max: string): string {
  return `clamp(${min}, ${preferred}, ${max})`;
}

export function createContainerQuery(condition: string, styles: Record<string, string>): ContainerQueryTokens['queries'][string] {
  return {
    condition,
    styles
  };
}

export function createColorMix(color1: string, color2: string, percentage: number = 50, colorSpace: string = 'oklch'): string {
  return `color-mix(in ${colorSpace}, ${color1} ${percentage}%, ${color2})`;
}

// Modern CSS feature detection
export function supportsContainerQueries(): boolean {
  if (typeof window === 'undefined') return false;
  return CSS.supports('container-type', 'inline-size');
}

export function supportsColorFunctions(): boolean {
  if (typeof window === 'undefined') return false;
  return CSS.supports('color', 'oklch(0.7 0.15 200)');
}

export function supportsCSSLayers(): boolean {
  if (typeof window === 'undefined') return false;
  return CSS.supports('@supports', '@layer');
}

export function supportsLogicalProperties(): boolean {
  if (typeof window === 'undefined') return false;
  return CSS.supports('margin-inline-start', '1rem');
}
