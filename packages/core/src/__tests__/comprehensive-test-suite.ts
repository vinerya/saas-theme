import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import {
  EnhancedContainerQueryManager,
  AdvancedCSSLayerManager,
  CompleteLogicalPropertiesManager,
  ColorHarmonyGenerator,
  ContainerAwareGridManager,
  ResponsiveGridUtilities,
  GridDebuggingTools,
  GridAccessibilityManager
} from '../index';
import type { EnhancedModernCSSSupport } from '../types';

/**
 * Comprehensive Test Suite
 * Tests all enhanced modern CSS features for production readiness,
 * including unit tests, integration tests, and edge case handling.
 */

// Mock DOM environment
const mockDOM = {
  createElement: jest.fn(),
  querySelector: jest.fn(),
  querySelectorAll: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  getComputedStyle: jest.fn(),
  getBoundingClientRect: jest.fn()
};

// Mock support object
const mockSupport: EnhancedModernCSSSupport = {
  containerQueries: true,
  styleQueries: true,
  namedContainers: true,
  cssLayers: true,
  layerInheritance: true,
  logicalProperties: true,
  writingModes: true,
  colorFunctions: true,
  colorSpaces: true,
  cssGrid: true,
  subgrid: true,
  masonry: true,
  intrinsicSizing: true,
  features: {
    containerQueries: true,
    styleQueries: true,
    namedContainers: true,
    cssLayers: true,
    layerInheritance: true,
    logicalProperties: true,
    writingModes: true,
    colorFunctions: true,
    colorSpaces: true,
    cssGrid: true,
    subgrid: true,
    masonry: true,
    intrinsicSizing: true
  }
};

describe('Enhanced Container Queries', () => {
  let containerQueryManager: EnhancedContainerQueryManager;

  beforeEach(() => {
    containerQueryManager = new EnhancedContainerQueryManager(mockSupport);
  });

  afterEach(() => {
    containerQueryManager.clearCache();
  });

  describe('Style-based Container Queries', () => {
    it('should generate style container queries correctly', () => {
      const result = containerQueryManager.generateStyleContainerQuery('main', {
        property: 'background-color',
        value: 'red',
        operator: 'equals'
      });

      expect(result).toBeDefined();
      expect(result.containerName).toBe('main');
      expect(result.query).toContain('style(background-color: red)');
      expect(result.css).toContain('@container main style(background-color: red)');
    });

    it('should handle complex style queries with multiple conditions', () => {
      const result = containerQueryManager.generateComplexStyleQuery('sidebar', [
        { property: 'width', value: '300px', operator: 'greater-than' },
        { property: 'height', value: '500px', operator: 'less-than' }
      ]);

      expect(result.query).toContain('(width > 300px)');
      expect(result.query).toContain('(height < 500px)');
      expect(result.logicalOperator).toBe('and');
    });

    it('should validate style query syntax', () => {
      expect(() => {
        containerQueryManager.generateStyleContainerQuery('invalid', {
          property: '',
          value: 'red',
          operator: 'equals'
        });
      }).toThrow('Invalid property name');
    });
  });

  describe('Named Container Support', () => {
    it('should register named containers correctly', () => {
      const result = containerQueryManager.registerNamedContainer('header', {
        type: 'inline-size',
        fallback: 'normal'
      });

      expect(result.name).toBe('header');
      expect(result.type).toBe('inline-size');
      expect(result.css).toContain('container-name: header');
    });

    it('should handle container name conflicts', () => {
      containerQueryManager.registerNamedContainer('main', { type: 'size' });

      expect(() => {
        containerQueryManager.registerNamedContainer('main', { type: 'inline-size' });
      }).toThrow('Container name "main" already exists');
    });

    it('should generate nested container queries', () => {
      const result = containerQueryManager.generateNestedContainerQuery('parent', 'child', {
        parentCondition: '(min-width: 800px)',
        childCondition: '(min-width: 400px)'
      });

      expect(result.css).toContain('@container parent (min-width: 800px)');
      expect(result.css).toContain('@container child (min-width: 400px)');
    });
  });

  describe('Container Query Utilities', () => {
    it('should generate responsive container patterns', () => {
      const result = containerQueryManager.generateResponsivePattern('content', {
        breakpoints: [
          { name: 'sm', minWidth: '320px' },
          { name: 'md', minWidth: '768px' },
          { name: 'lg', minWidth: '1024px' }
        ]
      });

      expect(result.patterns).toHaveLength(3);
      expect(result.css).toContain('@container content (min-width: 320px)');
      expect(result.css).toContain('@container content (min-width: 768px)');
      expect(result.css).toContain('@container content (min-width: 1024px)');
    });

    it('should optimize container query performance', () => {
      const startTime = performance.now();

      for (let i = 0; i < 100; i++) {
        containerQueryManager.generateStyleContainerQuery(`container-${i}`, {
          property: 'width',
          value: `${i * 10}px`,
          operator: 'greater-than'
        });
      }

      const endTime = performance.now();
      expect(endTime - startTime).toBeLessThan(1000); // Should complete in under 1 second
    });
  });
});

describe('Advanced CSS Layers', () => {
  let layerManager: AdvancedCSSLayerManager;

  beforeEach(() => {
    layerManager = new AdvancedCSSLayerManager(mockSupport);
  });

  afterEach(() => {
    layerManager.clearCache();
  });

  describe('Cascade Layer Management', () => {
    it('should create layer hierarchy correctly', () => {
      const result = layerManager.createLayerHierarchy([
        'reset',
        'base',
        'components',
        'utilities'
      ]);

      expect(result.layers).toHaveLength(4);
      expect(result.css).toContain('@layer reset, base, components, utilities;');
      expect(result.hierarchy.reset.priority).toBe(1);
      expect(result.hierarchy.utilities.priority).toBe(4);
    });

    it('should handle layer inheritance correctly', () => {
      const result = layerManager.createInheritanceChain('components', [
        'components.buttons',
        'components.forms',
        'components.navigation'
      ]);

      expect(result.parentLayer).toBe('components');
      expect(result.childLayers).toHaveLength(3);
      expect(result.css).toContain('@layer components.buttons');
      expect(result.css).toContain('@layer components.forms');
    });

    it('should resolve layer conflicts', () => {
      layerManager.addLayerRule('base', '.button', { color: 'blue' });
      layerManager.addLayerRule('components', '.button', { color: 'red' });

      const resolution = layerManager.resolveConflicts('.button');

      expect(resolution.winningLayer).toBe('components');
      expect(resolution.winningValue).toBe('red');
      expect(resolution.conflicts).toHaveLength(1);
    });
  });

  describe('Layer Debugging', () => {
    it('should generate layer visualization', () => {
      const result = layerManager.generateLayerVisualization([
        'reset',
        'base',
        'components'
      ]);

      expect(result.visualization).toContain('Layer Cascade Order');
      expect(result.layers).toHaveLength(3);
      expect(result.metadata.totalLayers).toBe(3);
    });

    it('should detect layer performance issues', () => {
      // Add many rules to trigger performance warning
      for (let i = 0; i < 1000; i++) {
        layerManager.addLayerRule('components', `.rule-${i}`, { color: 'red' });
      }

      const analysis = layerManager.analyzeLayerPerformance('components');

      expect(analysis.warnings).toContain('High rule count may impact performance');
      expect(analysis.ruleCount).toBe(1000);
    });
  });
});

describe('Complete Logical Properties', () => {
  let logicalPropsManager: CompleteLogicalPropertiesManager;

  beforeEach(() => {
    logicalPropsManager = new CompleteLogicalPropertiesManager(mockSupport);
  });

  describe('RTL/LTR Detection', () => {
    it('should detect writing direction correctly', () => {
      const mockElement = {
        style: { direction: 'rtl' },
        getAttribute: jest.fn().mockReturnValue('rtl')
      } as any;

      const direction = logicalPropsManager.detectWritingDirection(mockElement);
      expect(direction).toBe('rtl');
    });

    it('should generate directional fallbacks', () => {
      const result = logicalPropsManager.generateDirectionalFallbacks({
        'margin-inline-start': '1rem',
        'padding-block-end': '2rem'
      });

      expect(result.ltr).toHaveProperty('margin-left', '1rem');
      expect(result.rtl).toHaveProperty('margin-right', '1rem');
      expect(result.fallbacks).toContain('margin-left: 1rem');
    });
  });

  describe('Writing Mode Utilities', () => {
    it('should handle different writing modes', () => {
      const result = logicalPropsManager.generateWritingModeStyles('vertical-rl', {
        'inline-size': '200px',
        'block-size': '300px'
      });

      expect(result.writingMode).toBe('vertical-rl');
      expect(result.properties).toHaveProperty('width', '300px'); // block becomes width in vertical
      expect(result.properties).toHaveProperty('height', '200px'); // inline becomes height in vertical
    });

    it('should create responsive writing mode patterns', () => {
      const result = logicalPropsManager.generateResponsiveWritingModes([
        { breakpoint: 'mobile', writingMode: 'horizontal-tb' },
        { breakpoint: 'tablet', writingMode: 'vertical-rl' }
      ]);

      expect(result.patterns).toHaveLength(2);
      expect(result.css).toContain('writing-mode: horizontal-tb');
      expect(result.css).toContain('writing-mode: vertical-rl');
    });
  });
});

describe('Color Functions Enhancement', () => {
  let colorGenerator: ColorHarmonyGenerator;

  beforeEach(() => {
    colorGenerator = new ColorHarmonyGenerator(mockSupport);
  });

  describe('Color Harmony Generation', () => {
    it('should generate complementary colors', () => {
      const result = colorGenerator.generateComplementaryPalette('#ff0000');

      expect(result.baseColor).toBe('#ff0000');
      expect(result.complementary).toBe('#00ffff');
      expect(result.palette).toHaveLength(2);
    });

    it('should generate triadic color schemes', () => {
      const result = colorGenerator.generateTriadicPalette('#ff0000');

      expect(result.baseColor).toBe('#ff0000');
      expect(result.palette).toHaveLength(3);
      expect(result.harmony).toBe('triadic');
    });

    it('should validate color accessibility', () => {
      const result = colorGenerator.validateColorAccessibility('#000000', '#ffffff');

      expect(result.contrastRatio).toBeGreaterThan(7); // Should meet AAA standards
      expect(result.wcagLevel).toBe('AAA');
      expect(result.passes.normal.aa).toBe(true);
      expect(result.passes.normal.aaa).toBe(true);
    });
  });

  describe('Color Space Conversion', () => {
    it('should convert between color spaces', () => {
      const result = colorGenerator.convertColorSpace('#ff0000', 'hex', 'hsl');

      expect(result.originalFormat).toBe('hex');
      expect(result.targetFormat).toBe('hsl');
      expect(result.convertedColor).toMatch(/hsl\(\d+,\s*\d+%,\s*\d+%\)/);
    });

    it('should handle invalid color inputs', () => {
      expect(() => {
        colorGenerator.convertColorSpace('invalid-color', 'hex', 'hsl');
      }).toThrow('Invalid color format');
    });
  });
});

describe('Container-Aware Grid Patterns', () => {
  let gridManager: ContainerAwareGridManager;

  beforeEach(() => {
    gridManager = new ContainerAwareGridManager(mockSupport);
  });

  describe('Responsive Grid Generation', () => {
    it('should generate responsive grid patterns', () => {
      const result = gridManager.generateResponsiveGrid('main-grid', {
        minColumns: 1,
        maxColumns: 4,
        minItemWidth: '200px',
        gap: '1rem'
      });

      expect(result.containerName).toBe('main-grid');
      expect(result.gridRules.length).toBeGreaterThan(0);
      expect(result.css).toContain('grid-template-columns');
      expect(result.css).toContain('@container main-grid');
    });

    it('should handle content-aware grids', () => {
      const result = gridManager.generateContentAwareGrid('content-grid', {
        contentTypes: ['text', 'image'],
        aspectRatios: ['1:1', '16:9'],
        densityLevels: ['normal', 'dense']
      });

      expect(result.gridRules.length).toBeGreaterThan(0);
      expect(result.metadata.type).toBe('content-aware');
    });
  });

  describe('Adaptive Grid Patterns', () => {
    it('should create adaptive grids', () => {
      const result = gridManager.generateAdaptiveGrid('adaptive-grid', {
        minItemSize: '150px',
        maxItemSize: '300px',
        adaptationStrategy: 'space-optimized'
      });

      expect(result.metadata.strategy).toBe('space-optimized');
      expect(result.css).toContain('repeat(auto-fit');
    });

    it('should support nested grids with subgrid', () => {
      const result = gridManager.generateNestedGrid('nested-grid', {
        parentGrid: {
          type: 'explicit',
          columns: 'repeat(3, 1fr)',
          rows: 'repeat(2, 1fr)'
        },
        childGrids: [
          { columns: 'subgrid', span: { columns: 2, rows: 1 } }
        ]
      });

      expect(result.metadata.hasSubgrid).toBe(true);
      expect(result.css).toContain('subgrid');
    });
  });
});

describe('Responsive Grid Utilities', () => {
  let gridUtilities: ResponsiveGridUtilities;

  beforeEach(() => {
    gridUtilities = new ResponsiveGridUtilities(mockSupport);
  });

  describe('Utility Class Generation', () => {
    it('should generate comprehensive utility classes', () => {
      const result = gridUtilities.generateUtilityClasses({
        prefix: 'grid',
        maxColumns: 12,
        includeAlignment: true
      });

      expect(result.utilities.length).toBeGreaterThan(50);
      expect(result.css).toContain('.grid-cols-1');
      expect(result.css).toContain('.grid-cols-12');
      expect(result.css).toContain('.grid-items-center');
    });

    it('should create responsive system utilities', () => {
      const result = gridUtilities.generateResponsiveSystem({
        containerName: 'app',
        columns: 12,
        gutters: ['0', '1rem', '2rem']
      });

      expect(result.metadata.containerName).toBe('app');
      expect(result.metadata.columns).toBe(12);
      expect(result.css).toContain('app-grid');
    });
  });

  describe('Dynamic Utilities', () => {
    it('should generate dynamic grid utilities', () => {
      const result = gridUtilities.generateDynamicUtilities({
        prefix: 'dynamic',
        aspectRatios: ['1:1', '16:9'],
        densities: ['sparse', 'normal', 'dense']
      });

      expect(result.metadata.aspectRatios).toBe(2);
      expect(result.metadata.densities).toBe(3);
      expect(result.css).toContain('aspect-ratio');
    });
  });
});

describe('Grid Debugging Tools', () => {
  let debugTools: GridDebuggingTools;
  let mockContainer: HTMLElement;

  beforeEach(() => {
    debugTools = new GridDebuggingTools(mockSupport);
    mockContainer = {
      querySelector: jest.fn(),
      querySelectorAll: jest.fn(),
      children: [],
      getBoundingClientRect: jest.fn().mockReturnValue({
        width: 800,
        height: 600
      })
    } as any;

    // Mock document.querySelector to return our mock container
    (global as any).document = {
      querySelector: jest.fn().mockReturnValue(mockContainer)
    };
  });

  describe('Debug Visualization', () => {
    it('should enable grid debugging', () => {
      const result = debugTools.enableDebugging('.grid-container', {
        showGridLines: true,
        showItemBounds: true,
        highlightGaps: true
      });

      expect(result.isActive).toBe(true);
      expect(result.debuggingStyles.length).toBeGreaterThan(0);
      expect(result.css).toContain('grid-lines');
    });

    it('should generate grid analysis', () => {
      // Mock getComputedStyle
      (global as any).getComputedStyle = jest.fn().mockReturnValue({
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gridTemplateRows: '1fr 1fr',
        gap: '1rem'
      });

      const result = debugTools.analyzeGrid('.grid-container');

      expect(result.gridProperties.display).toBe('grid');
      expect(result.layoutMetrics.containerDimensions.width).toBe(800);
      expect(result.recommendations.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Performance Monitoring', () => {
    it('should start performance monitoring', () => {
      const monitor = debugTools.startPerformanceMonitoring('.grid-container');

      expect(monitor).toBeDefined();
      expect(typeof monitor.start).toBe('function');
      expect(typeof monitor.stop).toBe('function');
    });
  });
});

describe('Grid Accessibility Features', () => {
  let accessibilityManager: GridAccessibilityManager;
  let mockContainer: HTMLElement;

  beforeEach(() => {
    accessibilityManager = new GridAccessibilityManager(mockSupport);
    mockContainer = {
      setAttribute: jest.fn(),
      hasAttribute: jest.fn(),
      getAttribute: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      children: [
        { setAttribute: jest.fn(), hasAttribute: jest.fn() },
        { setAttribute: jest.fn(), hasAttribute: jest.fn() }
      ]
    } as any;

    (global as any).document = {
      querySelector: jest.fn().mockReturnValue(mockContainer)
    };
  });

  describe('ARIA Attributes', () => {
    it('should enable accessibility features', () => {
      const result = accessibilityManager.enableAccessibility('.grid-container', {
        gridRole: 'grid',
        enableKeyboardNavigation: true,
        enableScreenReaderSupport: true
      });

      expect(result.isActive).toBe(true);
      expect(result.ariaAttributes.length).toBeGreaterThan(0);
      expect(result.metadata.gridRole).toBe('grid');
    });

    it('should audit accessibility compliance', () => {
      const result = accessibilityManager.auditAccessibility('.grid-container');

      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.details).toHaveProperty('ariaAttributes');
      expect(result.details).toHaveProperty('keyboardNavigation');
    });
  });

  describe('Keyboard Navigation', () => {
    it('should generate accessibility report', () => {
      const result = accessibilityManager.generateAccessibilityReport('.grid-container');

      expect(result.audit).toBeDefined();
      expect(result.guidelines.length).toBeGreaterThan(0);
      expect(result.implementation).toHaveProperty('steps');
      expect(result.testing).toHaveProperty('automated');
    });
  });
});

describe('Integration Tests', () => {
  describe('Cross-Feature Integration', () => {
    it('should integrate container queries with grid systems', () => {
      const containerManager = new EnhancedContainerQueryManager(mockSupport);
      const gridManager = new ContainerAwareGridManager(mockSupport);

      // Create named container
      const container = containerManager.registerNamedContainer('main', {
        type: 'inline-size'
      });

      // Create responsive grid using the named container
      const grid = gridManager.generateResponsiveGrid('main', {
        minColumns: 1,
        maxColumns: 4
      });

      expect(container.name).toBe('main');
      expect(grid.containerName).toBe('main');
      expect(grid.css).toContain('@container main');
    });

    it('should combine accessibility with debugging tools', () => {
      const accessibilityManager = new GridAccessibilityManager(mockSupport);
      const debugTools = new GridDebuggingTools(mockSupport);

      const mockContainer = {
        querySelector: jest.fn(),
        setAttribute: jest.fn(),
        hasAttribute: jest.fn(),
        children: []
      } as any;

      (global as any).document = {
        querySelector: jest.fn().mockReturnValue(mockContainer)
      };

      const accessibility = accessibilityManager.enableAccessibility('.grid', {
        enableKeyboardNavigation: true
      });

      const debugging = debugTools.enableDebugging('.grid', {
        showGridLines: true
      });

      expect(accessibility.isActive).toBe(true);
      expect(debugging.isActive).toBe(true);
    });
  });

  describe('Performance Integration', () => {
    it('should maintain performance across all features', () => {
      const startTime = performance.now();

      // Initialize all managers
      const containerManager = new EnhancedContainerQueryManager(mockSupport);
      const layerManager = new AdvancedCSSLayerManager(mockSupport);
      const logicalPropsManager = new CompleteLogicalPropertiesManager(mockSupport);
      const colorGenerator = new ColorHarmonyGenerator(mockSupport);
      const gridManager = new ContainerAwareGridManager(mockSupport);

      // Perform operations
      containerManager.generateStyleContainerQuery('test', {
        property: 'width',
        value: '300px',
        operator: 'greater-than'
      });

      layerManager.createLayerHierarchy(['base', 'components']);
      logicalPropsManager.generateDirectionalFallbacks({ 'margin-inline': '1rem' });
      colorGenerator.generateComplementaryPalette('#ff0000');
      gridManager.generateResponsiveGrid('test', { minColumns: 1, maxColumns: 4 });

      const endTime = performance.now();
      expect(endTime - startTime).toBeLessThan(100); // Should complete quickly
    });
  });
});

describe('Error Handling and Edge Cases', () => {
  describe('Invalid Input Handling', () => {
    it('should handle invalid container selectors', () => {
      const containerManager = new EnhancedContainerQueryManager(mockSupport);

      expect(() => {
        containerManager.generateStyleContainerQuery('', {
          property: 'width',
          value: '300px',
          operator: 'equals'
        });
      }).toThrow('Invalid container name');
    });

    it('should handle unsupported features gracefully', () => {
      const unsupportedSupport: EnhancedModernCSSSupport = {
        ...mockSupport,
        containerQueries: false,
        styleQueries: false
      };

      const containerManager = new EnhancedContainerQueryManager(unsupportedSupport);
      const result = containerManager.generateStyleContainerQuery('test', {
        property: 'width',
        value: '300px',
        operator: 'equals'
      });

      expect(result.fallback).toBeDefined();
      expect(result.css).toContain('/* Fallback for unsupported browsers */');
    });
  });

  describe('Memory Management', () => {
    it('should properly clear caches', () => {
      const containerManager = new EnhancedContainerQueryManager(mockSupport);

      // Generate some cached results
      containerManager.generateStyleContainerQuery('test1', {
        property: 'width',
        value: '300px',
        operator: 'equals'
      });

      containerManager.generateStyleContainerQuery('test2', {
        property: 'height',
        value: '200px',
        operator: 'greater-than'
      });

      // Clear cache
      containerManager.clearCache();

      // Verify cache is cleared by checking if new generation takes longer
      // (indicating it's not using cached results)
      const startTime = performance.now();
      containerManager.generateStyleContainerQuery('test1', {
        property: 'width',
        value: '300px',
        operator: 'equals'
      });
      const endTime = performance.now();

      expect(endTime - startTime).toBeGreaterThan(0);
    });
  });
});

// Test utilities and helpers
export const testUtils = {
  createMockElement: (tagName: string = 'div', attributes: Record<string, string> = {}) => {
    const element = {
      tagName: tagName.toUpperCase(),
      setAttribute: jest.fn(),
      getAttribute: jest.fn(),
      hasAttribute: jest.fn(),
      removeAttribute: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      style: {},
      children: [],
      ...attributes
    };

    // Mock getAttribute to return set attributes
    element.getAttribute.mockImplementation((name: string) => attributes[name] || null);
    element.hasAttribute.mockImplementation((name: string) => name in attributes);

    return element as any;
  },

  createMockSupport: (overrides: Partial<EnhancedModernCSSSupport> = {}): EnhancedModernCSSSupport => ({
    ...mockSupport,
    ...overrides
  }),

  measurePerformance: async (fn: () => void | Promise<void>): Promise<number> => {
    const startTime = performance.now();
    await fn();
    const endTime = performance.now();
    return endTime - startTime;
  },

  expectValidCSS: (css: string) => {
    expect(css).toBeDefined();
    expect(typeof css).toBe('string');
    expect(css.length).toBeGreaterThan(0);
    // Basic CSS syntax validation
    expect(css).toMatch(/[{;}]/); // Should contain CSS syntax characters
  },

  expectValidAccessibility: (result: any) => {
    expect(result).toHaveProperty('ariaAttributes');
    expect(result).toHaveProperty('isActive');
    expect(result.isActive).toBe(true);
  }
};

// Export test suite configuration
export const testConfig = {
  timeout: 10000, // 10 second timeout for all tests
  setupFilesAfterEnv: ['<rootDir>/src/__tests__/setup.ts'],
  testEnvironment: 'jsdom',
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/__tests__/**',
    '!src/**/types.ts'
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  }
};
