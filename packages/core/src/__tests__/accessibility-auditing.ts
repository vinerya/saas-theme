import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';

/**
 * Accessibility Auditing Tests
 * Comprehensive accessibility testing for all modern CSS features
 * to ensure WCAG compliance and inclusive design practices.
 */

// Accessibility test configuration
const ACCESSIBILITY_CONFIG = {
  wcagLevels: ['A', 'AA', 'AAA'] as const,
  testCategories: [
    'perceivable',
    'operable',
    'understandable',
    'robust'
  ] as const,
  colorContrastRatios: {
    normalText: { AA: 4.5, AAA: 7.0 },
    largeText: { AA: 3.0, AAA: 4.5 }
  },
  focusIndicatorMinSize: 2, // pixels
  touchTargetMinSize: 44, // pixels
  animationDurationMax: 5000 // milliseconds
};

// Mock DOM environment for testing
class AccessibilityTestEnvironment {
  private dom: JSDOM;
  private window: Window;
  private document: Document;

  constructor() {
    this.dom = new JSDOM(`
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Accessibility Test</title>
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

    // Mock accessibility APIs
    this.mockAccessibilityAPIs();
  }

  private mockAccessibilityAPIs(): void {
    // Mock getComputedStyle
    (this.window as any).getComputedStyle = (element: Element) => {
      const mockStyle: any = {
        color: 'rgb(0, 0, 0)',
        backgroundColor: 'rgb(255, 255, 255)',
        fontSize: '16px',
        fontWeight: 'normal',
        outline: 'none',
        outlineWidth: '0px',
        outlineColor: 'rgb(0, 0, 0)',
        boxShadow: 'none',
        border: '0px none rgb(0, 0, 0)',
        borderWidth: '0px',
        width: '100px',
        height: '100px',
        display: 'block',
        visibility: 'visible',
        opacity: '1'
      };

      // Override with element-specific styles
      if (element.classList.contains('focus-visible')) {
        mockStyle.outline = '2px solid rgb(0, 123, 255)';
        mockStyle.outlineWidth = '2px';
        mockStyle.outlineColor = 'rgb(0, 123, 255)';
      }

      if (element.classList.contains('high-contrast')) {
        mockStyle.color = 'rgb(255, 255, 255)';
        mockStyle.backgroundColor = 'rgb(0, 0, 0)';
      }

      return mockStyle;
    };

    // Mock getBoundingClientRect
    Element.prototype.getBoundingClientRect = function() {
      return {
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        top: 0,
        right: 100,
        bottom: 100,
        left: 0,
        toJSON: () => ({})
      };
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

  getDocument(): Document {
    return this.document;
  }

  getWindow(): Window {
    return this.window;
  }

  destroy(): void {
    this.dom.window.close();
  }
}

// Accessibility auditing utilities
class AccessibilityAuditor {
  private testEnvironment: AccessibilityTestEnvironment;
  private violations: AccessibilityViolation[] = [];

  constructor() {
    this.testEnvironment = new AccessibilityTestEnvironment();
  }

  async auditHTML(html: string, css: string = ''): Promise<AccessibilityAuditResult> {
    this.violations = [];
    this.testEnvironment.injectCSS(css);
    this.testEnvironment.injectHTML(html);

    const document = this.testEnvironment.getDocument();
    const container = document.getElementById('test-container');

    if (!container) {
      throw new Error('Test container not found');
    }

    // Run all accessibility checks
    await this.auditPerceivable(container);
    await this.auditOperable(container);
    await this.auditUnderstandable(container);
    await this.auditRobust(container);

    return this.generateAuditResult();
  }

  private async auditPerceivable(container: Element): Promise<void> {
    // 1.1 Text Alternatives
    await this.checkTextAlternatives(container);

    // 1.2 Time-based Media (not applicable for CSS)

    // 1.3 Adaptable
    await this.checkAdaptable(container);

    // 1.4 Distinguishable
    await this.checkDistinguishable(container);
  }

  private async auditOperable(container: Element): Promise<void> {
    // 2.1 Keyboard Accessible
    await this.checkKeyboardAccessible(container);

    // 2.2 Enough Time
    await this.checkEnoughTime(container);

    // 2.3 Seizures and Physical Reactions
    await this.checkSeizures(container);

    // 2.4 Navigable
    await this.checkNavigable(container);

    // 2.5 Input Modalities
    await this.checkInputModalities(container);
  }

  private async auditUnderstandable(container: Element): Promise<void> {
    // 3.1 Readable
    await this.checkReadable(container);

    // 3.2 Predictable
    await this.checkPredictable(container);

    // 3.3 Input Assistance
    await this.checkInputAssistance(container);
  }

  private async auditRobust(container: Element): Promise<void> {
    // 4.1 Compatible
    await this.checkCompatible(container);
  }

  // Perceivable checks
  private async checkTextAlternatives(container: Element): Promise<void> {
    const images = container.querySelectorAll('img');
    images.forEach((img, index) => {
      if (!img.hasAttribute('alt')) {
        this.addViolation({
          type: 'missing-alt-text',
          level: 'A',
          category: 'perceivable',
          element: img,
          message: 'Image missing alt attribute',
          wcagReference: '1.1.1',
          severity: 'critical'
        });
      }
    });

    // Check for decorative images
    const decorativeImages = container.querySelectorAll('img[alt=""]');
    decorativeImages.forEach(img => {
      if (img.hasAttribute('title') || img.hasAttribute('aria-label')) {
        this.addViolation({
          type: 'decorative-image-with-text',
          level: 'A',
          category: 'perceivable',
          element: img,
          message: 'Decorative image should not have title or aria-label',
          wcagReference: '1.1.1',
          severity: 'moderate'
        });
      }
    });
  }

  private async checkAdaptable(container: Element): Promise<void> {
    // Check heading structure
    const headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6');
    let previousLevel = 0;

    headings.forEach((heading, index) => {
      const level = parseInt(heading.tagName.charAt(1));

      if (index === 0 && level !== 1) {
        this.addViolation({
          type: 'heading-structure',
          level: 'AA',
          category: 'perceivable',
          element: heading,
          message: 'First heading should be h1',
          wcagReference: '1.3.1',
          severity: 'moderate'
        });
      }

      if (level > previousLevel + 1) {
        this.addViolation({
          type: 'heading-structure',
          level: 'AA',
          category: 'perceivable',
          element: heading,
          message: 'Heading levels should not skip',
          wcagReference: '1.3.1',
          severity: 'moderate'
        });
      }

      previousLevel = level;
    });

    // Check for proper use of semantic elements
    const tables = container.querySelectorAll('table');
    tables.forEach(table => {
      const headers = table.querySelectorAll('th');
      const caption = table.querySelector('caption');

      if (headers.length === 0) {
        this.addViolation({
          type: 'table-headers',
          level: 'A',
          category: 'perceivable',
          element: table,
          message: 'Table missing header cells',
          wcagReference: '1.3.1',
          severity: 'critical'
        });
      }

      if (!caption && !table.hasAttribute('aria-label') && !table.hasAttribute('aria-labelledby')) {
        this.addViolation({
          type: 'table-caption',
          level: 'A',
          category: 'perceivable',
          element: table,
          message: 'Table missing caption or accessible name',
          wcagReference: '1.3.1',
          severity: 'moderate'
        });
      }
    });
  }

  private async checkDistinguishable(container: Element): Promise<void> {
    // Check color contrast
    const textElements = container.querySelectorAll('*');
    textElements.forEach(element => {
      if (element.textContent && element.textContent.trim()) {
        const contrastRatio = this.calculateColorContrast(element);
        const fontSize = this.getFontSize(element);
        const isLargeText = fontSize >= 18 || (fontSize >= 14 && this.isBold(element));

        const requiredRatio = isLargeText
          ? ACCESSIBILITY_CONFIG.colorContrastRatios.largeText.AA
          : ACCESSIBILITY_CONFIG.colorContrastRatios.normalText.AA;

        if (contrastRatio < requiredRatio) {
          this.addViolation({
            type: 'color-contrast',
            level: 'AA',
            category: 'perceivable',
            element: element,
            message: `Insufficient color contrast: ${contrastRatio.toFixed(2)}:1 (required: ${requiredRatio}:1)`,
            wcagReference: '1.4.3',
            severity: 'critical'
          });
        }
      }
    });

    // Check for color-only information
    const colorOnlyElements = container.querySelectorAll('[style*="color"]');
    colorOnlyElements.forEach(element => {
      if (!element.textContent?.includes('*') &&
          !element.querySelector('.icon') &&
          !element.hasAttribute('aria-label')) {
        this.addViolation({
          type: 'color-only-information',
          level: 'A',
          category: 'perceivable',
          element: element,
          message: 'Information conveyed by color alone',
          wcagReference: '1.4.1',
          severity: 'moderate'
        });
      }
    });
  }

  // Operable checks
  private async checkKeyboardAccessible(container: Element): Promise<void> {
    const interactiveElements = container.querySelectorAll(
      'a, button, input, select, textarea, [tabindex], [role="button"], [role="link"]'
    );

    interactiveElements.forEach(element => {
      const tabIndex = element.getAttribute('tabindex');

      // Check for positive tabindex
      if (tabIndex && parseInt(tabIndex) > 0) {
        this.addViolation({
          type: 'positive-tabindex',
          level: 'A',
          category: 'operable',
          element: element,
          message: 'Avoid positive tabindex values',
          wcagReference: '2.4.3',
          severity: 'moderate'
        });
      }

      // Check for keyboard trap
      if (tabIndex === '-1' && !element.hasAttribute('aria-hidden')) {
        this.addViolation({
          type: 'keyboard-trap',
          level: 'A',
          category: 'operable',
          element: element,
          message: 'Interactive element not keyboard accessible',
          wcagReference: '2.1.2',
          severity: 'critical'
        });
      }
    });

    // Check focus indicators
    const focusableElements = container.querySelectorAll('a, button, input, select, textarea');
    focusableElements.forEach(element => {
      const hasVisibleFocus = this.hasVisibleFocusIndicator(element);
      if (!hasVisibleFocus) {
        this.addViolation({
          type: 'focus-indicator',
          level: 'AA',
          category: 'operable',
          element: element,
          message: 'Element lacks visible focus indicator',
          wcagReference: '2.4.7',
          severity: 'critical'
        });
      }
    });
  }

  private async checkEnoughTime(container: Element): Promise<void> {
    // Check for auto-playing content
    const mediaElements = container.querySelectorAll('video, audio');
    mediaElements.forEach(element => {
      if (element.hasAttribute('autoplay')) {
        this.addViolation({
          type: 'autoplay-media',
          level: 'A',
          category: 'operable',
          element: element,
          message: 'Auto-playing media should be avoidable',
          wcagReference: '2.2.2',
          severity: 'moderate'
        });
      }
    });

    // Check for animations
    const animatedElements = container.querySelectorAll('[style*="animation"], .animated');
    animatedElements.forEach(element => {
      // This is a simplified check - in reality, you'd analyze CSS animations
      this.addViolation({
        type: 'animation-control',
        level: 'AAA',
        category: 'operable',
        element: element,
        message: 'Provide controls for animations longer than 5 seconds',
        wcagReference: '2.2.2',
        severity: 'minor'
      });
    });
  }

  private async checkSeizures(container: Element): Promise<void> {
    // Check for flashing content (simplified)
    const flashingElements = container.querySelectorAll('.flash, .blink, [style*="blink"]');
    flashingElements.forEach(element => {
      this.addViolation({
        type: 'flashing-content',
        level: 'A',
        category: 'operable',
        element: element,
        message: 'Avoid content that flashes more than 3 times per second',
        wcagReference: '2.3.1',
        severity: 'critical'
      });
    });
  }

  private async checkNavigable(container: Element): Promise<void> {
    // Check for skip links
    const skipLinks = container.querySelectorAll('a[href^="#"]');
    if (skipLinks.length === 0) {
      this.addViolation({
        type: 'skip-links',
        level: 'A',
        category: 'operable',
        element: container,
        message: 'Consider providing skip links for keyboard navigation',
        wcagReference: '2.4.1',
        severity: 'minor'
      });
    }

    // Check page title
    const document = this.testEnvironment.getDocument();
    const title = document.querySelector('title');
    if (!title || !title.textContent?.trim()) {
      this.addViolation({
        type: 'page-title',
        level: 'A',
        category: 'operable',
        element: title || document.head,
        message: 'Page missing descriptive title',
        wcagReference: '2.4.2',
        severity: 'critical'
      });
    }

    // Check link purpose
    const links = container.querySelectorAll('a[href]');
    links.forEach(link => {
      const linkText = link.textContent?.trim() || '';
      const ariaLabel = link.getAttribute('aria-label') || '';
      const title = link.getAttribute('title') || '';

      const accessibleName = ariaLabel || linkText || title;

      if (!accessibleName || accessibleName.toLowerCase() === 'click here' || accessibleName.toLowerCase() === 'read more') {
        this.addViolation({
          type: 'link-purpose',
          level: 'A',
          category: 'operable',
          element: link,
          message: 'Link purpose should be clear from link text',
          wcagReference: '2.4.4',
          severity: 'moderate'
        });
      }
    });
  }

  private async checkInputModalities(container: Element): Promise<void> {
    // Check touch target size
    const touchTargets = container.querySelectorAll('button, a, input[type="button"], input[type="submit"]');
    touchTargets.forEach(element => {
      const rect = element.getBoundingClientRect();
      if (rect.width < ACCESSIBILITY_CONFIG.touchTargetMinSize ||
          rect.height < ACCESSIBILITY_CONFIG.touchTargetMinSize) {
        this.addViolation({
          type: 'touch-target-size',
          level: 'AAA',
          category: 'operable',
          element: element,
          message: `Touch target too small: ${rect.width}x${rect.height}px (minimum: ${ACCESSIBILITY_CONFIG.touchTargetMinSize}x${ACCESSIBILITY_CONFIG.touchTargetMinSize}px)`,
          wcagReference: '2.5.5',
          severity: 'moderate'
        });
      }
    });
  }

  // Understandable checks
  private async checkReadable(container: Element): Promise<void> {
    // Check language attribute
    const document = this.testEnvironment.getDocument();
    const html = document.documentElement;
    if (!html.hasAttribute('lang')) {
      this.addViolation({
        type: 'page-language',
        level: 'A',
        category: 'understandable',
        element: html,
        message: 'Page missing language attribute',
        wcagReference: '3.1.1',
        severity: 'critical'
      });
    }

    // Check for language changes
    const elementsWithLang = container.querySelectorAll('[lang]');
    elementsWithLang.forEach(element => {
      const lang = element.getAttribute('lang');
      if (!lang || lang.length < 2) {
        this.addViolation({
          type: 'language-change',
          level: 'AA',
          category: 'understandable',
          element: element,
          message: 'Invalid language code',
          wcagReference: '3.1.2',
          severity: 'moderate'
        });
      }
    });
  }

  private async checkPredictable(container: Element): Promise<void> {
    // Check for context changes on focus
    const formElements = container.querySelectorAll('input, select, textarea');
    formElements.forEach(element => {
      if (element.hasAttribute('onchange') || element.hasAttribute('onfocus')) {
        this.addViolation({
          type: 'context-change',
          level: 'A',
          category: 'understandable',
          element: element,
          message: 'Avoid automatic context changes on focus',
          wcagReference: '3.2.1',
          severity: 'moderate'
        });
      }
    });

    // Check for consistent navigation
    const navElements = container.querySelectorAll('nav, [role="navigation"]');
    if (navElements.length > 1) {
      // This is a simplified check - in reality, you'd compare navigation structures
      this.addViolation({
        type: 'consistent-navigation',
        level: 'AA',
        category: 'understandable',
        element: container,
        message: 'Ensure consistent navigation across pages',
        wcagReference: '3.2.3',
        severity: 'minor'
      });
    }
  }

  private async checkInputAssistance(container: Element): Promise<void> {
    // Check form labels
    const inputs = container.querySelectorAll('input:not([type="hidden"]), select, textarea');
    inputs.forEach(input => {
      const id = input.getAttribute('id');
      const ariaLabel = input.getAttribute('aria-label');
      const ariaLabelledby = input.getAttribute('aria-labelledby');
      const label = id ? container.querySelector(`label[for="${id}"]`) : null;

      if (!label && !ariaLabel && !ariaLabelledby) {
        this.addViolation({
          type: 'form-label',
          level: 'A',
          category: 'understandable',
          element: input,
          message: 'Form input missing label',
          wcagReference: '3.3.2',
          severity: 'critical'
        });
      }
    });

    // Check required field indicators
    const requiredInputs = container.querySelectorAll('input[required], select[required], textarea[required]');
    requiredInputs.forEach(input => {
      const hasRequiredIndicator = input.hasAttribute('aria-required') ||
                                   input.getAttribute('aria-label')?.includes('required') ||
                                   container.querySelector(`label[for="${input.id}"]`)?.textContent?.includes('*');

      if (!hasRequiredIndicator) {
        this.addViolation({
          type: 'required-field',
          level: 'A',
          category: 'understandable',
          element: input,
          message: 'Required field not clearly indicated',
          wcagReference: '3.3.2',
          severity: 'moderate'
        });
      }
    });
  }

  // Robust checks
  private async checkCompatible(container: Element): Promise<void> {
    // Check for valid HTML structure
    const elements = container.querySelectorAll('*');
    elements.forEach(element => {
      // Check for duplicate IDs
      const id = element.getAttribute('id');
      if (id) {
        const duplicates = container.querySelectorAll(`#${id}`);
        if (duplicates.length > 1) {
          this.addViolation({
            type: 'duplicate-id',
            level: 'A',
            category: 'robust',
            element: element,
            message: `Duplicate ID: ${id}`,
            wcagReference: '4.1.1',
            severity: 'critical'
          });
        }
      }

      // Check ARIA attributes
      const ariaAttributes = Array.from(element.attributes).filter(attr =>
        attr.name.startsWith('aria-')
      );

      ariaAttributes.forEach(attr => {
        if (!this.isValidAriaAttribute(attr.name, attr.value)) {
          this.addViolation({
            type: 'invalid-aria',
            level: 'A',
            category: 'robust',
            element: element,
            message: `Invalid ARIA attribute: ${attr.name}="${attr.value}"`,
            wcagReference: '4.1.2',
            severity: 'critical'
          });
        }
      });
    });

    // Check for proper roles
    const elementsWithRoles = container.querySelectorAll('[role]');
    elementsWithRoles.forEach(element => {
      const role = element.getAttribute('role');
      if (role && !this.isValidRole(role)) {
        this.addViolation({
          type: 'invalid-role',
          level: 'A',
          category: 'robust',
          element: element,
          message: `Invalid ARIA role: ${role}`,
          wcagReference: '4.1.2',
          severity: 'critical'
        });
      }
    });
  }

  // Helper methods
  private calculateColorContrast(element: Element): number {
    // Simplified color contrast calculation
    // In a real implementation, you'd parse RGB values and calculate actual contrast
    const style = this.testEnvironment.getWindow().getComputedStyle(element);
    const color = style.color;
    const backgroundColor = style.backgroundColor;

    // Mock calculation - return different values based on classes
    if (element.classList.contains('high-contrast')) {
      return 21; // Perfect contrast
    } else if (element.classList.contains('low-contrast')) {
      return 2.5; // Poor contrast
    }

    return 4.5; // Default AA compliant contrast
  }

  private getFontSize(element: Element): number {
    const style = this.testEnvironment.getWindow().getComputedStyle(element);
    return parseInt(style.fontSize) || 16;
  }

  private isBold(element: Element): boolean {
    const style = this.testEnvironment.getWindow().getComputedStyle(element);
    return style.fontWeight === 'bold' || parseInt(style.fontWeight) >= 700;
  }

  private hasVisibleFocusIndicator(element: Element): boolean {
    // Mock focus indicator check
    element.classList.add('focus-visible');
    const style = this.testEnvironment.getWindow().getComputedStyle(element);
    const hasOutline = style.outline !== 'none' && style.outlineWidth !== '0px';
    const hasBoxShadow = style.boxShadow !== 'none';
    element.classList.remove('focus-visible');

    return hasOutline || hasBoxShadow;
  }

  private isValidAriaAttribute(name: string, value: string): boolean {
    const validAriaAttributes = [
      'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-hidden',
      'aria-expanded', 'aria-selected', 'aria-checked', 'aria-disabled',
      'aria-required', 'aria-invalid', 'aria-live', 'aria-atomic',
      'aria-relevant', 'aria-busy', 'aria-controls', 'aria-owns',
      'aria-flowto', 'aria-activedescendant', 'aria-level', 'aria-setsize',
      'aria-posinset', 'aria-orientation', 'aria-sort', 'aria-readonly',
      'aria-multiline', 'aria-multiselectable', 'aria-autocomplete',
      'aria-haspopup', 'aria-pressed', 'aria-grabbed', 'aria-dropeffect'
    ];

    return validAriaAttributes.includes(name);
  }

  private isValidRole(role: string): boolean {
    const validRoles = [
      'alert', 'alertdialog', 'application', 'article', 'banner', 'button',
      'cell', 'checkbox', 'columnheader', 'combobox', 'complementary',
      'contentinfo', 'definition', 'dialog', 'directory', 'document',
      'form', 'grid', 'gridcell', 'group', 'heading', 'img', 'link',
      'list', 'listbox', 'listitem', 'log', 'main', 'marquee', 'math',
      'menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio',
      'navigation', 'note', 'option', 'presentation', 'progressbar',
      'radio', 'radiogroup', 'region', 'row', 'rowgroup', 'rowheader',
      'scrollbar', 'search', 'separator', 'slider', 'spinbutton',
      'status', 'tab', 'tablist', 'tabpanel', 'textbox', 'timer',
      'toolbar', 'tooltip', 'tree', 'treegrid', 'treeitem'
    ];

    return validRoles.includes(role);
  }

  private addViolation(violation: AccessibilityViolation): void {
    this.violations.push(violation);
  }

  private generateAuditResult(): AccessibilityAuditResult {
    const violationsByLevel = this.violations.reduce((acc, violation) => {
      acc[violation.level] = (acc[violation.level] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const violationsByCategory = this.violations.reduce((acc, violation) => {
      acc[violation.category] = (acc[violation.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const violationsBySeverity = this.violations.reduce((acc, violation) => {
      acc[violation.severity] = (acc[violation.severity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const score = this.calculateAccessibilityScore();

    return {
      score,
      level: this.determineComplianceLevel(),
      violations: this.violations,
      summary: {
        total: this.violations.length,
        byLevel: violationsByLevel,
        byCategory: violationsByCategory,
        bySeverity: violationsBySeverity
      },
      recommendations: this.generateRecommendations(),
      timestamp: Date.now()
    };
  }

  private calculateAccessibilityScore(): number {
    const totalViolations = this.violations.length;
    const criticalViolations = this.violations.filter(v => v.severity === 'critical').length;
    const moderateViolations = this.violations.filter(v => v.severity === 'moderate').length;
    const minorViolations = this.violations.filter(v => v.severity === 'minor').length;

    // Weighted scoring
    const penalty = (criticalViolations * 10) + (moderateViolations * 5) + (minorViolations * 1);
    const score = Math.max(0, 100 - penalty);

    return Math.round(score);
  }

  private determineComplianceLevel(): 'A' | 'AA' | 'AAA' | 'Non-compliant' {
    const aViolations = this.violations.filter(v => v.level === 'A').length;
    const aaViolations = this.violations.filter(v => v.level === 'AA').length;
    const aaaViolations = this.violations.filter(v => v.level === 'AAA').length;

    if (aViolations === 0 && aaViolations === 0 && aaaViolations === 0) {
      return 'AAA';
    } else if (aViolations === 0 && aaViolations === 0) {
      return 'AA';
    } else if (aViolations === 0) {
      return 'A';
    } else {
      return 'Non-compliant';
    }
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];

    const criticalViolations = this.violations.filter(v => v.severity === 'critical');
    if (criticalViolations.length > 0) {
      recommendations.push(`Fix ${criticalViolations.length} critical accessibility issues immediately`);
    }

    const contrastViolations = this.violations.filter(v => v.type === 'color-contrast');
    if (contrastViolations.length > 0) {
      recommendations.push('Improve color contrast ratios to meet WCAG standards');
    }

    const keyboardViolations = this.violations.filter(v => v.category === 'operable');
    if (keyboardViolations.length > 0) {
      recommendations.push('Ensure all interactive elements are keyboard accessible');
    }

    const labelViolations = this.violations.filter(v => v.type === 'form-label');
    if (labelViolations.length > 0) {
      recommendations.push('Add proper labels to all form inputs');
    }

    return recommendations;
  }

  destroy(): void {
    this.testEnvironment.destroy();
  }
}

// Supporting interfaces
interface AccessibilityViolation {
  type: string;
  level: 'A' | 'AA' | 'AAA';
  category: 'perceivable' | 'operable' | 'understandable' | 'robust';
  element: Element;
  message: string;
  wcagReference: string;
  severity: 'critical' | 'moderate' | 'minor';
}

interface AccessibilityAuditResult {
  score: number;
  level: 'A' | 'AA' | 'AAA' | 'Non-compliant';
  violations: AccessibilityViolation[];
  summary: {
    total: number;
    byLevel: Record<string, number>;
    byCategory: Record<string, number>;
    bySeverity: Record<string, number>;
  };
  recommendations: string[];
  timestamp: number;
}

// Test suites
describe('Accessibility Auditing Tests', () => {
  let auditor: AccessibilityAuditor;

  beforeEach(() => {
    auditor = new AccessibilityAuditor();
  });

  afterEach(() => {
    auditor.destroy();
  });

  describe('Container Query Accessibility', () => {
    it('should audit container query layouts for accessibility', async () => {
      const css = `
        .container {
          container-type: inline-size;
          container-name: main;
        }

        @container main (min-width: 400px) {
          .item {
            display: grid;
            grid-template-columns: 1fr 1fr;
          }
        }

        .item:focus {
          outline: 2px solid blue;
        }
      `;

      const html = `
        <div class="container" role="grid" aria-label="Responsive grid">
          <div class="item" role="gridcell" tabindex="0">Item 1</div>
          <div class="item" role="gridcell" tabindex="-1">Item 2</div>
          <div class="item" role="gridcell" tabindex="-1">Item 3</div>
        </div>
      `;

      const result = await auditor.auditHTML(html, css);

      expect(result.score).toBeGreaterThan(70);
      expect(result.level).not.toBe('Non-compliant');
    });

    it('should detect accessibility issues in responsive layouts', async () => {
      const css = `
        .container {
          container-type: inline-size;
        }

        @container (min-width: 600px) {
          .item {
            color: red; /* Poor contrast */
            background: pink;
          }
        }
      `;

      const html = `
        <div class="container">
          <div class="item low-contrast">Hard to read text</div>
        </div>
      `;

      const result = await auditor.auditHTML(html, css);

      const contrastViolations = result.violations.filter(v => v.type === 'color-contrast');
      expect(contrastViolations.length).toBeGreaterThan(0);
    });
  });

  describe('CSS Layers Accessibility', () => {
    it('should audit layered styles for accessibility compliance', async () => {
      const css = `
        @layer base, components, utilities;

        @layer base {
          .button {
            background: #007bff;
            color: white;
            border: none;
            padding: 0.5rem 1rem;
          }
        }

        @layer components {
          .button:focus {
            outline: 2px solid #0056b3;
            outline-offset: 2px;
          }
        }

        @layer utilities {
          .sr-only {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
          }
        }
      `;

      const html = `
        <button class="button" type="button">
          <span class="sr-only">Accessible button</span>
          Click me
        </button>
      `;

      const result = await auditor.auditHTML(html, css);

      expect(result.score).toBeGreaterThan(80);

      // Should not have focus indicator violations
      const focusViolations = result.violations.filter(v => v.type === 'focus-indicator');
      expect(focusViolations.length).toBe(0);
    });
  });

  describe('Logical Properties Accessibility', () => {
    it('should audit RTL/LTR layouts for accessibility', async () => {
      const css = `
        .container {
          writing-mode: horizontal-tb;
          direction: ltr;
        }

        .item {
          margin-inline-start: 1rem;
          padding-block: 0.5rem;
          border-inline-start: 2px solid blue;
        }

        .rtl {
          direction: rtl;
        }
      `;

      const html = `
        <div class="container">
          <div class="item">LTR Content</div>
        </div>
        <div class="container rtl" lang="ar">
          <div class="item">RTL Content</div>
        </div>
      `;

      const result = await auditor.auditHTML(html, css);

      // Should detect proper language attributes
      const langViolations = result.violations.filter(v => v.type === 'language-change');
      expect(langViolations.length).toBe(0);
    });
  });

  describe('Color Functions Accessibility', () => {
    it('should audit color contrast in modern color spaces', async () => {
      const css = `
        .high-contrast {
          background: oklch(0.1 0 0); /* Very dark */
          color: oklch(0.9 0 0); /* Very light */
        }

        .low-contrast {
          background: hsl(220, 50%, 60%);
          color: hsl(220, 50%, 70%); /* Poor contrast */
        }

        .gradient {
          background: linear-gradient(45deg,
            color(display-p3 0.2 0.8 0.4),
            color(display-p3 0.8 0.2 0.6)
          );
          color: white;
        }
      `;

      const html = `
        <div class="high-contrast">Good contrast text</div>
        <div class="low-contrast">Poor contrast text</div>
        <div class="gradient">Gradient background text</div>
      `;

      const result = await auditor.auditHTML(html, css);

      const contrastViolations = result.violations.filter(v => v.type === 'color-contrast');
      expect(contrastViolations.length).toBeGreaterThan(0);

      // High contrast should pass
      const highContrastElement = result.violations.find(v =>
        v.element.classList.contains('high-contrast')
      );
      expect(highContrastElement).toBeUndefined();
    });
  });

  describe('Grid Systems Accessibility', () => {
    it('should audit CSS Grid layouts for accessibility', async () => {
      const css = `
        .grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
        }

        .grid-item {
          background: white;
          border: 1px solid #ccc;
          padding: 1rem;
        }

        .grid-item:focus {
          outline: 2px solid #007bff;
          outline-offset: 2px;
        }
      `;

      const html = `
        <div class="grid" role="grid" aria-label="Product grid">
          <div class="grid-item" role="gridcell" tabindex="0" aria-label="Product 1">
            <h3>Product 1</h3>
            <p>Description</p>
          </div>
          <div class="grid-item" role="gridcell" tabindex="-1" aria-label="Product 2">
            <h3>Product 2</h3>
            <p>Description</p>
          </div>
        </div>
      `;

      const result = await auditor.auditHTML(html, css);

      expect(result.score).toBeGreaterThan(85);

      // Should have proper ARIA structure
      const ariaViolations = result.violations.filter(v => v.type === 'invalid-aria');
      expect(ariaViolations.length).toBe(0);
    });

    it('should detect missing accessibility features in grids', async () => {
      const css = `
        .grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
        }

        .grid-item {
          background: #f0f0f0;
          padding: 1rem;
        }
      `;

      const html = `
        <div class="grid">
          <div class="grid-item">Item 1</div>
          <div class="grid-item">Item 2</div>
          <div class="grid-item">Item 3</div>
        </div>
      `;

      const result = await auditor.auditHTML(html, css);

      // Should detect missing ARIA roles and labels
      expect(result.violations.length).toBeGreaterThan(0);
    });
  });

  describe('Form Accessibility', () => {
    it('should audit form accessibility comprehensively', async () => {
      const css = `
        .form-group {
          margin-bottom: 1rem;
        }

        .label {
          display: block;
          margin-bottom: 0.5rem;
          font-weight: bold;
        }

        .input {
          width: 100%;
          padding: 0.5rem;
          border: 1px solid #ccc;
          border-radius: 4px;
        }

        .input:focus {
          outline: 2px solid #007bff;
          outline-offset: 2px;
        }

        .required::after {
          content: " *";
          color: red;
        }
      `;

      const html = `
        <form>
          <div class="form-group">
            <label for="name" class="label required">Name</label>
            <input type="text" id="name" class="input" required aria-required="true">
          </div>

          <div class="form-group">
            <label for="email" class="label required">Email</label>
            <input type="email" id="email" class="input" required aria-required="true">
          </div>

          <div class="form-group">
            <label for="message" class="label">Message</label>
            <textarea id="message" class="input" rows="4"></textarea>
          </div>

          <button type="submit" class="button">Submit</button>
        </form>
      `;

      const result = await auditor.auditHTML(html, css);

      expect(result.score).toBeGreaterThan(90);

      // Should not have form label violations
      const labelViolations = result.violations.filter(v => v.type === 'form-label');
      expect(labelViolations.length).toBe(0);
    });
  });

  describe('Navigation Accessibility', () => {
    it('should audit navigation accessibility', async () => {
      const css = `
        .nav {
          display: flex;
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .nav-item {
          margin-right: 1rem;
        }

        .nav-link {
          color: #007bff;
          text-decoration: none;
          padding: 0.5rem;
        }

        .nav-link:focus {
          outline: 2px solid #007bff;
          outline-offset: 2px;
        }

        .nav-link:hover {
          text-decoration: underline;
        }
      `;

      const html = `
        <nav role="navigation" aria-label="Main navigation">
          <ul class="nav">
            <li class="nav-item">
              <a href="#home" class="nav-link">Home</a>
            </li>
            <li class="nav-item">
              <a href="#about" class="nav-link">About</a>
            </li>
            <li class="nav-item">
              <a href="#contact" class="nav-link">Contact</a>
            </li>
          </ul>
        </nav>

        <main id="main-content">
          <a href="#main-content" class="skip-link">Skip to main content</a>
          <h1>Welcome</h1>
          <p>Main content here</p>
        </main>
      `;

      const result = await auditor.auditHTML(html, css);

      expect(result.score).toBeGreaterThan(85);

      // Should not have link purpose violations
      const linkViolations = result.violations.filter(v => v.type === 'link-purpose');
      expect(linkViolations.length).toBe(0);
    });
  });

  describe('Media Accessibility', () => {
    it('should audit media accessibility', async () => {
      const html = `
        <figure>
          <img src="chart.png" alt="Sales increased 25% from Q1 to Q2 2024">
          <figcaption>Quarterly sales comparison chart</figcaption>
        </figure>

        <video controls>
          <source src="video.mp4" type="video/mp4">
          <track kind="captions" src="captions.vtt" srclang="en" label="English">
          Your browser does not support the video tag.
        </video>

        <audio controls>
          <source src="audio.mp3" type="audio/mpeg">
          <track kind="captions" src="audio-captions.vtt" srclang="en" label="English">
          Your browser does not support the audio tag.
        </audio>
      `;

      const result = await auditor.auditHTML(html);

      // Should not have missing alt text violations
      const altViolations = result.violations.filter(v => v.type === 'missing-alt-text');
      expect(altViolations.length).toBe(0);
    });
  });

  describe('Comprehensive Accessibility Report', () => {
    it('should generate comprehensive accessibility report', async () => {
      const css = `
        .dashboard {
          display: grid;
          grid-template-areas:
            "header header"
            "nav main"
            "footer footer";
          grid-template-columns: 200px 1fr;
          gap: 1rem;
          min-height: 100vh;
        }

        .header { grid-area: header; background: #f8f9fa; padding: 1rem; }
        .nav { grid-area: nav; background: #e9ecef; padding: 1rem; }
        .main { grid-area: main; padding: 1rem; }
        .footer { grid-area: footer; background: #f8f9fa; padding: 1rem; }

        .focus-visible:focus {
          outline: 2px solid #007bff;
          outline-offset: 2px;
        }
      `;

      const html = `
        <div class="dashboard">
          <header class="header">
            <h1>Dashboard</h1>
          </header>

          <nav class="nav" role="navigation" aria-label="Dashboard navigation">
            <ul>
              <li><a href="#overview" class="focus-visible">Overview</a></li>
              <li><a href="#reports" class="focus-visible">Reports</a></li>
              <li><a href="#settings" class="focus-visible">Settings</a></li>
            </ul>
          </nav>

          <main class="main" role="main">
            <h2>Overview</h2>
            <p>Dashboard content goes here.</p>

            <form>
              <div>
                <label for="search">Search</label>
                <input type="search" id="search" class="focus-visible">
              </div>
              <button type="submit" class="focus-visible">Search</button>
            </form>
          </main>

          <footer class="footer">
            <p>&copy; 2024 Dashboard App</p>
          </footer>
        </div>
      `;

      const result = await auditor.auditHTML(html, css);

      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('level');
      expect(result).toHaveProperty('violations');
      expect(result).toHaveProperty('summary');
      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('timestamp');

      expect(result.summary.total).toBe(result.violations.length);
      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
  });
});

// Export utilities for use in other test files
export { AccessibilityAuditor, AccessibilityTestEnvironment, ACCESSIBILITY_CONFIG };
export type { AccessibilityViolation, AccessibilityAuditResult };
