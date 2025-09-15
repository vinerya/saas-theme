import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PolyfillManager } from '../polyfills';
import type { ModernCSSSupport, PolyfillConfig } from '../types';

// Mock document for testing
const mockDocument = {
  createElement: vi.fn(),
  head: {
    appendChild: vi.fn()
  }
};

global.document = mockDocument as any;
global.window = {} as any;

describe('PolyfillManager', () => {
  let polyfillManager: PolyfillManager;
  let mockSupport: ModernCSSSupport;
  let mockConfig: PolyfillConfig;

  beforeEach(() => {
    mockConfig = {
      containerQueries: {
        enabled: true,
        polyfillUrl: 'https://cdn.jsdelivr.net/npm/container-query-polyfill@1/dist/container-query-polyfill.modern.js'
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

    polyfillManager = new PolyfillManager(mockConfig);
    vi.clearAllMocks();

    mockSupport = {
      containerQueries: false,
      cssLayers: false,
      logicalProperties: false,
      colorFunctions: false,
      customProperties: true
    };
  });

  describe('constructor', () => {
    it('should initialize with provided config', () => {
      const config = polyfillManager.getPolyfillConfig();

      expect(config.containerQueries?.enabled).toBe(true);
      expect(config.cssLayers?.enabled).toBe(true);
      expect(config.logicalProperties?.enabled).toBe(true);
    });

    it('should initialize with empty config by default', () => {
      const defaultManager = new PolyfillManager();
      const config = defaultManager.getPolyfillConfig();

      expect(config).toEqual({});
    });
  });

  describe('loadPolyfills', () => {
    it('should load container queries polyfill when needed', async () => {
      const mockScript = {
        src: '',
        async: false,
        onload: null as any,
        onerror: null as any
      };
      mockDocument.createElement.mockReturnValue(mockScript);

      const loadPromise = polyfillManager.loadPolyfills(mockSupport);

      // Simulate script load success
      setTimeout(() => {
        if (mockScript.onload) mockScript.onload();
      }, 10);

      await loadPromise;

      expect(mockDocument.createElement).toHaveBeenCalledWith('script');
      expect(mockScript.src).toContain('container-query-polyfill');
      expect(mockDocument.head.appendChild).toHaveBeenCalledWith(mockScript);
    });

    it('should not load polyfills when features are supported', async () => {
      const supportedFeatures: ModernCSSSupport = {
        containerQueries: true,
        cssLayers: true,
        logicalProperties: true,
        colorFunctions: true,
        customProperties: true
      };

      await polyfillManager.loadPolyfills(supportedFeatures);

      expect(mockDocument.createElement).not.toHaveBeenCalled();
    });

    it('should handle polyfill loading errors gracefully', async () => {
      const mockScript = {
        src: '',
        async: false,
        onload: null as any,
        onerror: null as any
      };
      mockDocument.createElement.mockReturnValue(mockScript);

      const loadPromise = polyfillManager.loadPolyfills(mockSupport);

      // Simulate script load error
      setTimeout(() => {
        if (mockScript.onerror) mockScript.onerror(new Error('Failed to load'));
      }, 10);

      // Should not throw, just log warning
      await loadPromise;

      expect(mockDocument.createElement).toHaveBeenCalled();
    });

    it('should not load same polyfill twice', async () => {
      const mockScript = {
        src: '',
        async: false,
        onload: null as any,
        onerror: null as any
      };
      mockDocument.createElement.mockReturnValue(mockScript);

      // First load
      const loadPromise1 = polyfillManager.loadPolyfills(mockSupport);
      setTimeout(() => {
        if (mockScript.onload) mockScript.onload();
      }, 10);
      await loadPromise1;

      // Second load should not create new script
      await polyfillManager.loadPolyfills(mockSupport);

      expect(mockDocument.createElement).toHaveBeenCalledTimes(1);
    });
  });

  describe('injectPolyfillCSS', () => {
    it('should inject container queries polyfill CSS when needed', () => {
      const css = '.container { width: 100%; }';

      const result = polyfillManager.injectPolyfillCSS(css, mockSupport);

      expect(result).toContain('Container Queries Polyfill Initialization');
      expect(result).toContain('@supports not (container-type: inline-size)');
      expect(result).toContain('[data-container-query-polyfill]');
      expect(result).toContain(css);
    });

    it('should preserve original CSS when features are supported', () => {
      const supportedFeatures: ModernCSSSupport = {
        containerQueries: true,
        cssLayers: true,
        logicalProperties: true,
        colorFunctions: true,
        customProperties: true
      };

      const css = '.test { color: oklch(0.5 0.2 250); }';

      const result = polyfillManager.injectPolyfillCSS(css, supportedFeatures);

      expect(result).toBe(css);
    });

    it('should handle empty CSS gracefully', () => {
      const result = polyfillManager.injectPolyfillCSS('', mockSupport);

      expect(result).toContain('Container Queries Polyfill Initialization');
    });
  });

  describe('configurePolyfills', () => {
    it('should update polyfill configuration', () => {
      const newConfig: PolyfillConfig = {
        containerQueries: {
          enabled: false
        }
      };

      polyfillManager.configurePolyfills(newConfig);
      const config = polyfillManager.getPolyfillConfig();

      expect(config.containerQueries?.enabled).toBe(false);
    });

    it('should merge with existing configuration', () => {
      const additionalConfig: PolyfillConfig = {
        cssLayers: {
          enabled: false,
          fallbackStrategy: 'specificity'
        }
      };

      polyfillManager.configurePolyfills(additionalConfig);
      const config = polyfillManager.getPolyfillConfig();

      expect(config.containerQueries?.enabled).toBe(true); // Original value
      expect(config.cssLayers?.enabled).toBe(false); // Updated value
      expect(config.cssLayers?.fallbackStrategy).toBe('specificity'); // Updated value
    });
  });

  describe('isPolyfillLoaded', () => {
    it('should return false for unloaded polyfills', () => {
      const isLoaded = polyfillManager.isPolyfillLoaded('container-queries');

      expect(isLoaded).toBe(false);
    });

    it('should return true for loaded polyfills', async () => {
      const mockScript = {
        src: '',
        async: false,
        onload: null as any,
        onerror: null as any
      };
      mockDocument.createElement.mockReturnValue(mockScript);

      const loadPromise = polyfillManager.loadPolyfills(mockSupport);
      setTimeout(() => {
        if (mockScript.onload) mockScript.onload();
      }, 10);
      await loadPromise;

      const isLoaded = polyfillManager.isPolyfillLoaded('container-queries');

      expect(isLoaded).toBe(true);
    });
  });

  describe('generatePolyfillDetectionCSS', () => {
    it('should generate polyfill detection CSS', () => {
      const css = polyfillManager.generatePolyfillDetectionCSS();

      expect(css).toContain('Polyfill Detection CSS');
      expect(css).toContain('.polyfill-container-queries');
      expect(css).toContain('.polyfill-color-functions');
      expect(css).toContain('.polyfill-logical-properties');
      expect(css).toContain('@supports not (container-type: inline-size)');
      expect(css).toContain('@supports not (color: oklch(0.7 0.15 200))');
      expect(css).toContain('@supports not (margin-inline-start: 1rem)');
    });
  });

  describe('getPolyfillRecommendations', () => {
    it('should return recommendations for unsupported features', () => {
      const recommendations = polyfillManager.getPolyfillRecommendations(mockSupport);

      expect(recommendations.recommended).toContain(
        expect.stringContaining('Container Queries Polyfill')
      );
      expect(recommendations.optional).toContain(
        expect.stringContaining('Logical Properties fallbacks')
      );
      expect(recommendations.optional).toContain(
        expect.stringContaining('Color Functions fallbacks')
      );
      expect(recommendations.unavailable).toContain(
        expect.stringContaining('CSS Layers')
      );
    });

    it('should return empty recommendations for supported features', () => {
      const supportedFeatures: ModernCSSSupport = {
        containerQueries: true,
        cssLayers: true,
        logicalProperties: true,
        colorFunctions: true,
        customProperties: true
      };

      const recommendations = polyfillManager.getPolyfillRecommendations(supportedFeatures);

      expect(recommendations.recommended).toHaveLength(0);
      expect(recommendations.optional).toHaveLength(0);
      expect(recommendations.unavailable).toHaveLength(0);
    });
  });

  describe('generatePolyfillLoadingScript', () => {
    it('should generate loading script for unsupported features', () => {
      const script = polyfillManager.generatePolyfillLoadingScript(mockSupport);

      expect(script).toContain('<script>');
      expect(script).toContain('Load Container Queries Polyfill');
      expect(script).toContain('CSS.supports(\'container-type\', \'inline-size\')');
      expect(script).toContain('container-query-polyfill');
    });

    it('should return empty script for supported features', () => {
      const supportedFeatures: ModernCSSSupport = {
        containerQueries: true,
        cssLayers: true,
        logicalProperties: true,
        colorFunctions: true,
        customProperties: true
      };

      const script = polyfillManager.generatePolyfillLoadingScript(supportedFeatures);

      expect(script).toBe('');
    });
  });

  describe('createPolyfillBundle', () => {
    it('should create polyfill bundle for unsupported features', () => {
      const bundle = polyfillManager.createPolyfillBundle(mockSupport);

      expect(bundle.scripts).toContain(
        expect.stringContaining('container-query-polyfill')
      );
      expect(bundle.css).toContain('Polyfill Detection CSS');
      expect(bundle.config.containerQueries).toEqual({
        enabled: true,
        autoInit: true
      });
    });

    it('should create empty bundle for supported features', () => {
      const supportedFeatures: ModernCSSSupport = {
        containerQueries: true,
        cssLayers: true,
        logicalProperties: true,
        colorFunctions: true,
        customProperties: true
      };

      const bundle = polyfillManager.createPolyfillBundle(supportedFeatures);

      expect(bundle.scripts).toHaveLength(0);
      expect(bundle.config).toEqual({});
    });
  });

  describe('reset', () => {
    it('should reset polyfill state', async () => {
      // Load a polyfill first
      const mockScript = {
        src: '',
        async: false,
        onload: null as any,
        onerror: null as any
      };
      mockDocument.createElement.mockReturnValue(mockScript);

      const loadPromise = polyfillManager.loadPolyfills(mockSupport);
      setTimeout(() => {
        if (mockScript.onload) mockScript.onload();
      }, 10);
      await loadPromise;

      expect(polyfillManager.isPolyfillLoaded('container-queries')).toBe(true);

      // Reset
      polyfillManager.reset();

      expect(polyfillManager.isPolyfillLoaded('container-queries')).toBe(false);
      expect(polyfillManager.getPolyfillConfig()).toEqual({});
    });
  });

  describe('getLoadingStatus', () => {
    it('should return loading status', async () => {
      const status = polyfillManager.getLoadingStatus();

      expect(status).toHaveProperty('loaded');
      expect(status).toHaveProperty('pending');
      expect(status).toHaveProperty('failed');
      expect(Array.isArray(status.loaded)).toBe(true);
      expect(Array.isArray(status.pending)).toBe(true);
      expect(Array.isArray(status.failed)).toBe(true);
    });

    it('should show loaded polyfills in status', async () => {
      const mockScript = {
        src: '',
        async: false,
        onload: null as any,
        onerror: null as any
      };
      mockDocument.createElement.mockReturnValue(mockScript);

      const loadPromise = polyfillManager.loadPolyfills(mockSupport);
      setTimeout(() => {
        if (mockScript.onload) mockScript.onload();
      }, 10);
      await loadPromise;

      const status = polyfillManager.getLoadingStatus();

      expect(status.loaded).toContain('container-queries');
    });
  });

  describe('error handling', () => {
    it('should handle missing document gracefully', async () => {
      const originalDocument = global.document;
      delete (global as any).document;

      // Should not throw, just skip loading
      await polyfillManager.loadPolyfills(mockSupport);

      // Restore document
      global.document = originalDocument;
    });

    it('should handle disabled polyfills', async () => {
      const disabledConfig: PolyfillConfig = {
        containerQueries: {
          enabled: false
        }
      };

      const disabledManager = new PolyfillManager(disabledConfig);

      await disabledManager.loadPolyfills(mockSupport);

      expect(mockDocument.createElement).not.toHaveBeenCalled();
    });
  });
});
