import type {
  AdvancedCSSFeatures,
  AnchorPositioningTokens,
  ViewTransitionTokens,
  CSSNestingTokens,
  HoudiniWorkletTokens,
  AdvancedCSSSupport
} from './types';

// Advanced CSS Integrator - Main class for handling advanced CSS features
export class AdvancedCSSIntegrator {
  private anchorPositioning: AnchorPositioningGenerator;
  private viewTransitions: ViewTransitionManager;
  private cssNesting: CSSNestingProcessor;
  private houdiniWorklets: HoudiniWorkletManager;

  constructor() {
    this.anchorPositioning = new AnchorPositioningGenerator();
    this.viewTransitions = new ViewTransitionManager();
    this.cssNesting = new CSSNestingProcessor();
    this.houdiniWorklets = new HoudiniWorkletManager();
  }

  generateAdvancedCSS(features: AdvancedCSSFeatures, support: AdvancedCSSSupport): string {
    let css = '';

    // Generate CSS Anchor Positioning
    if (features.anchorPositioning && support.anchorPositioning) {
      css += this.anchorPositioning.generateCSS(features.anchorPositioning);
    } else if (features.anchorPositioning) {
      css += this.anchorPositioning.generateFallbackCSS(features.anchorPositioning);
    }

    // Generate View Transitions
    if (features.viewTransitions && support.viewTransitions) {
      css += this.viewTransitions.generateCSS(features.viewTransitions);
    } else if (features.viewTransitions) {
      css += this.viewTransitions.generateFallbackCSS(features.viewTransitions);
    }

    // Generate CSS Nesting
    if (features.cssNesting && support.cssNesting) {
      css += this.cssNesting.generateNestedCSS(features.cssNesting);
    } else if (features.cssNesting) {
      css += this.cssNesting.generateFlattenedCSS(features.cssNesting);
    }

    // Generate Houdini Worklets
    if (features.houdiniWorklets) {
      css += this.houdiniWorklets.generateCSS(features.houdiniWorklets, support);
    }

    return css;
  }

  generatePolyfillScript(features: AdvancedCSSFeatures, support: AdvancedCSSSupport): string {
    let script = '';

    // Anchor positioning polyfill
    if (features.anchorPositioning && !support.anchorPositioning) {
      script += this.anchorPositioning.generatePolyfillScript();
    }

    // View transitions polyfill
    if (features.viewTransitions && !support.viewTransitions) {
      script += this.viewTransitions.generatePolyfillScript();
    }

    return script;
  }
}

// CSS Anchor Positioning Generator
export class AnchorPositioningGenerator {
  generateCSS(tokens: AnchorPositioningTokens): string {
    let css = '';

    // Generate anchor definitions
    Object.entries(tokens.anchors || {}).forEach(([key, anchor]) => {
      if (anchor.element) {
        css += `${anchor.element} {\n`;
        css += `  anchor-name: --${anchor.name};\n`;
        css += `}\n\n`;
      }
    });

    // Generate positioned elements
    Object.entries(tokens.positions || {}).forEach(([key, position]) => {
      css += `.anchor-positioned-${key} {\n`;

      if (position.positionAnchor) {
        css += `  position-anchor: --${position.positionAnchor};\n`;
      }

      if (position.insetArea) {
        css += `  inset-area: ${position.insetArea};\n`;
      }

      if (position.positionArea) {
        css += `  position-area: ${position.positionArea};\n`;
      }

      if (position.anchorSize) {
        css += `  width: anchor-size(${position.anchorSize});\n`;
      }

      css += `}\n\n`;
    });

    return css;
  }

  generateFallbackCSS(tokens: AnchorPositioningTokens): string {
    let css = '';

    // Generate fallback positioning using absolute positioning
    Object.entries(tokens.positions || {}).forEach(([key, position]) => {
      const anchor = tokens.anchors[position.anchor];
      if (anchor?.fallback) {
        css += `.anchor-positioned-${key} {\n`;
        css += `  position: ${anchor.fallback.position || 'absolute'};\n`;

        if (anchor.fallback.top) css += `  top: ${anchor.fallback.top};\n`;
        if (anchor.fallback.right) css += `  right: ${anchor.fallback.right};\n`;
        if (anchor.fallback.bottom) css += `  bottom: ${anchor.fallback.bottom};\n`;
        if (anchor.fallback.left) css += `  left: ${anchor.fallback.left};\n`;

        css += `}\n\n`;
      }
    });

    return css;
  }

  generatePolyfillScript(): string {
    return `
// CSS Anchor Positioning Polyfill
(function() {
  if (!CSS.supports('anchor-name', '--test')) {
    // Load anchor positioning polyfill
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/@oddbird/css-anchor-positioning/dist/css-anchor-positioning.js';
    script.async = true;
    document.head.appendChild(script);
  }
})();
`;
  }
}

// View Transitions Manager
export class ViewTransitionManager {
  generateCSS(tokens: ViewTransitionTokens): string {
    let css = '';

    // Generate view transition names and animations
    Object.entries(tokens.transitions || {}).forEach(([key, transition]) => {
      if (transition.viewTransitionName) {
        css += `.vt-${key} {\n`;
        css += `  view-transition-name: ${transition.viewTransitionName};\n`;
        css += `}\n\n`;
      }

      // Generate transition-specific animations
      if (transition.oldImage || transition.newImage || transition.group) {
        const transitionName = transition.viewTransitionName || key;

        if (transition.oldImage) {
          css += `::view-transition-old(${transitionName}) {\n`;
          if (transition.oldImage.animation) {
            css += `  animation: ${transition.oldImage.animation};\n`;
          }
          if (transition.oldImage.mixBlendMode) {
            css += `  mix-blend-mode: ${transition.oldImage.mixBlendMode};\n`;
          }
          css += `}\n\n`;
        }

        if (transition.newImage) {
          css += `::view-transition-new(${transitionName}) {\n`;
          if (transition.newImage.animation) {
            css += `  animation: ${transition.newImage.animation};\n`;
          }
          if (transition.newImage.mixBlendMode) {
            css += `  mix-blend-mode: ${transition.newImage.mixBlendMode};\n`;
          }
          css += `}\n\n`;
        }

        if (transition.group) {
          css += `::view-transition-group(${transitionName}) {\n`;
          if (transition.group.animation) {
            css += `  animation: ${transition.group.animation};\n`;
          }
          if (transition.group.isolate) {
            css += `  isolation: isolate;\n`;
          }
          css += `}\n\n`;
        }
      }
    });

    // Generate keyframe animations
    Object.entries(tokens.animations || {}).forEach(([key, animation]) => {
      css += `@keyframes ${key} {\n`;
      Object.entries(animation.keyframes).forEach(([percentage, styles]) => {
        css += `  ${percentage} {\n`;
        Object.entries(styles).forEach(([prop, value]) => {
          css += `    ${prop}: ${value};\n`;
        });
        css += `  }\n`;
      });
      css += `}\n\n`;
    });

    return css;
  }

  generateFallbackCSS(tokens: ViewTransitionTokens): string {
    let css = '';

    // Generate fallback transitions using regular CSS transitions
    Object.entries(tokens.fallbacks || {}).forEach(([key, fallback]) => {
      css += `.vt-${key} {\n`;
      css += `  transition: ${fallback.property} ${fallback.duration}`;
      if (fallback.easing) {
        css += ` ${fallback.easing}`;
      }
      css += `;\n`;
      css += `}\n\n`;
    });

    return css;
  }

  generatePolyfillScript(): string {
    return `
// View Transitions API Polyfill
(function() {
  if (!document.startViewTransition) {
    // Simple fallback implementation
    document.startViewTransition = function(callback) {
      return new Promise((resolve) => {
        if (callback) callback();
        resolve();
      });
    };
  }
})();
`;
  }

  // JavaScript helper for theme switching with view transitions
  generateThemeSwitchScript(): string {
    return `
// Theme switching with View Transitions
function switchThemeWithTransition(newTheme) {
  if (!document.startViewTransition) {
    // Fallback for browsers without View Transitions API
    applyTheme(newTheme);
    return;
  }

  document.startViewTransition(() => {
    applyTheme(newTheme);
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
}
`;
  }
}

// CSS Nesting Processor
export class CSSNestingProcessor {
  generateNestedCSS(tokens: CSSNestingTokens): string {
    let css = '';

    // Generate nested rules
    Object.entries(tokens.rules || {}).forEach(([key, rule]) => {
      css += `${rule.selector} {\n`;
      this.generateNestedProperties(rule.nested, css, '  ');
      css += `}\n\n`;
    });

    // Generate nested media queries
    Object.entries(tokens.mediaQueries || {}).forEach(([key, mediaQuery]) => {
      css += `@media ${mediaQuery.condition} {\n`;
      Object.entries(mediaQuery.nested).forEach(([selector, styles]) => {
        css += `  ${selector} {\n`;
        Object.entries(styles).forEach(([prop, value]) => {
          css += `    ${prop}: ${value};\n`;
        });
        css += `  }\n`;
      });
      css += `}\n\n`;
    });

    // Generate nested container queries
    Object.entries(tokens.containerQueries || {}).forEach(([key, containerQuery]) => {
      css += `@container ${containerQuery.condition} {\n`;
      Object.entries(containerQuery.nested).forEach(([selector, styles]) => {
        css += `  ${selector} {\n`;
        Object.entries(styles).forEach(([prop, value]) => {
          css += `    ${prop}: ${value};\n`;
        });
        css += `  }\n`;
      });
      css += `}\n\n`;
    });

    return css;
  }

  generateFlattenedCSS(tokens: CSSNestingTokens): string {
    let css = '';

    // Generate flattened rules for browsers without nesting support
    Object.entries(tokens.rules || {}).forEach(([key, rule]) => {
      if (rule.fallback) {
        Object.entries(rule.fallback).forEach(([selector, styles]) => {
          css += `${selector} {\n`;
          if (typeof styles === 'string') {
            css += `  ${styles}\n`;
          } else {
            Object.entries(styles as Record<string, string>).forEach(([prop, value]) => {
              css += `  ${prop}: ${value};\n`;
            });
          }
          css += `}\n\n`;
        });
      }
    });

    return css;
  }

  private generateNestedProperties(nested: Record<string, string | Record<string, string>>, css: string, indent: string): void {
    Object.entries(nested).forEach(([key, value]) => {
      if (typeof value === 'string') {
        css += `${indent}${key}: ${value};\n`;
      } else {
        css += `${indent}${key} {\n`;
        this.generateNestedProperties(value, css, indent + '  ');
        css += `${indent}}\n`;
      }
    });
  }
}

// Houdini Worklet Manager
export class HoudiniWorkletManager {
  generateCSS(tokens: HoudiniWorkletTokens, support: AdvancedCSSSupport): string {
    let css = '';

    // Generate paint worklet CSS
    Object.entries(tokens.paintWorklets || {}).forEach(([key, worklet]) => {
      if (support.houdiniPaint) {
        css += `.paint-${key} {\n`;
        css += `  background-image: paint(${worklet.name});\n`;
        css += `}\n\n`;
      } else if (worklet.fallback) {
        css += `.paint-${key} {\n`;
        if (worklet.fallback.background) {
          css += `  background: ${worklet.fallback.background};\n`;
        }
        if (worklet.fallback.backgroundImage) {
          css += `  background-image: ${worklet.fallback.backgroundImage};\n`;
        }
        css += `}\n\n`;
      }
    });

    // Generate animation worklet CSS
    Object.entries(tokens.animationWorklets || {}).forEach(([key, worklet]) => {
      if (support.houdiniAnimation) {
        css += `.animation-${key} {\n`;
        css += `  animation-name: ${worklet.name};\n`;
        if (worklet.timeline) {
          css += `  animation-timeline: ${worklet.timeline};\n`;
        }
        css += `}\n\n`;
      } else if (worklet.fallback) {
        css += `.animation-${key} {\n`;
        if (worklet.fallback.animation) {
          css += `  animation: ${worklet.fallback.animation};\n`;
        }
        if (worklet.fallback.transition) {
          css += `  transition: ${worklet.fallback.transition};\n`;
        }
        css += `}\n\n`;
      }
    });

    // Generate layout worklet CSS
    Object.entries(tokens.layoutWorklets || {}).forEach(([key, worklet]) => {
      if (support.houdiniLayout) {
        css += `.layout-${key} {\n`;
        css += `  display: layout(${worklet.name});\n`;
        css += `}\n\n`;
      } else if (worklet.fallback) {
        css += `.layout-${key} {\n`;
        if (worklet.fallback.display) {
          css += `  display: ${worklet.fallback.display};\n`;
        }
        if (worklet.fallback.position) {
          css += `  position: ${worklet.fallback.position};\n`;
        }
        css += `}\n\n`;
      }
    });

    return css;
  }

  generateWorkletRegistrationScript(tokens: HoudiniWorkletTokens): string {
    let script = '';

    // Register paint worklets
    Object.entries(tokens.paintWorklets || {}).forEach(([key, worklet]) => {
      script += `
// Register paint worklet: ${worklet.name}
if ('paintWorklet' in CSS) {
  CSS.paintWorklet.addModule('${worklet.url}');
`;

      // Register custom properties for the worklet
      if (worklet.properties) {
        Object.entries(worklet.properties).forEach(([propName, propConfig]) => {
          script += `
  CSS.registerProperty({
    name: '${propName}',
    syntax: '${propConfig.syntax}',
    initialValue: '${propConfig.initialValue}',
    inherits: ${propConfig.inherits || false}
  });`;
        });
      }

      script += `
}
`;
    });

    // Register animation worklets
    Object.entries(tokens.animationWorklets || {}).forEach(([key, worklet]) => {
      script += `
// Register animation worklet: ${worklet.name}
if ('animationWorklet' in CSS) {
  CSS.animationWorklet.addModule('${worklet.url}');
}
`;
    });

    // Register layout worklets
    Object.entries(tokens.layoutWorklets || {}).forEach(([key, worklet]) => {
      script += `
// Register layout worklet: ${worklet.name}
if ('layoutWorklet' in CSS) {
  CSS.layoutWorklet.addModule('${worklet.url}');
}
`;
    });

    return script;
  }
}

// Advanced CSS feature detection
export function detectAdvancedCSSSupport(): AdvancedCSSSupport {
  if (typeof window === 'undefined') {
    return {
      containerQueries: false,
      cssLayers: false,
      logicalProperties: false,
      colorFunctions: false,
      customProperties: false,
      anchorPositioning: false,
      viewTransitions: false,
      cssNesting: false,
      houdiniPaint: false,
      houdiniAnimation: false,
      houdiniLayout: false
    };
  }

  return {
    containerQueries: CSS.supports('container-type', 'inline-size'),
    cssLayers: CSS.supports('@supports', '@layer'),
    logicalProperties: CSS.supports('margin-inline-start', '1rem'),
    colorFunctions: CSS.supports('color', 'oklch(0.7 0.15 200)'),
    customProperties: CSS.supports('--test', 'value'),
    anchorPositioning: CSS.supports('anchor-name', '--test'),
    viewTransitions: 'startViewTransition' in document,
    cssNesting: CSS.supports('selector(&)', '&:hover'),
    houdiniPaint: 'paintWorklet' in CSS,
    houdiniAnimation: 'animationWorklet' in CSS,
    houdiniLayout: 'layoutWorklet' in CSS
  };
}

// Utility functions for advanced CSS features
export function createAnchorPosition(anchorName: string, area: string): AnchorPositioningTokens['positions'][string] {
  return {
    anchor: anchorName,
    positionAnchor: anchorName,
    insetArea: area,
    fallbackStrategy: 'flip'
  };
}

export function createViewTransition(name: string, duration: string = '0.3s'): ViewTransitionTokens['transitions'][string] {
  return {
    duration,
    viewTransitionName: name,
    easing: 'ease-in-out'
  };
}

export function createNestedRule(selector: string, nested: Record<string, string | Record<string, string>>): CSSNestingTokens['rules'][string] {
  return {
    selector,
    nested
  };
}

export function createPaintWorklet(name: string, url: string, fallbackBackground?: string): HoudiniWorkletTokens['paintWorklets'][string] {
  return {
    name,
    url,
    fallback: fallbackBackground ? { background: fallbackBackground } : undefined
  };
}
