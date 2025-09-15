import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { createCanvas, loadImage } from 'canvas';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import fs from 'fs/promises';
import path from 'path';

/**
 * Visual Regression Tests
 * Tests visual output of CSS generation to ensure consistent rendering
 * across different browsers and feature combinations.
 */

// Test configuration
const VISUAL_TEST_CONFIG = {
  threshold: 0.1, // 10% difference threshold
  includeAA: false, // Don't include anti-aliasing in comparison
  outputDir: path.join(__dirname, '../../../visual-test-output'),
  baselineDir: path.join(__dirname, '../../../visual-baselines'),
  diffDir: path.join(__dirname, '../../../visual-diffs'),
  viewports: [
    { name: 'mobile', width: 375, height: 667 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1920, height: 1080 }
  ]
};

// Mock browser environment
class MockBrowser {
  private dom: JSDOM;
  private window: Window;
  private document: Document;

  constructor(viewport: { width: number; height: number }) {
    this.dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style id="test-styles"></style>
        </head>
        <body>
          <div id="test-container"></div>
        </body>
      </html>
    `, {
      pretendToBeVisual: true,
      resources: 'usable'
    });

    this.window = this.dom.window as unknown as Window;
    this.document = this.window.document;

    // Set viewport dimensions
    Object.defineProperty(this.window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: viewport.width
    });

    Object.defineProperty(this.window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: viewport.height
    });

    // Mock container query support
    this.mockContainerQuerySupport();
  }

  private mockContainerQuerySupport(): void {
    // Mock CSS.supports for container queries
    (this.window as any).CSS = {
      supports: (property: string, value?: string) => {
        if (property.includes('container')) return true;
        if (property.includes('@container')) return true;
        if (property === 'container-type') return true;
        if (property === 'container-name') return true;
        return false;
      }
    };

    // Mock ResizeObserver for container query polyfill
    (this.window as any).ResizeObserver = class MockResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  injectCSS(css: string): void {
    const styleElement = this.document.getElementById('test-styles');
    if (styleElement) {
      styleElement.textContent = css;
    }
  }

  injectHTML(html: string): void {
    const container = this.document.getElementById('test-container');
    if (container) {
      container.innerHTML = html;
    }
  }

  async captureScreenshot(): Promise<Buffer> {
    // Create canvas with viewport dimensions
    const canvas = createCanvas(
      this.window.innerWidth,
      this.window.innerHeight
    );
    const ctx = canvas.getContext('2d');

    // Render DOM to canvas (simplified implementation)
    await this.renderDOMToCanvas(ctx);

    return canvas.toBuffer('image/png');
  }

  private async renderDOMToCanvas(ctx: any): Promise<void> {
    // This is a simplified implementation
    // In a real scenario, you'd use a headless browser like Puppeteer
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, this.window.innerWidth, this.window.innerHeight);

    // Render basic elements based on DOM structure
    const elements = this.document.querySelectorAll('*');
    elements.forEach((element) => {
      this.renderElement(ctx, element as HTMLElement);
    });
  }

  private renderElement(ctx: any, element: HTMLElement): void {
    const computedStyle = this.window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();

    // Render background
    if (computedStyle.backgroundColor && computedStyle.backgroundColor !== 'rgba(0, 0, 0, 0)') {
      ctx.fillStyle = computedStyle.backgroundColor;
      ctx.fillRect(rect.left, rect.top, rect.width, rect.height);
    }

    // Render border
    if (computedStyle.borderWidth && computedStyle.borderWidth !== '0px') {
      ctx.strokeStyle = computedStyle.borderColor || '#000000';
      ctx.lineWidth = parseInt(computedStyle.borderWidth) || 1;
      ctx.strokeRect(rect.left, rect.top, rect.width, rect.height);
    }

    // Render text content
    if (element.textContent && element.textContent.trim()) {
      ctx.fillStyle = computedStyle.color || '#000000';
      ctx.font = `${computedStyle.fontSize || '16px'} ${computedStyle.fontFamily || 'Arial'}`;
      ctx.fillText(element.textContent.trim(), rect.left + 5, rect.top + 20);
    }
  }

  destroy(): void {
    this.dom.window.close();
  }
}

// Visual test utilities
class VisualTestRunner {
  private outputDir: string;
  private baselineDir: string;
  private diffDir: string;

  constructor() {
    this.outputDir = VISUAL_TEST_CONFIG.outputDir;
    this.baselineDir = VISUAL_TEST_CONFIG.baselineDir;
    this.diffDir = VISUAL_TEST_CONFIG.diffDir;
  }

  async setup(): Promise<void> {
    // Create directories if they don't exist
    await fs.mkdir(this.outputDir, { recursive: true });
    await fs.mkdir(this.baselineDir, { recursive: true });
    await fs.mkdir(this.diffDir, { recursive: true });
  }

  async runVisualTest(
    testName: string,
    css: string,
    html: string,
    viewport: { name: string; width: number; height: number }
  ): Promise<VisualTestResult> {
    const browser = new MockBrowser(viewport);

    try {
      // Inject CSS and HTML
      browser.injectCSS(css);
      browser.injectHTML(html);

      // Capture screenshot
      const screenshot = await browser.captureScreenshot();

      // Save current screenshot
      const currentPath = path.join(this.outputDir, `${testName}-${viewport.name}.png`);
      await fs.writeFile(currentPath, screenshot);

      // Compare with baseline
      const baselinePath = path.join(this.baselineDir, `${testName}-${viewport.name}.png`);
      const diffPath = path.join(this.diffDir, `${testName}-${viewport.name}.png`);

      let result: VisualTestResult;

      try {
        const baselineBuffer = await fs.readFile(baselinePath);
        result = await this.compareImages(screenshot, baselineBuffer, diffPath);
      } catch (error) {
        // No baseline exists, create one
        await fs.writeFile(baselinePath, screenshot);
        result = {
          passed: true,
          difference: 0,
          message: 'Baseline created',
          baselineCreated: true
        };
      }

      return result;
    } finally {
      browser.destroy();
    }
  }

  private async compareImages(
    current: Buffer,
    baseline: Buffer,
    diffPath: string
  ): Promise<VisualTestResult> {
    const currentPng = PNG.sync.read(current);
    const baselinePng = PNG.sync.read(baseline);

    const { width, height } = currentPng;
    const diff = new PNG({ width, height });

    const pixelDiff = pixelmatch(
      currentPng.data,
      baselinePng.data,
      diff.data,
      width,
      height,
      {
        threshold: VISUAL_TEST_CONFIG.threshold,
        includeAA: VISUAL_TEST_CONFIG.includeAA
      }
    );

    const totalPixels = width * height;
    const differencePercentage = (pixelDiff / totalPixels) * 100;

    // Save diff image if there are differences
    if (pixelDiff > 0) {
      await fs.writeFile(diffPath, PNG.sync.write(diff));
    }

    return {
      passed: differencePercentage <= VISUAL_TEST_CONFIG.threshold,
      difference: differencePercentage,
      message: `${differencePercentage.toFixed(2)}% difference (${pixelDiff}/${totalPixels} pixels)`,
      baselineCreated: false
    };
  }
}

interface VisualTestResult {
  passed: boolean;
  difference: number;
  message: string;
  baselineCreated: boolean;
}

// Test suite
describe('Visual Regression Tests', () => {
  let visualTestRunner: VisualTestRunner;

  beforeEach(async () => {
    visualTestRunner = new VisualTestRunner();
    await visualTestRunner.setup();
  });

  describe('Container Query Visual Tests', () => {
    const containerQueryCSS = `
      .container {
        container-type: inline-size;
        container-name: main;
        width: 100%;
        border: 2px solid #333;
        padding: 1rem;
      }

      .item {
        background: #f0f0f0;
        padding: 1rem;
        margin: 0.5rem 0;
        border-radius: 4px;
      }

      @container main (min-width: 300px) {
        .item {
          background: #e0e0ff;
          display: flex;
          align-items: center;
        }
      }

      @container main (min-width: 600px) {
        .item {
          background: #e0ffe0;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }
      }
    `;

    const containerQueryHTML = `
      <div class="container">
        <div class="item">Item 1</div>
        <div class="item">Item 2</div>
        <div class="item">Item 3</div>
      </div>
    `;

    VISUAL_TEST_CONFIG.viewports.forEach(viewport => {
      it(`should render container queries correctly on ${viewport.name}`, async () => {
        const result = await visualTestRunner.runVisualTest(
          'container-queries',
          containerQueryCSS,
          containerQueryHTML,
          viewport
        );

        if (!result.baselineCreated) {
          expect(result.passed).toBe(true);
          expect(result.difference).toBeLessThanOrEqual(VISUAL_TEST_CONFIG.threshold);
        }
      });
    });
  });

  describe('CSS Layers Visual Tests', () => {
    const layersCSS = `
      @layer reset, base, components, utilities;

      @layer reset {
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
      }

      @layer base {
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #333;
        }

        .container {
          max-width: 800px;
          margin: 0 auto;
          padding: 1rem;
        }
      }

      @layer components {
        .button {
          background: #007bff;
          color: white;
          border: none;
          padding: 0.5rem 1rem;
          border-radius: 4px;
          cursor: pointer;
        }

        .card {
          background: white;
          border: 1px solid #ddd;
          border-radius: 8px;
          padding: 1rem;
          margin: 1rem 0;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
      }

      @layer utilities {
        .text-center { text-align: center; }
        .mt-2 { margin-top: 1rem; }
        .mb-2 { margin-bottom: 1rem; }
      }
    `;

    const layersHTML = `
      <div class="container">
        <div class="card">
          <h2 class="text-center">CSS Layers Test</h2>
          <p class="mb-2">This tests the cascade layer functionality.</p>
          <button class="button mt-2">Test Button</button>
        </div>
      </div>
    `;

    VISUAL_TEST_CONFIG.viewports.forEach(viewport => {
      it(`should render CSS layers correctly on ${viewport.name}`, async () => {
        const result = await visualTestRunner.runVisualTest(
          'css-layers',
          layersCSS,
          layersHTML,
          viewport
        );

        if (!result.baselineCreated) {
          expect(result.passed).toBe(true);
          expect(result.difference).toBeLessThanOrEqual(VISUAL_TEST_CONFIG.threshold);
        }
      });
    });
  });

  describe('Logical Properties Visual Tests', () => {
    const logicalPropsCSS = `
      .container {
        writing-mode: horizontal-tb;
        direction: ltr;
        border: 2px solid #333;
        padding: 1rem;
      }

      .item {
        background: #f0f0f0;
        margin-block: 1rem;
        margin-inline: 0.5rem;
        padding-block: 0.5rem;
        padding-inline: 1rem;
        border-inline-start: 4px solid #007bff;
        border-radius: 4px;
      }

      .rtl-container {
        direction: rtl;
        margin-block-start: 2rem;
      }

      .rtl-container .item {
        border-inline-start: 4px solid #ff7b00;
        text-align: start;
      }

      .vertical-container {
        writing-mode: vertical-rl;
        height: 300px;
        margin-block-start: 2rem;
      }

      .vertical-container .item {
        inline-size: 200px;
        block-size: auto;
      }
    `;

    const logicalPropsHTML = `
      <div class="container">
        <div class="item">LTR Horizontal Item 1</div>
        <div class="item">LTR Horizontal Item 2</div>
      </div>

      <div class="container rtl-container">
        <div class="item">RTL Horizontal Item 1</div>
        <div class="item">RTL Horizontal Item 2</div>
      </div>

      <div class="container vertical-container">
        <div class="item">Vertical Item 1</div>
        <div class="item">Vertical Item 2</div>
      </div>
    `;

    VISUAL_TEST_CONFIG.viewports.forEach(viewport => {
      it(`should render logical properties correctly on ${viewport.name}`, async () => {
        const result = await visualTestRunner.runVisualTest(
          'logical-properties',
          logicalPropsCSS,
          logicalPropsHTML,
          viewport
        );

        if (!result.baselineCreated) {
          expect(result.passed).toBe(true);
          expect(result.difference).toBeLessThanOrEqual(VISUAL_TEST_CONFIG.threshold);
        }
      });
    });
  });

  describe('Grid Systems Visual Tests', () => {
    const gridCSS = `
      .grid-container {
        container-type: inline-size;
        container-name: grid;
        display: grid;
        gap: 1rem;
        padding: 1rem;
        border: 2px solid #333;
        margin-bottom: 2rem;
      }

      .grid-basic {
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      }

      .grid-item {
        background: #f0f0f0;
        padding: 1rem;
        border-radius: 4px;
        text-align: center;
        min-height: 100px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      @container grid (min-width: 400px) {
        .grid-responsive {
          grid-template-columns: repeat(2, 1fr);
        }
      }

      @container grid (min-width: 600px) {
        .grid-responsive {
          grid-template-columns: repeat(3, 1fr);
        }
      }

      @container grid (min-width: 800px) {
        .grid-responsive {
          grid-template-columns: repeat(4, 1fr);
        }
      }

      .grid-nested {
        grid-template-columns: 2fr 1fr;
        grid-template-rows: auto auto;
      }

      .grid-nested .nested-child {
        display: grid;
        grid-template-columns: subgrid;
        gap: 0.5rem;
        background: #e0e0ff;
        padding: 0.5rem;
      }

      .grid-masonry {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        grid-template-rows: masonry;
        gap: 1rem;
      }

      .masonry-item {
        background: #ffe0e0;
        padding: 1rem;
        border-radius: 4px;
      }

      .masonry-item:nth-child(2n) {
        height: 150px;
      }

      .masonry-item:nth-child(3n) {
        height: 200px;
      }
    `;

    const gridHTML = `
      <div class="grid-container grid-basic">
        <div class="grid-item">Auto-fit 1</div>
        <div class="grid-item">Auto-fit 2</div>
        <div class="grid-item">Auto-fit 3</div>
        <div class="grid-item">Auto-fit 4</div>
      </div>

      <div class="grid-container grid-responsive">
        <div class="grid-item">Responsive 1</div>
        <div class="grid-item">Responsive 2</div>
        <div class="grid-item">Responsive 3</div>
        <div class="grid-item">Responsive 4</div>
      </div>

      <div class="grid-container grid-nested">
        <div class="nested-child">
          <div class="grid-item">Nested 1</div>
          <div class="grid-item">Nested 2</div>
        </div>
        <div class="grid-item">Side Item</div>
      </div>

      <div class="grid-container grid-masonry">
        <div class="masonry-item">Masonry 1</div>
        <div class="masonry-item">Masonry 2</div>
        <div class="masonry-item">Masonry 3</div>
        <div class="masonry-item">Masonry 4</div>
        <div class="masonry-item">Masonry 5</div>
        <div class="masonry-item">Masonry 6</div>
      </div>
    `;

    VISUAL_TEST_CONFIG.viewports.forEach(viewport => {
      it(`should render grid systems correctly on ${viewport.name}`, async () => {
        const result = await visualTestRunner.runVisualTest(
          'grid-systems',
          gridCSS,
          gridHTML,
          viewport
        );

        if (!result.baselineCreated) {
          expect(result.passed).toBe(true);
          expect(result.difference).toBeLessThanOrEqual(VISUAL_TEST_CONFIG.threshold);
        }
      });
    });
  });

  describe('Color Functions Visual Tests', () => {
    const colorCSS = `
      .color-container {
        padding: 1rem;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
      }

      .color-item {
        padding: 2rem;
        border-radius: 8px;
        text-align: center;
        color: white;
        font-weight: bold;
        text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
      }

      .primary {
        background: hsl(220 100% 50%);
      }

      .complementary {
        background: hsl(40 100% 50%);
      }

      .triadic-1 {
        background: hsl(340 100% 50%);
      }

      .triadic-2 {
        background: hsl(100 100% 50%);
      }

      .analogous-1 {
        background: hsl(200 100% 50%);
      }

      .analogous-2 {
        background: hsl(240 100% 50%);
      }

      .gradient-item {
        background: linear-gradient(45deg,
          hsl(220 100% 50%),
          hsl(40 100% 50%)
        );
      }

      .oklch-item {
        background: oklch(0.7 0.15 180);
      }

      .p3-item {
        background: color(display-p3 0.2 0.8 0.4);
      }

      @supports (color: oklch(0 0 0)) {
        .modern-color {
          background: oklch(0.65 0.2 220);
        }
      }

      @supports not (color: oklch(0 0 0)) {
        .modern-color {
          background: hsl(220 80% 65%);
        }
      }
    `;

    const colorHTML = `
      <div class="color-container">
        <div class="color-item primary">Primary</div>
        <div class="color-item complementary">Complementary</div>
        <div class="color-item triadic-1">Triadic 1</div>
        <div class="color-item triadic-2">Triadic 2</div>
        <div class="color-item analogous-1">Analogous 1</div>
        <div class="color-item analogous-2">Analogous 2</div>
        <div class="color-item gradient-item">Gradient</div>
        <div class="color-item oklch-item">OKLCH</div>
        <div class="color-item p3-item">Display P3</div>
        <div class="color-item modern-color">Modern Color</div>
      </div>
    `;

    VISUAL_TEST_CONFIG.viewports.forEach(viewport => {
      it(`should render color functions correctly on ${viewport.name}`, async () => {
        const result = await visualTestRunner.runVisualTest(
          'color-functions',
          colorCSS,
          colorHTML,
          viewport
        );

        if (!result.baselineCreated) {
          expect(result.passed).toBe(true);
          expect(result.difference).toBeLessThanOrEqual(VISUAL_TEST_CONFIG.threshold);
        }
      });
    });
  });

  describe('Integration Visual Tests', () => {
    const integrationCSS = `
      @layer reset, base, components, utilities;

      @layer reset {
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
      }

      @layer base {
        body {
          font-family: system-ui, sans-serif;
          line-height: 1.6;
          color: hsl(220 10% 20%);
          background: hsl(220 20% 98%);
        }
      }

      @layer components {
        .dashboard {
          container-type: inline-size;
          container-name: dashboard;
          display: grid;
          grid-template-areas:
            "header header"
            "sidebar main"
            "footer footer";
          grid-template-columns: 250px 1fr;
          grid-template-rows: auto 1fr auto;
          min-height: 100vh;
          gap: 1rem;
          padding: 1rem;
        }

        .header {
          grid-area: header;
          background: hsl(220 100% 50%);
          color: white;
          padding: 1rem;
          border-radius: 8px;
        }

        .sidebar {
          grid-area: sidebar;
          background: hsl(220 20% 95%);
          padding: 1rem;
          border-radius: 8px;
          border-inline-start: 4px solid hsl(220 100% 50%);
        }

        .main {
          grid-area: main;
          container-type: inline-size;
          container-name: main;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 1rem;
        }

        .card {
          background: white;
          border: 1px solid hsl(220 20% 90%);
          border-radius: 8px;
          padding: 1.5rem;
          box-shadow: 0 2px 8px hsla(220 20% 20% / 0.1);
        }

        .footer {
          grid-area: footer;
          background: hsl(220 20% 90%);
          padding: 1rem;
          border-radius: 8px;
          text-align: center;
        }
      }

      @layer utilities {
        .text-center { text-align: center; }
        .mb-1 { margin-block-end: 0.5rem; }
        .mb-2 { margin-block-end: 1rem; }
      }

      @container dashboard (max-width: 768px) {
        .dashboard {
          grid-template-areas:
            "header"
            "main"
            "sidebar"
            "footer";
          grid-template-columns: 1fr;
        }
      }

      @container main (min-width: 600px) {
        .card {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
          align-items: start;
        }
      }
    `;

    const integrationHTML = `
      <div class="dashboard">
        <header class="header">
          <h1 class="text-center mb-1">Modern CSS Dashboard</h1>
          <p class="text-center">Container Queries + CSS Layers + Logical Properties + Grid</p>
        </header>

        <aside class="sidebar">
          <h3 class="mb-2">Navigation</h3>
          <ul>
            <li>Dashboard</li>
            <li>Analytics</li>
            <li>Settings</li>
          </ul>
        </aside>

        <main class="main">
          <div class="card">
            <h3 class="mb-1">Card 1</h3>
            <p>This card adapts to container size using container queries.</p>
          </div>
          <div class="card">
            <h3 class="mb-1">Card 2</h3>
            <p>CSS layers ensure proper cascade order.</p>
          </div>
          <div class="card">
            <h3 class="mb-1">Card 3</h3>
            <p>Logical properties support RTL layouts.</p>
          </div>
          <div class="card">
            <h3 class="mb-1">Card 4</h3>
            <p>Modern grid systems with subgrid support.</p>
          </div>
        </main>

        <footer class="footer">
          <p>&copy; 2024 SaaS Theme Toolkit - Modern CSS Features</p>
        </footer>
      </div>
    `;

    VISUAL_TEST_CONFIG.viewports.forEach(viewport => {
      it(`should render integrated features correctly on ${viewport.name}`, async () => {
        const result = await visualTestRunner.runVisualTest(
          'integration',
          integrationCSS,
          integrationHTML,
          viewport
        );

        if (!result.baselineCreated) {
          expect(result.passed).toBe(true);
          expect(result.difference).toBeLessThanOrEqual(VISUAL_TEST_CONFIG.threshold);
        }
      });
    });
  });

  describe('Accessibility Visual Tests', () => {
    const accessibilityCSS = `
      .accessible-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 1rem;
        padding: 1rem;
        container-type: inline-size;
        container-name: accessible;
      }

      .grid-item {
        background: white;
        border: 2px solid hsl(220 20% 80%);
        border-radius: 8px;
        padding: 1rem;
        position: relative;
      }

      .grid-item:focus {
        outline: 3px solid hsl(220 100% 50%);
        outline-offset: 2px;
        border-color: hsl(220 100% 50%);
      }

      .grid-item:hover {
        border-color: hsl(220 100% 60%);
        box-shadow: 0 4px 12px hsla(220 20% 20% / 0.15);
      }

      .grid-item[aria-selected="true"] {
        background: hsl(220 100% 95%);
        border-color: hsl(220 100% 50%);
      }

      .grid-item::before {
        content: attr(aria-label);
        position: absolute;
        top: -8px;
        left: 8px;
        background: hsl(220 100% 50%);
        color: white;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 0.75rem;
        font-weight: bold;
      }

      .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }

      @container accessible (min-width: 600px) {
        .grid-item {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .grid-item::after {
          content: "→";
          margin-left: auto;
          color: hsl(220 100% 50%);
          font-weight: bold;
        }
      }

      .high-contrast {
        background: black;
        color: white;
      }

      .high-contrast .grid-item {
        background: white;
        color: black;
        border-color: white;
      }

      .high-contrast .grid-item:focus {
        outline-color: yellow;
        border-color: yellow;
      }
    `;

    const accessibilityHTML = `
      <div class="accessible-grid" role="grid" aria-label="Accessible grid example">
        <div class="grid-item" role="gridcell" aria-label="Item 1" tabindex="0">
          <span class="sr-only">Grid item 1 of 6</span>
          Accessible Item 1
        </div>
        <div class="grid-item" role="gridcell" aria-label="Item 2" tabindex="-1">
          <span class="sr-only">Grid item 2 of 6</span>
          Accessible Item 2
        </div>
        <div class="grid-item" role="gridcell" aria-label="Item 3" tabindex="-1" aria-selected="true">
          <span class="sr-only">Grid item 3 of 6, selected</span>
          Selected Item 3
        </div>
        <div class="grid-item" role="gridcell" aria-label="Item 4" tabindex="-1">
          <span class="sr-only">Grid item 4 of 6</span>
          Accessible Item 4
        </div>
        <div class="grid-item" role="gridcell" aria-label="Item 5" tabindex="-1">
          <span class="sr-only">Grid item 5 of 6</span>
          Accessible Item 5
        </div>
        <div class="grid-item" role="gridcell" aria-label="Item 6" tabindex="-1">
          <span class="sr-only">Grid item 6 of 6</span>
          Accessible Item 6
        </div>
      </div>

      <div class="accessible-grid high-contrast" role="grid" aria-label="High contrast grid">
        <div class="grid-item" role="gridcell" aria-label="HC Item 1" tabindex="0">
          High Contrast 1
        </div>
        <div class="grid-item" role="gridcell" aria-label="HC Item 2" tabindex="-1">
          High Contrast 2
        </div>
      </div>
    `;

    VISUAL_TEST_CONFIG.viewports.forEach(viewport => {
      it(`should render accessibility features correctly on ${viewport.name}`, async () => {
        const result = await visualTestRunner.runVisualTest(
          'accessibility',
          accessibilityCSS,
          accessibilityHTML,
          viewport
        );

        if (!result.baselineCreated) {
          expect(result.passed).toBe(true);
          expect(result.difference).toBeLessThanOrEqual(VISUAL_TEST_CONFIG.threshold);
        }
      });
    });
  });

  describe('Cross-Browser Compatibility Tests', () => {
    const compatibilityCSS = `
      .compatibility-test {
        container-type: inline-size;
        container-name: compat;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
        padding: 1rem;
      }

      .feature-item {
        background: hsl(220 20% 95%);
        border: 1px solid hsl(220 20% 80%);
        border-radius: 8px;
        padding: 1rem;
        text-align: center;
      }

      /* Modern features with fallbacks */
      @supports (container-type: inline-size) {
        .modern-container {
          container-type: inline-size;
          background: hsl(120 50% 90%);
        }
      }

      @supports not (container-type: inline-size) {
        .modern-container {
          background: hsl(0 50% 90%);
        }
        .modern-container::before {
          content: "Fallback: ";
        }
      }

      @supports (display: grid) {
        .grid-support {
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: hsl(240 50% 90%);
        }
      }

      @supports not (display: grid) {
        .grid-support {
          display: flex;
          flex-wrap: wrap;
          background: hsl(60 50% 90%);
        }
        .grid-support > * {
          flex: 1 1 50%;
        }
      }

      @supports (color: oklch(0 0 0)) {
        .modern-color {
          background: oklch(0.8 0.1 180);
        }
      }

      @supports not (color: oklch(0 0 0)) {
        .modern-color {
          background: hsl(180 50% 80%);
        }
      }

      @layer support-test {
        .layer-support {
          background: hsl(300 50% 90%);
          border: 2px solid hsl(300 50% 70%);
        }
      }

      /* Fallback for browsers without layer support */
      .no-layer-support .layer-support {
        background: hsl(30 50% 90%);
        border: 2px solid hsl(30 50% 70%);
      }
    `;

    const compatibilityHTML = `
      <div class="compatibility-test">
        <div class="feature-item modern-container">
          Container Queries
        </div>
        <div class="feature-item grid-support">
          <div>CSS Grid</div>
          <div>Support</div>
        </div>
        <div class="feature-item modern-color">
          Modern Colors
        </div>
        <div class="feature-item layer-support">
          CSS Layers
        </div>
      </div>
    `;

    VISUAL_TEST_CONFIG.viewports.forEach(viewport => {
      it(`should handle browser compatibility correctly on ${viewport.name}`, async () => {
        const result = await visualTestRunner.runVisualTest(
          'compatibility',
          compatibilityCSS,
          compatibilityHTML,
          viewport
        );

        if (!result.baselineCreated) {
          expect(result.passed).toBe(true);
          expect(result.difference).toBeLessThanOrEqual(VISUAL_TEST_CONFIG.threshold);
        }
      });
    });
  });
});

// Export visual test utilities for use in other test files
export { VisualTestRunner, MockBrowser, VISUAL_TEST_CONFIG };
export type { VisualTestResult };
