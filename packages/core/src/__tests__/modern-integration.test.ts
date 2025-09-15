import { describe, it, expect, beforeEach } from 'vitest';
import { ModernCSSIntegrator } from '../modern-integration';
import type { EnhancedTheme, ModernBuildOptions, ModernCSSSupport, PolyfillConfig } from '../types';
import type { ModernCSSFeatures } from '../modern-features';

describe('ModernCSSIntegrator', () => {
  let integrator: ModernCSSIntegrator;
  let mockTheme: EnhancedTheme;
  let mockOptions: ModernBuildOptions;
  let mockModernFeatures: ModernCSSFeatures;
  let mockSupport: ModernCSSSupport;
  let mockPolyfillConfig: PolyfillConfig;

  beforeEach(() => {
    integrator = new ModernCSSIntegrator();

    mockModernFeatures = {
      grid: {
        templates: {
          dashboard: '250px 1fr 200px'
        },
        areas: {
          layout: '"header header" "sidebar main" "footer footer"'
        },
        gaps: {
          sm: '0.5rem',
          lg: '2rem'
        },
        autoFit: {
          cards: 'repeat(auto-fit, minmax(300px, 1fr))'
        },
        autoFill: {
          gallery: 'repeat(auto-fill, minmax(200px, 1fr))'
        }
      },
      containerQueries: {
        containers: {
          card: {
            type: 'inline-size',
            name: 'card'
          }
        },
        queries: {
          cardSmall: {
            condition: '(width < 300px)',
            styles: {
              'flex-direction': 'column'
            }
          }
        }
      },
      layers: {
        order: ['base', 'components'],
        definitions: {
          base: {
            styles: {
              '.demo-section': 'margin-block: 2rem;'
            }
          },
          components: {
            styles: {
              '.card': 'padding: 1rem;'
            }
          }
        }
      },
      logicalProperties: {
        inlineSize: {
          'container-width': '100%'
        },
        blockSize: {
          'container-height': 'auto'
        },
        insetInline: {
          'center': 'auto'
        },
        insetBlock: {
          'top': '0'
        },
        marginInline: {
          'spacing-horizontal': '1rem'
        },
        marginBlock: {
          'spacing-vertical': '2rem'
        },
        paddingInline: {
          'spacing-inline': '1rem'
        },
        paddingBlock: {
          'spacing-block': '2rem'
        }
      },
      colorFunctions: {
        oklch: {
          'primary-base': 'oklch(0.5 0.2 250)',
          'secondary-base': 'oklch(0.6 0.1 50)'
        },
        oklab: {
          'accent': 'oklab(0.7 0.1 0.2)'
        },
        lch: {
          'neutral': 'lch(50% 20 200)'
        },
        lab: {
          'dark': 'lab(20% 5 -10)'
        },
        colorMix: {
          'primary-tint': 'color-mix(in oklch, var(--primary) 80%, white)',
          'primary-shade': 'color-mix(in oklch, var(--primary) 80%, black)'
        }
      },
      customProperties: {
        fallbacks: {
          '--color-primary': '#007bff'
        },
        spaces: {
          'component': '--comp-'
        }
      }
    };

    mockTheme = {
      metadata: {
        name: 'Test Theme',
        version: '1.0.0',
        tenant: 'test-tenant'
      },
      tokens: {
        colors: {
          'primary-500': '#0ea5e9'
        },
        spacing: {
          '4': '1rem'
        },
        modern: mockModernFeatures
      },
      _resolved: true,
      _parentThemes: []
    };

    mockOptions = {
      outputDir: './dist',
      format: 'css',
      modern: true,
      containerQueries: true,
      cssLayers: true,
      logicalProperties: true,
      colorFunctions: true
    };

    mockSupport = {
      containerQueries: true,
      cssLayers: true,
      logicalProperties: true,
      colorFunctions: true,
      customProperties: true
    };

    mockPolyfillConfig = {
      containerQueries: {
        enabled: true
      },
      cssLayers: {
        enabled: true,
        fallbackStrategy: 'cascade'
      },
      logicalProperties: {
        enabled: true,
        generateFallbacks: true
      }
    };
  });

  describe('integrateModernFeatures', () => {
    it('should integrate modern CSS features when enabled', async () => {
      const result = await integrator.integrateModernFeatures(mockTheme, mockOptions);

      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should return empty string when modern features disabled', async () => {
      const optionsWithoutModern = {
        ...mockOptions,
        modern: false
      };

      const result = await integrator.integrateModernFeatures(mockTheme, optionsWithoutModern);

      expect(result).toBe('');
    });

    it('should handle themes without modern tokens', async () => {
      const basicTheme = {
        ...mockTheme,
        tokens: {
          colors: mockTheme.tokens.colors,
          spacing: mockTheme.tokens.spacing
        }
      };

      const result = await integrator.integrateModernFeatures(basicTheme, mockOptions);

      expect(result).toBe('');
    });

    it('should generate container queries when enabled', async () => {
      const optionsWithContainerQueries = {
        ...mockOptions,
        containerQueries: true,
        cssLayers: false,
        logicalProperties: false,
        colorFunctions: false
      };

      const result = await integrator.integrateModernFeatures(mockTheme, optionsWithContainerQueries);

      expect(result).toContain('container-type');
      expect(result).toContain('container-name');
    });

    it('should generate CSS layers when enabled', async () => {
      const optionsWithLayers = {
        ...mockOptions,
        containerQueries: false,
        cssLayers: true,
        logicalProperties: false,
        colorFunctions: false
      };

      const result = await integrator.integrateModernFeatures(mockTheme, optionsWithLayers);

      expect(result).toContain('@layer');
    });
  });

  describe('generateModernCSS', () => {
    it('should generate complete modern CSS from features', () => {
      const result = integrator.generateModernCSS(mockModernFeatures);

      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
      expect(result).toContain(':root');
      expect(result).toContain('--grid-template-dashboard');
      expect(result).toContain('--color-oklch-primary-base');
      expect(result).toContain('@container');
      expect(result).toContain('@layer');
    });

    it('should handle empty modern features', () => {
      const emptyFeatures: ModernCSSFeatures = {
        grid: {
          templates: {},
          areas: {},
          gaps: {},
          autoFit: {},
          autoFill: {}
        },
        containerQueries: {
          containers: {},
          queries: {}
        },
        layers: {
          order: [],
          definitions: {}
        },
        logicalProperties: {
          inlineSize: {},
          blockSize: {},
          insetInline: {},
          insetBlock: {},
          marginInline: {},
          marginBlock: {},
          paddingInline: {},
          paddingBlock: {}
        },
        colorFunctions: {
          oklch: {},
          oklab: {},
          lch: {},
          lab: {},
          colorMix: {}
        },
        customProperties: {
          fallbacks: {},
          spaces: {}
        }
      };

      const result = integrator.generateModernCSS(emptyFeatures);

      expect(result).toBeDefined();
      expect(result).toContain(':root');
    });
  });

  describe('applyFallbacks', () => {
    it('should apply container query fallbacks', () => {
      const css = '@container card (min-width: 400px) { .card { flex-direction: row; } }';
      const unsupportedSupport = { ...mockSupport, containerQueries: false };

      const result = integrator.applyFallbacks(css, unsupportedSupport, mockPolyfillConfig);

      expect(result).toContain('@media');
      expect(result).toContain('min-width: 400px');
    });

    it('should apply logical properties fallbacks', () => {
      const css = '.box { margin-inline-start: 1rem; padding-block: 2rem; }';
      const unsupportedSupport = { ...mockSupport, logicalProperties: false };

      const result = integrator.applyFallbacks(css, unsupportedSupport, mockPolyfillConfig);

      expect(result).toContain('margin-left: 1rem');
      expect(result).toContain('padding-top: 2rem');
      expect(result).toContain('padding-bottom: 2rem');
    });

    it('should apply CSS layers fallbacks with cascade strategy', () => {
      const css = '@layer base { .element { color: blue; } }';
      const unsupportedSupport = { ...mockSupport, cssLayers: false };

      const result = integrator.applyFallbacks(css, unsupportedSupport, mockPolyfillConfig);

      expect(result).not.toContain('@layer');
    });

    it('should preserve CSS when features are supported', () => {
      const css = '.element { color: oklch(0.5 0.2 250); margin-inline: 1rem; }';

      const result = integrator.applyFallbacks(css, mockSupport, mockPolyfillConfig);

      expect(result).toBe(css);
    });
  });

  describe('validateModernFeatures', () => {
    it('should return no errors for valid features', () => {
      const result = integrator.validateModernFeatures(mockModernFeatures);

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(0);
    });

    it('should detect invalid container types', () => {
      const invalidFeatures = {
        ...mockModernFeatures,
        containerQueries: {
          containers: {
            invalid: {
              type: 'invalid-type' as any,
              name: 'test'
            }
          },
          queries: {}
        }
      };

      const result = integrator.validateModernFeatures(invalidFeatures);

      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toContain('Invalid container type');
    });

    it('should detect undefined layers in order', () => {
      const invalidFeatures = {
        ...mockModernFeatures,
        layers: {
          order: ['base', 'undefined-layer'],
          definitions: {
            base: {
              styles: {
                '.test': 'color: red;'
              }
            }
          }
        }
      };

      const result = integrator.validateModernFeatures(invalidFeatures);

      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toContain('declared in order but not defined');
    });

    it('should detect invalid OKLCH color functions', () => {
      const invalidFeatures = {
        ...mockModernFeatures,
        colorFunctions: {
          ...mockModernFeatures.colorFunctions,
          oklch: {
            'invalid-color': 'not-oklch-format'
          }
        }
      };

      const result = integrator.validateModernFeatures(invalidFeatures);

      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toContain('Invalid OKLCH color function');
    });

    it('should detect invalid color-mix functions', () => {
      const invalidFeatures = {
        ...mockModernFeatures,
        colorFunctions: {
          ...mockModernFeatures.colorFunctions,
          colorMix: {
            'invalid-mix': 'not-color-mix-format'
          }
        }
      };

      const result = integrator.validateModernFeatures(invalidFeatures);

      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toContain('Invalid color-mix function');
    });
  });

  describe('getFeatureUsageStats', () => {
    it('should return correct usage statistics', () => {
      const stats = integrator.getFeatureUsageStats(mockModernFeatures);

      expect(stats).toBeDefined();
      expect(typeof stats).toBe('object');
      expect(stats.gridTemplates).toBe(1); // dashboard template
      expect(stats.containerQueries).toBe(1); // cardSmall query
      expect(stats.cssLayers).toBe(2); // base and components
      expect(stats.logicalProperties).toBeGreaterThan(0);
      expect(stats.colorFunctions).toBeGreaterThan(0);
    });

    it('should handle empty features', () => {
      const emptyFeatures: ModernCSSFeatures = {
        grid: { templates: {}, areas: {}, gaps: {}, autoFit: {}, autoFill: {} },
        containerQueries: { containers: {}, queries: {} },
        layers: { order: [], definitions: {} },
        logicalProperties: {
          inlineSize: {}, blockSize: {}, insetInline: {}, insetBlock: {},
          marginInline: {}, marginBlock: {}, paddingInline: {}, paddingBlock: {}
        },
        colorFunctions: { oklch: {}, oklab: {}, lch: {}, lab: {}, colorMix: {} },
        customProperties: { fallbacks: {}, spaces: {} }
      };

      const stats = integrator.getFeatureUsageStats(emptyFeatures);

      expect(stats.gridTemplates).toBe(0);
      expect(stats.containerQueries).toBe(0);
      expect(stats.cssLayers).toBe(0);
      expect(stats.logicalProperties).toBe(0);
      expect(stats.colorFunctions).toBe(0);
    });
  });
});
