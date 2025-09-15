import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { ResolvedTheme, BuildOptions, CSSVariables, ModernBuildOptions, EnhancedTheme } from './types';
import { ModernCSSIntegrator } from './modern-integration';
import { FeatureDetector } from './feature-detection';
import { PolyfillManager } from './polyfills';

export class CSSGenerator {
  private modernIntegrator: ModernCSSIntegrator;
  private featureDetector: FeatureDetector;
  private polyfillManager: PolyfillManager;

  constructor() {
    this.modernIntegrator = new ModernCSSIntegrator();
    this.featureDetector = new FeatureDetector();
    this.polyfillManager = new PolyfillManager();
  }

  generateVariables(theme: ResolvedTheme, prefix = '--'): { light: CSSVariables, dark: CSSVariables, highContrast: CSSVariables } {
    const light: CSSVariables = {};
    const dark: CSSVariables = {};
    const highContrast: CSSVariables = {};

    // Generate color variables
    if (theme.tokens.colors) {
      for (const [key, value] of Object.entries(theme.tokens.colors)) {
        const varName = `${prefix}color-${this.kebabCase(key)}`;
        if (typeof value === 'string') {
          light[varName] = value;
          const hslValue = this.hexToHSL(value);
          if (hslValue) {
            const tailwindKey = this.mapToTailwindColorKey(key);
            if (tailwindKey) {
              light[`${prefix}${tailwindKey}`] = hslValue;
            }
          }
        } else {
          if (value.light) {
            light[varName] = value.light;
            const hslValue = this.hexToHSL(value.light);
            if (hslValue) {
              const tailwindKey = this.mapToTailwindColorKey(key);
              if (tailwindKey) {
                light[`${prefix}${tailwindKey}`] = hslValue;
              }
            }
          }
          if (value.dark) {
            dark[varName] = value.dark;
            const hslValue = this.hexToHSL(value.dark);
            if (hslValue) {
              const tailwindKey = this.mapToTailwindColorKey(key);
              if (tailwindKey) {
                dark[`${prefix}${tailwindKey}`] = hslValue;
              }
            }
          }
          if (value.highContrast) {
            highContrast[varName] = value.highContrast;
            const hslValue = this.hexToHSL(value.highContrast);
            if (hslValue) {
              const tailwindKey = this.mapToTailwindColorKey(key);
              if (tailwindKey) {
                highContrast[`${prefix}${tailwindKey}`] = hslValue;
              }
            }
          }
        }
      }
    }

    // Generate other token variables for light mode
    this.generateTokenVariables(theme, light, prefix);

    return { light, dark, highContrast };
  }

  private generateTokenVariables(theme: ResolvedTheme, variables: CSSVariables, prefix: string) {
    // Generate typography variables
    if (theme.tokens.typography) {
      const { fontFamily, fontSize, fontWeight, lineHeight } = theme.tokens.typography;

      if (fontFamily) {
        for (const [key, value] of Object.entries(fontFamily)) {
          variables[`${prefix}font-family-${this.kebabCase(key)}`] = value.join(', ');
        }
      }

      if (fontSize) {
        for (const [key, value] of Object.entries(fontSize)) {
          variables[`${prefix}font-size-${this.kebabCase(key)}`] = value;
        }
      }

      if (fontWeight) {
        for (const [key, value] of Object.entries(fontWeight)) {
          variables[`${prefix}font-weight-${this.kebabCase(key)}`] = value.toString();
        }
      }

      if (lineHeight) {
        for (const [key, value] of Object.entries(lineHeight)) {
          variables[`${prefix}line-height-${this.kebabCase(key)}`] = value.toString();
        }
      }
    }

    // Generate spacing variables
    if (theme.tokens.spacing) {
      for (const [key, value] of Object.entries(theme.tokens.spacing)) {
        variables[`${prefix}spacing-${this.kebabCase(key)}`] = value;
      }
    }

    // Generate border radius variables
    if (theme.tokens.borderRadius) {
      for (const [key, value] of Object.entries(theme.tokens.borderRadius)) {
        variables[`${prefix}border-radius-${this.kebabCase(key)}`] = value;
      }
    }

    // Generate shadow variables
    if (theme.tokens.shadows) {
      for (const [key, value] of Object.entries(theme.tokens.shadows)) {
        variables[`${prefix}shadow-${this.kebabCase(key)}`] = value;
      }
    }

    // Generate breakpoint variables
    if (theme.tokens.breakpoints) {
      for (const [key, value] of Object.entries(theme.tokens.breakpoints)) {
        variables[`${prefix}breakpoint-${this.kebabCase(key)}`] = value;
      }
    }

    // Generate gradient variables
    if (theme.tokens.gradients) {
      for (const [key, value] of Object.entries(theme.tokens.gradients)) {
        variables[`${prefix}gradient-${this.kebabCase(key)}`] = value;
      }
    }

    // Generate animation variables
    if (theme.tokens.animations) {
      if (theme.tokens.animations.duration) {
        for (const [key, value] of Object.entries(theme.tokens.animations.duration)) {
          variables[`${prefix}duration-${this.kebabCase(key)}`] = value;
        }
      }
      if (theme.tokens.animations.easing) {
        for (const [key, value] of Object.entries(theme.tokens.animations.easing)) {
          variables[`${prefix}easing-${this.kebabCase(key)}`] = value;
        }
      }
    }

    // Generate effect variables
    if (theme.tokens.effects) {
      if (theme.tokens.effects.blur) {
        for (const [key, value] of Object.entries(theme.tokens.effects.blur)) {
          variables[`${prefix}blur-${this.kebabCase(key)}`] = value;
        }
      }
      if (theme.tokens.effects.opacity) {
        for (const [key, value] of Object.entries(theme.tokens.effects.opacity)) {
          variables[`${prefix}opacity-${this.kebabCase(key)}`] = value.toString();
        }
      }
    }

    // Add additional Tailwind-specific variables
    this.generateAdditionalTailwindVariables(theme, variables);
  }

  async buildCSS(theme: ResolvedTheme, options: BuildOptions): Promise<string> {
    const { light, dark, highContrast } = this.generateVariables(theme, options.prefix);
    let css = '';

    // Add theme metadata as comment
    css += `/*
`;
    css += ` * Theme: ${theme.metadata.name}
`;
    css += ` * Version: ${theme.metadata.version}
`;
    css += ` * Tenant: ${theme.metadata.tenant}
`;
    if (theme.metadata.description) {
      css += ` * Description: ${theme.metadata.description}
`;
    }
    css += ` * Generated: ${new Date().toISOString()}
`;
    css += ` */

`;

    // Generate light mode variables
    css += ':root {\n';
    for (const [property, value] of Object.entries(light)) {
      css += `  ${property}: ${value};\n`;
    }
    css += '}\n\n';

    // Generate dark mode variables
    if (Object.keys(dark).length > 0) {
      css += '@media (prefers-color-scheme: dark) {\n';
      css += '  :root {\n';
      for (const [property, value] of Object.entries(dark)) {
        css += `    ${property}: ${value};\n`;
      }
      css += '  }\n';
      css += '}\n\n';
    }

    // Generate high contrast mode variables
    if (Object.keys(highContrast).length > 0) {
      css += '@media (prefers-color-scheme: high-contrast) {\n';
      css += '  :root {\n';
      for (const [property, value] of Object.entries(highContrast)) {
        css += `    ${property}: ${value};\n`;
      }
      css += '  }\n';
      css += '}\n\n';
    }

    // Add utility classes for common patterns
    css += this.generateUtilityClasses(light);

    // Add responsive breakpoint utilities
    if (theme.tokens.breakpoints) {
      css += this.generateBreakpointUtilities(theme.tokens.breakpoints, options.prefix);
    }

    // Minify if requested
    if (options.minify) {
      css = this.minifyCSS(css);
    }

    // Write to file if output directory is specified
    if (options.outputDir) {
      const fileName = `${theme.metadata.tenant}.${options.format}`;
      const filePath = join(options.outputDir, fileName);

      // Ensure directory exists
      mkdirSync(dirname(filePath), { recursive: true });

      // Add source map comment if requested
      if (options.sourceMaps) {
        css += `
/*# sourceMappingURL=${fileName}.map */`;
      }

      writeFileSync(filePath, css, 'utf8');
    }

    return css;
  }

  private generateUtilityClasses(variables: CSSVariables): string {
    let css = '/* Utility Classes */\n';

    // Color utilities
    const colorVars = Object.keys(variables).filter(key => key.includes('color-'));
    for (const colorVar of colorVars) {
      const className = colorVar.replace(/^--/, '').replace(/-/g, '-');
      css += `.bg-${className.replace('color-', '')} { background-color: var(${colorVar}); }\n`;
      css += `.text-${className.replace('color-', '')} { color: var(${colorVar}); }\n`;
      css += `.border-${className.replace('color-', '')} { border-color: var(${colorVar}); }\n`;
    }

    css += '\n';

    // Spacing utilities
    const spacingVars = Object.keys(variables).filter(key => key.includes('spacing-'));
    for (const spacingVar of spacingVars) {
      const className = spacingVar.replace(/^--spacing-/, '');
      css += `.p-${className} { padding: var(${spacingVar}); }\n`;
      css += `.m-${className} { margin: var(${spacingVar}); }\n`;
      css += `.gap-${className} { gap: var(${spacingVar}); }\n`;
    }

    css += '\n';

    // Typography utilities
    const fontSizeVars = Object.keys(variables).filter(key => key.includes('font-size-'));
    for (const fontSizeVar of fontSizeVars) {
      const className = fontSizeVar.replace(/^--font-size-/, '');
      css += `.text-${className} { font-size: var(${fontSizeVar}); }\n`;
    }

    const fontWeightVars = Object.keys(variables).filter(key => key.includes('font-weight-'));
    for (const fontWeightVar of fontWeightVars) {
      const className = fontWeightVar.replace(/^--font-weight-/, '');
      css += `.font-${className} { font-weight: var(${fontWeightVar}); }\n`;
    }

    css += '\n';

    // Border radius utilities
    const borderRadiusVars = Object.keys(variables).filter(key => key.includes('border-radius-'));
    for (const borderRadiusVar of borderRadiusVars) {
      const className = borderRadiusVar.replace(/^--border-radius-/, '');
      css += `.rounded-${className} { border-radius: var(${borderRadiusVar}); }\n`;
    }

    css += '\n';

    // Shadow utilities
    const shadowVars = Object.keys(variables).filter(key => key.includes('shadow-'));
    for (const shadowVar of shadowVars) {
      const className = shadowVar.replace(/^--shadow-/, '');
      css += `.shadow-${className} { box-shadow: var(${shadowVar}); }\n`;
    }

    css += '\n';

    // Gradient utilities
    const gradientVars = Object.keys(variables).filter(key => key.includes('gradient-'));
    for (const gradientVar of gradientVars) {
      const className = gradientVar.replace(/^--gradient-/, '');
      css += `.bg-gradient-${className} { background: var(${gradientVar}); }\n`;
    }

    css += '\n';

    // Animation utilities
    const durationVars = Object.keys(variables).filter(key => key.includes('duration-'));
    for (const durationVar of durationVars) {
      const className = durationVar.replace(/^--duration-/, '');
      css += `.duration-${className} { transition-duration: var(${durationVar}); }\n`;
    }

    const easingVars = Object.keys(variables).filter(key => key.includes('easing-'));
    for (const easingVar of easingVars) {
      const className = easingVar.replace(/^--easing-/, '');
      css += `.ease-${className} { transition-timing-function: var(${easingVar}); }\n`;
    }

    css += '\n';

    // Effect utilities
    const blurVars = Object.keys(variables).filter(key => key.includes('blur-'));
    for (const blurVar of blurVars) {
      const className = blurVar.replace(/^--blur-/, '');
      css += `.blur-${className} { filter: blur(var(${blurVar})); }\n`;
      css += `.backdrop-blur-${className} { backdrop-filter: blur(var(${blurVar})); }\n`;
    }

    const opacityVars = Object.keys(variables).filter(key => key.includes('opacity-'));
    for (const opacityVar of opacityVars) {
      const className = opacityVar.replace(/^--opacity-/, '');
      css += `.opacity-${className} { opacity: var(${opacityVar}); }\n`;
    }

    css += '\n';

    return css;
  }

  private generateBreakpointUtilities(breakpoints: { [key: string]: string }, prefix = '--'): string {
    let css = '/* Responsive Utilities */\n';

    for (const [name, value] of Object.entries(breakpoints)) {
      const breakpointValue = parseInt(value);
      css += `@media (min-width: ${breakpointValue}px) {\n`;
      css += `  .${name}\\:block { display: block; }\n`;
      css += `  .${name}\\:hidden { display: none; }\n`;
      css += `  .${name}\\:flex { display: flex; }\n`;
      css += `  .${name}\\:grid { display: grid; }\n`;
      css += '}\n\n';
    }

    return css;
  }

  private minifyCSS(css: string): string {
    return css
      .replace(/\/\*[\s\S]*?\*\//g, '') // Remove comments
      .replace(/\s+/g, ' ') // Collapse whitespace
      .replace(/;\s*}/g, '}') // Remove last semicolon in blocks
      .replace(/\s*{\s*/g, '{') // Clean up braces
      .replace(/\s*}\s*/g, '}')
      .replace(/\s*;\s*/g, ';') // Clean up semicolons
      .replace(/\s*,\s*/g, ',') // Clean up commas
      .trim();
  }

  private kebabCase(str: string): string {
    return str
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replace(/[\s_]+/g, '-')
      .toLowerCase();
  }

  private hexToHSL(hex: string): string | null {
    // Remove # if present
    hex = hex.replace('#', '');

    // Convert 3-digit hex to 6-digit
    if (hex.length === 3) {
      hex = hex.split('').map(char => char + char).join('');
    }

    if (hex.length !== 6) {
      return null;
    }

    // Parse RGB values
    const r = parseInt(hex.substr(0, 2), 16) / 255;
    const g = parseInt(hex.substr(2, 2), 16) / 255;
    const b = parseInt(hex.substr(4, 2), 16) / 255;

    // Find min and max values
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const diff = max - min;

    // Calculate lightness
    const l = (max + min) / 2;

    let h = 0;
    let s = 0;

    if (diff !== 0) {
      // Calculate saturation
      s = l > 0.5 ? diff / (2 - max - min) : diff / (max + min);

      // Calculate hue
      switch (max) {
        case r:
          h = ((g - b) / diff + (g < b ? 6 : 0)) / 6;
          break;
        case g:
          h = ((b - r) / diff + 2) / 6;
          break;
        case b:
          h = ((r - g) / diff + 4) / 6;
          break;
      }
    }

    // Convert to degrees and percentages, then format for Tailwind
    const hDeg = Math.round(h * 360);
    const sPercent = Math.round(s * 100);
    const lPercent = Math.round(l * 100);

    // Return in Tailwind's expected format (without hsl() wrapper)
    return `${hDeg} ${sPercent}% ${lPercent}%`;
  }

  private mapToTailwindColorKey(colorKey: string): string | null {
    // Map our color keys to Tailwind's expected color variable names
    const colorMap: { [key: string]: string } = {
      'primary': 'primary',
      'secondary': 'secondary',
      'success': 'success',
      'danger': 'destructive',
      'warning': 'warning',
      'info': 'info',
      'light': 'muted',
      'dark': 'foreground',
      'white': 'background',
      'black': 'foreground',
      'background': 'background',
      'surface': 'card',
      'text': 'foreground',
      'text-muted': 'muted-foreground'
    };

    return colorMap[colorKey] || null;
  }

  private generateAdditionalTailwindVariables(theme: ResolvedTheme, variables: CSSVariables): void {
    // Add additional Tailwind-specific variables that might be missing
    const additionalVars: { [key: string]: string } = {};

    // Ensure we have all the core Tailwind variables
    if (!variables['--border'] && variables['--muted']) {
      additionalVars['--border'] = variables['--muted'];
    }
    if (!variables['--input'] && variables['--muted']) {
      additionalVars['--input'] = variables['--muted'];
    }
    if (!variables['--ring'] && variables['--primary']) {
      additionalVars['--ring'] = variables['--primary'];
    }
    if (!variables['--primary-foreground'] && variables['--background']) {
      additionalVars['--primary-foreground'] = variables['--background'];
    }
    if (!variables['--secondary-foreground'] && variables['--foreground']) {
      additionalVars['--secondary-foreground'] = variables['--foreground'];
    }
    if (!variables['--muted-foreground'] && theme.tokens.colors?.['text-muted']) {
      const colorValue = theme.tokens.colors['text-muted'];
      let colorString: string | undefined;
      if (typeof colorValue === 'string') {
        colorString = colorValue;
      } else if (colorValue.light) {
        colorString = colorValue.light;
      }

      if (colorString) {
        const hslValue = this.hexToHSL(colorString);
        if (hslValue) {
          additionalVars['--muted-foreground'] = hslValue;
        }
      }
    }
    if (!variables['--accent'] && variables['--muted']) {
      additionalVars['--accent'] = variables['--muted'];
    }
    if (!variables['--accent-foreground'] && variables['--foreground']) {
      additionalVars['--accent-foreground'] = variables['--foreground'];
    }
    if (!variables['--destructive-foreground'] && variables['--background']) {
      additionalVars['--destructive-foreground'] = variables['--background'];
    }
    if (!variables['--card-foreground'] && variables['--foreground']) {
      additionalVars['--card-foreground'] = variables['--foreground'];
    }
    if (!variables['--popover'] && variables['--card']) {
      additionalVars['--popover'] = variables['--card'];
    }
    if (!variables['--popover-foreground'] && variables['--card-foreground']) {
      additionalVars['--popover-foreground'] = variables['--card-foreground'];
    }

    // Add border radius variable
    if (!variables['--radius']) {
      additionalVars['--radius'] = '0.5rem';
    }

    // Merge additional variables
    Object.assign(variables, additionalVars);
  }

  /**
   * Build CSS with modern features support
   */
  async buildModernCSS(theme: EnhancedTheme, options: ModernBuildOptions): Promise<string> {
    // Start with regular CSS generation
    let css = await this.buildCSS(theme, options);

    // Add modern CSS features if enabled
    if (options.modern && theme.tokens.modern) {
      const modernCSS = await this.modernIntegrator.integrateModernFeatures(theme, options);
      css += modernCSS;

      // Apply polyfills if requested
      if (options.polyfills) {
        const support = await this.featureDetector.detectSupport();
        css = this.polyfillManager.injectPolyfillCSS(css, support);
      }
    }

    return css;
  }

  /**
   * Generate modern CSS features
   */
  generateModernCSS(theme: EnhancedTheme, options: ModernBuildOptions): string {
    if (!theme.tokens.modern) {
      return '';
    }

    return this.modernIntegrator.generateModernCSS(theme.tokens.modern);
  }

  /**
   * Integrate modern features into existing CSS
   */
  async integrateModernFeatures(theme: EnhancedTheme, options: ModernBuildOptions): Promise<string> {
    return this.modernIntegrator.integrateModernFeatures(theme, options);
  }

  /**
   * Apply modern CSS fallbacks
   */
  async applyModernFallbacks(css: string, options: ModernBuildOptions): Promise<string> {
    if (!options.polyfills) {
      return css;
    }

    const support = await this.featureDetector.detectSupport();
    const polyfillConfig = this.polyfillManager.getPolyfillConfig();

    return this.modernIntegrator.applyFallbacks(css, support, polyfillConfig);
  }

  /**
   * Validate modern CSS features in theme
   */
  validateModernFeatures(theme: EnhancedTheme): string[] {
    if (!theme.tokens.modern) {
      return [];
    }

    return this.modernIntegrator.validateModernFeatures(theme.tokens.modern);
  }

  generateSourceMap(theme: ResolvedTheme, css: string, options: BuildOptions): string {
    // Simplified source map generation
    const sourceMap = {
      version: 3,
      sources: [`${theme.metadata.tenant}.theme.json`],
      names: [],
      mappings: '',
      file: `${theme.metadata.tenant}.${options.format}`
    };

    return JSON.stringify(sourceMap, null, 2);
  }
}
