import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { performance } from 'perf_hooks';

/**
 * Performance Benchmarks
 * Comprehensive performance testing for all modern CSS features
 * to ensure optimal performance in production environments.
 */

// Performance test configuration
const PERFORMANCE_CONFIG = {
  iterations: 1000,
  warmupIterations: 100,
  timeoutMs: 30000,
  memoryThresholdMB: 100,
  performanceTargets: {
    containerQueries: {
      generation: 10, // ms per operation
      parsing: 5,
      caching: 1
    },
    cssLayers: {
      creation: 15,
      resolution: 8,
      inheritance: 12
    },
    logicalProperties: {
      conversion: 5,
      fallbackGeneration: 10,
      directionDetection: 3
    },
    colorFunctions: {
      harmonyGeneration: 20,
      spaceConversion: 8,
      accessibilityValidation: 15
    },
    gridSystems: {
      patternGeneration: 25,
      utilityCreation: 30,
      responsiveGeneration: 35
    }
  }
};

// Mock implementations for testing
const mockSupport = {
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

// Performance measurement utilities
class PerformanceBenchmark {
  private results: BenchmarkResult[] = [];
  private memoryBaseline: number = 0;

  constructor() {
    this.memoryBaseline = this.getMemoryUsage();
  }

  async measureOperation<T>(
    name: string,
    operation: () => T | Promise<T>,
    iterations: number = PERFORMANCE_CONFIG.iterations
  ): Promise<BenchmarkResult> {
    // Warmup
    for (let i = 0; i < PERFORMANCE_CONFIG.warmupIterations; i++) {
      await operation();
    }

    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }

    const startMemory = this.getMemoryUsage();
    const times: number[] = [];

    // Measure iterations
    for (let i = 0; i < iterations; i++) {
      const start = performance.now();
      await operation();
      const end = performance.now();
      times.push(end - start);
    }

    const endMemory = this.getMemoryUsage();

    const result: BenchmarkResult = {
      name,
      iterations,
      totalTime: times.reduce((sum, time) => sum + time, 0),
      averageTime: times.reduce((sum, time) => sum + time, 0) / times.length,
      minTime: Math.min(...times),
      maxTime: Math.max(...times),
      medianTime: this.calculateMedian(times),
      standardDeviation: this.calculateStandardDeviation(times),
      memoryUsed: endMemory - startMemory,
      memoryLeakDetected: endMemory > startMemory + PERFORMANCE_CONFIG.memoryThresholdMB,
      timestamp: Date.now()
    };

    this.results.push(result);
    return result;
  }

  async measureMemoryUsage<T>(
    name: string,
    operation: () => T | Promise<T>
  ): Promise<MemoryBenchmarkResult> {
    // Force garbage collection
    if (global.gc) {
      global.gc();
    }

    const initialMemory = this.getMemoryUsage();

    // Execute operation multiple times to detect leaks
    const memorySnapshots: number[] = [];

    for (let i = 0; i < 100; i++) {
      await operation();

      if (i % 10 === 0) {
        if (global.gc) {
          global.gc();
        }
        memorySnapshots.push(this.getMemoryUsage());
      }
    }

    const finalMemory = this.getMemoryUsage();

    return {
      name,
      initialMemory,
      finalMemory,
      memoryGrowth: finalMemory - initialMemory,
      memorySnapshots,
      hasMemoryLeak: this.detectMemoryLeak(memorySnapshots),
      timestamp: Date.now()
    };
  }

  getResults(): BenchmarkResult[] {
    return [...this.results];
  }

  generateReport(): PerformanceReport {
    const report: PerformanceReport = {
      summary: {
        totalTests: this.results.length,
        passedTests: this.results.filter(r => r.averageTime < 100).length,
        failedTests: this.results.filter(r => r.averageTime >= 100).length,
        averagePerformance: this.results.reduce((sum, r) => sum + r.averageTime, 0) / this.results.length,
        memoryLeaks: this.results.filter(r => r.memoryLeakDetected).length
      },
      results: this.results,
      recommendations: this.generateRecommendations(),
      timestamp: Date.now()
    };

    return report;
  }

  private getMemoryUsage(): number {
    if (typeof process !== 'undefined' && process.memoryUsage) {
      return process.memoryUsage().heapUsed / 1024 / 1024; // MB
    }
    return 0;
  }

  private calculateMedian(numbers: number[]): number {
    const sorted = [...numbers].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
      return (sorted[middle - 1] + sorted[middle]) / 2;
    }

    return sorted[middle];
  }

  private calculateStandardDeviation(numbers: number[]): number {
    const mean = numbers.reduce((sum, num) => sum + num, 0) / numbers.length;
    const squaredDifferences = numbers.map(num => Math.pow(num - mean, 2));
    const variance = squaredDifferences.reduce((sum, diff) => sum + diff, 0) / numbers.length;
    return Math.sqrt(variance);
  }

  private detectMemoryLeak(snapshots: number[]): boolean {
    if (snapshots.length < 3) return false;

    // Check if memory consistently grows
    let growthCount = 0;
    for (let i = 1; i < snapshots.length; i++) {
      if (snapshots[i] > snapshots[i - 1]) {
        growthCount++;
      }
    }

    return growthCount > snapshots.length * 0.7; // 70% growth indicates leak
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];

    const slowOperations = this.results.filter(r => r.averageTime > 50);
    if (slowOperations.length > 0) {
      recommendations.push(`Optimize slow operations: ${slowOperations.map(r => r.name).join(', ')}`);
    }

    const memoryLeaks = this.results.filter(r => r.memoryLeakDetected);
    if (memoryLeaks.length > 0) {
      recommendations.push(`Fix memory leaks in: ${memoryLeaks.map(r => r.name).join(', ')}`);
    }

    const highVariance = this.results.filter(r => r.standardDeviation > r.averageTime * 0.5);
    if (highVariance.length > 0) {
      recommendations.push(`Reduce performance variance in: ${highVariance.map(r => r.name).join(', ')}`);
    }

    return recommendations;
  }
}

// Mock classes for testing (simplified versions)
class MockContainerQueryManager {
  private cache = new Map();

  generateStyleContainerQuery(name: string, options: any) {
    const cacheKey = `${name}-${JSON.stringify(options)}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    // Simulate processing time
    const result = {
      containerName: name,
      query: `style(${options.property}: ${options.value})`,
      css: `@container ${name} style(${options.property}: ${options.value}) { .target { display: block; } }`
    };

    this.cache.set(cacheKey, result);
    return result;
  }

  clearCache() {
    this.cache.clear();
  }
}

class MockCSSLayerManager {
  private layers = new Map();

  createLayerHierarchy(layerNames: string[]) {
    const hierarchy: any = {};
    layerNames.forEach((name, index) => {
      hierarchy[name] = { priority: index + 1 };
    });

    return {
      layers: layerNames.map(name => ({ name, priority: hierarchy[name].priority })),
      hierarchy,
      css: `@layer ${layerNames.join(', ')};`
    };
  }

  addLayerRule(layer: string, selector: string, properties: any) {
    if (!this.layers.has(layer)) {
      this.layers.set(layer, new Map());
    }
    this.layers.get(layer).set(selector, properties);
  }

  resolveConflicts(selector: string) {
    const conflicts: any[] = [];
    let winningLayer = '';
    let winningValue = '';

    for (const [layer, rules] of this.layers) {
      if (rules.has(selector)) {
        conflicts.push({ layer, properties: rules.get(selector) });
        winningLayer = layer;
        winningValue = Object.values(rules.get(selector))[0] as string;
      }
    }

    return { winningLayer, winningValue, conflicts };
  }
}

class MockLogicalPropertiesManager {
  generateDirectionalFallbacks(properties: Record<string, string>) {
    const ltr: Record<string, string> = {};
    const rtl: Record<string, string> = {};
    const fallbacks: string[] = [];

    for (const [prop, value] of Object.entries(properties)) {
      if (prop.includes('inline-start')) {
        ltr[prop.replace('inline-start', 'left')] = value;
        rtl[prop.replace('inline-start', 'right')] = value;
        fallbacks.push(`${prop.replace('inline-start', 'left')}: ${value}`);
      }
    }

    return { ltr, rtl, fallbacks };
  }

  detectWritingDirection(element: any) {
    return element.style?.direction || 'ltr';
  }
}

class MockColorHarmonyGenerator {
  generateComplementaryPalette(baseColor: string) {
    // Simulate color calculation
    const complementary = this.calculateComplementary(baseColor);
    return {
      baseColor,
      complementary,
      palette: [baseColor, complementary]
    };
  }

  generateTriadicPalette(baseColor: string) {
    const triadic1 = this.rotateHue(baseColor, 120);
    const triadic2 = this.rotateHue(baseColor, 240);

    return {
      baseColor,
      palette: [baseColor, triadic1, triadic2],
      harmony: 'triadic'
    };
  }

  validateColorAccessibility(foreground: string, background: string) {
    // Simplified contrast calculation
    const contrastRatio = 4.5; // Mock value

    return {
      contrastRatio,
      wcagLevel: contrastRatio >= 7 ? 'AAA' : contrastRatio >= 4.5 ? 'AA' : 'Fail',
      passes: {
        normal: { aa: contrastRatio >= 4.5, aaa: contrastRatio >= 7 },
        large: { aa: contrastRatio >= 3, aaa: contrastRatio >= 4.5 }
      }
    };
  }

  private calculateComplementary(color: string): string {
    // Mock complementary color calculation
    return color === '#ff0000' ? '#00ffff' : '#ff0000';
  }

  private rotateHue(color: string, degrees: number): string {
    // Mock hue rotation
    return `hsl(${degrees}, 100%, 50%)`;
  }
}

class MockGridManager {
  generateResponsiveGrid(name: string, options: any) {
    const gridRules = [];

    for (let i = options.minColumns; i <= options.maxColumns; i++) {
      gridRules.push({
        selector: `.grid-${name}`,
        properties: {
          'grid-template-columns': `repeat(${i}, 1fr)`,
          'gap': options.gap || '1rem'
        },
        containerQuery: `@container ${name} (min-width: ${i * 200}px)`
      });
    }

    return {
      containerName: name,
      gridRules,
      css: gridRules.map(rule =>
        `${rule.containerQuery} { ${rule.selector} { grid-template-columns: ${rule.properties['grid-template-columns']}; } }`
      ).join('\n'),
      metadata: { type: 'responsive', generatedAt: Date.now() }
    };
  }

  generateContentAwareGrid(name: string, options: any) {
    const gridRules = [];

    options.contentTypes.forEach((type: string) => {
      options.aspectRatios.forEach((ratio: string) => {
        options.densityLevels.forEach((density: string) => {
          gridRules.push({
            selector: `.grid-${name}-${type}-${ratio.replace(':', 'x')}-${density}`,
            properties: {
              'grid-template-columns': 'repeat(auto-fit, minmax(200px, 1fr))',
              'gap': density === 'dense' ? '0.5rem' : '1rem'
            }
          });
        });
      });
    });

    return {
      containerName: name,
      gridRules,
      css: gridRules.map(rule =>
        `${rule.selector} { grid-template-columns: ${rule.properties['grid-template-columns']}; }`
      ).join('\n'),
      metadata: { type: 'content-aware', generatedAt: Date.now() }
    };
  }
}

// Test suites
describe('Performance Benchmarks', () => {
  let benchmark: PerformanceBenchmark;

  beforeEach(() => {
    benchmark = new PerformanceBenchmark();
  });

  afterEach(() => {
    // Clean up any resources
    if (global.gc) {
      global.gc();
    }
  });

  describe('Container Query Performance', () => {
    let containerManager: MockContainerQueryManager;

    beforeEach(() => {
      containerManager = new MockContainerQueryManager();
    });

    it('should generate style container queries within performance targets', async () => {
      const result = await benchmark.measureOperation(
        'Container Query Generation',
        () => containerManager.generateStyleContainerQuery('test', {
          property: 'width',
          value: '300px',
          operator: 'greater-than'
        }),
        500
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.containerQueries.generation);
      expect(result.memoryLeakDetected).toBe(false);
    });

    it('should handle cache performance efficiently', async () => {
      // Pre-populate cache
      for (let i = 0; i < 100; i++) {
        containerManager.generateStyleContainerQuery(`test-${i}`, {
          property: 'width',
          value: `${i * 10}px`,
          operator: 'equals'
        });
      }

      const result = await benchmark.measureOperation(
        'Container Query Cache Access',
        () => containerManager.generateStyleContainerQuery('test-50', {
          property: 'width',
          value: '500px',
          operator: 'equals'
        }),
        1000
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.containerQueries.caching);
    });

    it('should not leak memory during intensive operations', async () => {
      const memoryResult = await benchmark.measureMemoryUsage(
        'Container Query Memory Usage',
        () => {
          for (let i = 0; i < 10; i++) {
            containerManager.generateStyleContainerQuery(`test-${Math.random()}`, {
              property: 'height',
              value: `${Math.random() * 1000}px`,
              operator: 'greater-than'
            });
          }
          containerManager.clearCache();
        }
      );

      expect(memoryResult.hasMemoryLeak).toBe(false);
      expect(memoryResult.memoryGrowth).toBeLessThan(50); // Less than 50MB growth
    });
  });

  describe('CSS Layers Performance', () => {
    let layerManager: MockCSSLayerManager;

    beforeEach(() => {
      layerManager = new MockCSSLayerManager();
    });

    it('should create layer hierarchies efficiently', async () => {
      const result = await benchmark.measureOperation(
        'Layer Hierarchy Creation',
        () => layerManager.createLayerHierarchy([
          'reset', 'base', 'components', 'utilities', 'overrides'
        ]),
        500
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.cssLayers.creation);
    });

    it('should resolve layer conflicts quickly', async () => {
      // Setup layers with conflicts
      layerManager.addLayerRule('base', '.button', { color: 'blue' });
      layerManager.addLayerRule('components', '.button', { color: 'red' });
      layerManager.addLayerRule('utilities', '.button', { color: 'green' });

      const result = await benchmark.measureOperation(
        'Layer Conflict Resolution',
        () => layerManager.resolveConflicts('.button'),
        1000
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.cssLayers.resolution);
    });

    it('should handle large numbers of layer rules', async () => {
      // Add many rules to test scalability
      for (let i = 0; i < 1000; i++) {
        layerManager.addLayerRule('components', `.rule-${i}`, {
          color: `hsl(${i % 360}, 50%, 50%)`
        });
      }

      const result = await benchmark.measureOperation(
        'Large Layer Rule Set',
        () => layerManager.resolveConflicts('.rule-500'),
        100
      );

      expect(result.averageTime).toBeLessThan(50); // Should still be fast
    });
  });

  describe('Logical Properties Performance', () => {
    let logicalManager: MockLogicalPropertiesManager;

    beforeEach(() => {
      logicalManager = new MockLogicalPropertiesManager();
    });

    it('should generate directional fallbacks efficiently', async () => {
      const result = await benchmark.measureOperation(
        'Directional Fallback Generation',
        () => logicalManager.generateDirectionalFallbacks({
          'margin-inline-start': '1rem',
          'padding-block-end': '2rem',
          'border-inline-start': '1px solid red'
        }),
        1000
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.logicalProperties.fallbackGeneration);
    });

    it('should detect writing direction quickly', async () => {
      const mockElement = { style: { direction: 'rtl' } };

      const result = await benchmark.measureOperation(
        'Writing Direction Detection',
        () => logicalManager.detectWritingDirection(mockElement),
        2000
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.logicalProperties.directionDetection);
    });
  });

  describe('Color Functions Performance', () => {
    let colorGenerator: MockColorHarmonyGenerator;

    beforeEach(() => {
      colorGenerator = new MockColorHarmonyGenerator();
    });

    it('should generate color harmonies within target time', async () => {
      const result = await benchmark.measureOperation(
        'Color Harmony Generation',
        () => colorGenerator.generateComplementaryPalette('#ff0000'),
        500
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.colorFunctions.harmonyGeneration);
    });

    it('should generate triadic palettes efficiently', async () => {
      const result = await benchmark.measureOperation(
        'Triadic Palette Generation',
        () => colorGenerator.generateTriadicPalette('#3366cc'),
        500
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.colorFunctions.harmonyGeneration);
    });

    it('should validate accessibility quickly', async () => {
      const result = await benchmark.measureOperation(
        'Color Accessibility Validation',
        () => colorGenerator.validateColorAccessibility('#000000', '#ffffff'),
        1000
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.colorFunctions.accessibilityValidation);
    });
  });

  describe('Grid Systems Performance', () => {
    let gridManager: MockGridManager;

    beforeEach(() => {
      gridManager = new MockGridManager();
    });

    it('should generate responsive grids within performance targets', async () => {
      const result = await benchmark.measureOperation(
        'Responsive Grid Generation',
        () => gridManager.generateResponsiveGrid('test-grid', {
          minColumns: 1,
          maxColumns: 12,
          minItemWidth: '200px',
          gap: '1rem'
        }),
        200
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.gridSystems.patternGeneration);
    });

    it('should handle content-aware grids efficiently', async () => {
      const result = await benchmark.measureOperation(
        'Content-Aware Grid Generation',
        () => gridManager.generateContentAwareGrid('content-grid', {
          contentTypes: ['text', 'image', 'mixed'],
          aspectRatios: ['1:1', '16:9', '4:3'],
          densityLevels: ['sparse', 'normal', 'dense']
        }),
        100
      );

      expect(result.averageTime).toBeLessThan(PERFORMANCE_CONFIG.performanceTargets.gridSystems.responsiveGeneration);
    });

    it('should scale with complex grid configurations', async () => {
      const result = await benchmark.measureOperation(
        'Complex Grid Configuration',
        () => gridManager.generateContentAwareGrid('complex-grid', {
          contentTypes: ['text', 'image', 'video', 'mixed', 'card'],
          aspectRatios: ['1:1', '16:9', '4:3', '3:2', '21:9'],
          densityLevels: ['sparse', 'normal', 'dense', 'compact']
        }),
        50
      );

      expect(result.averageTime).toBeLessThan(100); // Should handle complexity well
    });
  });

  describe('Integration Performance', () => {
    it('should maintain performance when using multiple features together', async () => {
      const containerManager = new MockContainerQueryManager();
      const layerManager = new MockCSSLayerManager();
      const logicalManager = new MockLogicalPropertiesManager();
      const colorGenerator = new MockColorHarmonyGenerator();
      const gridManager = new MockGridManager();

      const result = await benchmark.measureOperation(
        'Integrated Feature Usage',
        () => {
          // Use all features together
          containerManager.generateStyleContainerQuery('main', {
            property: 'width',
            value: '800px',
            operator: 'greater-than'
          });

          layerManager.createLayerHierarchy(['base', 'components', 'utilities']);

          logicalManager.generateDirectionalFallbacks({
            'margin-inline': '1rem'
          });

          colorGenerator.generateComplementaryPalette('#007bff');

          gridManager.generateResponsiveGrid('main-grid', {
            minColumns: 1,
            maxColumns: 4
          });
        },
        200
      );

      expect(result.averageTime).toBeLessThan(100); // Combined operations should still be fast
    });

    it('should handle concurrent operations efficiently', async () => {
      const operations = Array.from({ length: 10 }, (_, i) =>
        () => {
          const containerManager = new MockContainerQueryManager();
          return containerManager.generateStyleContainerQuery(`container-${i}`, {
            property: 'width',
            value: `${i * 100}px`,
            operator: 'greater-than'
          });
        }
      );

      const result = await benchmark.measureOperation(
        'Concurrent Operations',
        async () => {
          await Promise.all(operations.map(op => op()));
        },
        100
      );

      expect(result.averageTime).toBeLessThan(50); // Concurrent operations should be efficient
    });
  });

  describe('Stress Testing', () => {
    it('should handle high-frequency operations', async () => {
      const containerManager = new MockContainerQueryManager();

      const result = await benchmark.measureOperation(
        'High-Frequency Operations',
        () => {
          for (let i = 0; i < 100; i++) {
            containerManager.generateStyleContainerQuery(`stress-${i}`, {
              property: 'height',
              value: `${i}px`,
              operator: 'equals'
            });
          }
        },
        50
      );

      expect(result.averageTime).toBeLessThan(200); // Should handle burst operations
    });

    it('should maintain performance under memory pressure', async () => {
      const managers = Array.from({ length: 100 }, () => new MockContainerQueryManager());

      const result = await benchmark.measureOperation(
        'Memory Pressure Test',
        () => {
          managers.forEach((manager, index) => {
            manager.generateStyleContainerQuery(`pressure-${index}`, {
              property: 'width',
              value: `${index * 10}px`,
              operator: 'greater-than'
            });
          });
        },
        20
      );

      expect(result.averageTime).toBeLessThan(500); // Should handle memory pressure
    });
  });

  describe('Performance Regression Detection', () => {
    it('should detect performance regressions', async () => {
      const containerManager = new MockContainerQueryManager();

      // Baseline measurement
      const baseline = await benchmark.measureOperation(
        'Baseline Performance',
        () => containerManager.generateStyleContainerQuery('baseline', {
          property: 'width',
          value: '300px',
          operator: 'equals'
        }),
        100
      );

      // Simulate regression (artificially slow operation)
      const regression = await benchmark.measureOperation(
        'Regression Test',
        async () => {
          // Add artificial delay to simulate regression
          await new Promise(resolve => setTimeout(resolve, 1));
          return containerManager.generateStyleContainerQuery('regression', {
            property: 'width',
            value: '300px',
            operator: 'equals'
          });
        },
        100
      );

      // Check for significant performance degradation
      const performanceDegradation = (regression.averageTime - baseline.averageTime) / baseline.averageTime;
      expect(performanceDegradation).toBeLessThan(2.0); // Less than 200% degradation
    });
  });

  describe('Performance Report Generation', () => {
    it('should generate comprehensive performance report', async () => {
      // Run several benchmarks
      await benchmark.measureOperation('Test Operation 1', () => Math.random(), 100);
      await benchmark.measureOperation('Test Operation 2', () => Math.random(), 100);
      await benchmark.measureOperation('Test Operation 3', () => Math.random(), 100);

      const report = benchmark.generateReport();

      expect(report.summary.totalTests).toBe(3);
      expect(report.results).toHaveLength(3);
      expect(report.recommendations).toBeDefined();
      expect(report.timestamp).toBeGreaterThan(0);
    });
  });
});

// Supporting interfaces
interface BenchmarkResult {
  name: string;
  iterations: number;
  totalTime: number;
  averageTime: number;
  minTime: number;
  maxTime: number;
  medianTime: number;
  standardDeviation: number;
  memoryUsed: number;
  memoryLeakDetected: boolean;
  timestamp: number;
}

interface MemoryBenchmarkResult {
  name: string;
  initialMemory: number;
  finalMemory: number;
  memoryGrowth: number;
  memorySnapshots: number[];
  hasMemoryLeak: boolean;
  timestamp: number;
}

interface PerformanceReport {
  summary: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    averagePerformance: number;
    memoryLeaks: number;
  };
  results: BenchmarkResult[];
  recommendations: string[];
  timestamp: number;
}

// Export utilities for use in other test files
export { PerformanceBenchmark, PERFORMANCE_CONFIG };
export type { BenchmarkResult, MemoryBenchmarkResult, PerformanceReport };
