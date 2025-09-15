import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FeatureDetector } from '../feature-detection';
import type { ModernCSSSupport } from '../types';

// Mock CSS.supports for testing
const mockCSSSupports = vi.fn();
global.CSS = {
  supports: mockCSSSupports
} as any;

describe('FeatureDetector', () => {
  let detector: FeatureDetector;

  beforeEach(() => {
    detector = new FeatureDetector();
    vi.clearAllMocks();
  });

  describe('detectSupport', () => {
    it('should detect all modern CSS features when supported', async () => {
      // Mock all features as supported
      mockCSSSupports.mockImplementation((property: string, value?: string) => {
        if (property === 'container-type' && value === 'inline-size') return true;
        if (property === '@supports' && value === '@layer') return true;
        if (property === 'margin-inline-start' && value === '1rem') return true;
        if (property === 'color' && value === 'oklch(0.5 0.2 250)') return true;
        if (property === '--custom-property' && value === 'value') return true;
        return false;
      });

      const support = await detector.detectSupport();

      expect(support).toEqual({
        containerQueries: true,
        cssLayers: true,
        logicalProperties: true,
        colorFunctions: true,
        customProperties: true
      });
    });

    it('should detect no support when features are unsupported', async () => {
      // Mock all features as unsupported
      mockCSSSupports.mockReturnValue(false);

      const support = await detector.detectSupport();

      expect(support).toEqual({
        containerQueries: false,
        cssLayers: false,
        logicalProperties: false,
        colorFunctions: false,
        customProperties: false
      });
    });

    it('should handle mixed support scenarios', async () => {
      // Mock partial support
      mockCSSSupports.mockImplementation((property: string, value?: string) => {
        if (property === 'container-type' && value === 'inline-size') return true;
        if (property === 'margin-inline-start' && value === '1rem') return true;
        return false; // CSS layers, color functions, and custom properties unsupported
      });

      const support = await detector.detectSupport();

      expect(support).toEqual({
        containerQueries: true,
        cssLayers: false,
        logicalProperties: true,
        colorFunctions: false,
        customProperties: false
      });
    });

    it('should handle CSS.supports throwing errors', async () => {
      mockCSSSupports.mockImplementation(() => {
        throw new Error('CSS.supports not available');
      });

      const support = await detector.detectSupport();

      // Should default to false for all features when CSS.supports fails
      expect(support).toEqual({
        containerQueries: false,
        cssLayers: false,
        logicalProperties: false,
        colorFunctions: false,
        customProperties: false
      });
    });
  });

  describe('generateDetectionCSS', () => {
    it('should generate feature detection CSS for all features', () => {
      const css = detector.generateDetectionCSS();

      expect(css).toContain('@supports (container-type: inline-size)');
      expect(css).toContain('@supports (margin-inline-start: 1rem)');
      expect(css).toContain('@supports (color: oklch(0.7 0.15 200))');
      expect(css).toContain('.supports-container-queries');
      expect(css).toContain('.supports-logical-properties');
      expect(css).toContain('.supports-color-functions');
      expect(css).toContain('.supports-custom-properties');
    });

    it('should include CSS comments for documentation', () => {
      const css = detector.generateDetectionCSS();

      expect(css).toContain('Modern CSS Feature Detection');
      expect(css).toContain('CSS Layers detection is more complex');
    });

    it('should generate valid CSS syntax', () => {
      const css = detector.generateDetectionCSS();

      expect(css).not.toContain('undefined');
      expect(css).not.toContain('null');
      expect(css).toMatch(/@supports\s*\([^)]+\)\s*\{/);
    });
  });

  describe('createFeatureQueries', () => {
    it('should wrap CSS with feature queries for supported features', () => {
      const testCSS = '.test { color: red; }';
      const support: Partial<ModernCSSSupport> = {
        containerQueries: true,
        logicalProperties: true,
        colorFunctions: false
      };

      const queries = detector.createFeatureQueries(testCSS, support);

      expect(queries).toContain('@supports (container-type: inline-size)');
      expect(queries).toContain('@supports (margin-inline-start: 1rem)');
      expect(queries).toContain('.test { color: red; }');
      expect(queries).not.toContain('oklch'); // color functions not supported
    });

    it('should handle empty CSS', () => {
      const testCSS = '';
      const support: Partial<ModernCSSSupport> = {
        containerQueries: true
      };

      const queries = detector.createFeatureQueries(testCSS, support);

      expect(queries).toContain('@supports (container-type: inline-size)');
    });

    it('should handle no supported features', () => {
      const testCSS = '.test { color: red; }';
      const support: Partial<ModernCSSSupport> = {};

      const queries = detector.createFeatureQueries(testCSS, support);

      expect(queries).toBe(testCSS);
    });
  });

  describe('supportsCSS', () => {
    it('should check CSS property/value support', () => {
      mockCSSSupports.mockReturnValue(true);

      const isSupported = detector.supportsCSS('container-type', 'inline-size');

      expect(isSupported).toBe(true);
      expect(mockCSSSupports).toHaveBeenCalledWith('container-type', 'inline-size');
    });

    it('should handle CSS.supports errors', () => {
      mockCSSSupports.mockImplementation(() => {
        throw new Error('CSS.supports error');
      });

      const isSupported = detector.supportsCSS('container-type', 'inline-size');

      expect(isSupported).toBe(false);
    });
  });

  describe('getBrowserSupportInfo', () => {
    it('should return browser support information', () => {
      const browserSupport = detector.getBrowserSupportInfo();

      expect(browserSupport).toBeDefined();
      expect(typeof browserSupport).toBe('object');
      expect(browserSupport.userAgent).toBeDefined();
      expect(browserSupport.features).toBeDefined();
      expect(browserSupport.recommendations).toBeDefined();
      expect(Array.isArray(browserSupport.recommendations)).toBe(true);
    });

    it('should include recommendations for unsupported features', () => {
      // Clear cache to ensure fresh detection
      detector.clearCache();
      mockCSSSupports.mockReturnValue(false);

      const browserSupport = detector.getBrowserSupportInfo();

      expect(browserSupport.recommendations.length).toBeGreaterThan(0);
      expect(browserSupport.recommendations.some(rec => rec.includes('container queries'))).toBe(true);
      expect(browserSupport.recommendations.some(rec => rec.includes('CSS Layers'))).toBe(true);
    });
  });

  describe('supportsCSSLayers', () => {
    it('should detect CSS layers support', () => {
      // Mock CSSLayerBlockRule existence
      (global as any).window = {
        CSSLayerBlockRule: function() {}
      };

      const isSupported = detector.supportsCSSLayers();

      expect(isSupported).toBe(true);

      // Clean up
      delete (global as any).window;
    });

    it('should fallback to CSS.supports for layers detection', () => {
      mockCSSSupports.mockImplementation((property: string, value?: string) => {
        return property === '@supports' && value === '@layer';
      });

      const isSupported = detector.supportsCSSLayers();

      expect(isSupported).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should handle missing CSS global gracefully', async () => {
      const originalCSS = global.CSS;
      delete (global as any).CSS;

      const support = await detector.detectSupport();

      expect(support).toEqual({
        containerQueries: false,
        cssLayers: false,
        logicalProperties: false,
        colorFunctions: false,
        customProperties: false
      });

      // Restore CSS global
      global.CSS = originalCSS;
    });

    it('should handle CSS.supports being undefined', async () => {
      const originalSupports = global.CSS.supports;
      delete (global.CSS as any).supports;

      const support = await detector.detectSupport();

      expect(support).toEqual({
        containerQueries: false,
        cssLayers: false,
        logicalProperties: false,
        colorFunctions: false,
        customProperties: false
      });

      // Restore CSS.supports
      global.CSS.supports = originalSupports;
    });
  });

  describe('performance', () => {
    it('should complete detection quickly', async () => {
      mockCSSSupports.mockReturnValue(true);

      const startTime = Date.now();
      await detector.detectSupport();
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(100); // Should complete within 100ms
    });

    it('should cache detection results', async () => {
      mockCSSSupports.mockReturnValue(true);

      // First call
      await detector.detectSupport();
      const firstCallCount = mockCSSSupports.mock.calls.length;

      // Second call should use cached results
      await detector.detectSupport();
      const secondCallCount = mockCSSSupports.mock.calls.length;

      // Should not make additional CSS.supports calls
      expect(secondCallCount).toBe(firstCallCount);
    });
  });
});
