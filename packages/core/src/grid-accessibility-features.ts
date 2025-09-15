import type {
  EnhancedModernCSSSupport,
  GridAccessibilityOptions,
  GridAccessibilityResult
} from './types';

/**
 * Grid Accessibility Features
 * Provides comprehensive accessibility enhancements for CSS Grid layouts including
 * ARIA attributes, keyboard navigation, screen reader support, and focus management.
 */
export class GridAccessibilityManager {
  private support: EnhancedModernCSSSupport;
  private cache: Map<string, GridAccessibilityResult> = new Map();
  private config: GridAccessibilityConfig;
  private activeManagers: Map<string, AccessibilityManager> = new Map();

  constructor(support: EnhancedModernCSSSupport, config: GridAccessibilityConfig = {}) {
    this.support = support;
    this.config = {
      enableAriaAttributes: config.enableAriaAttributes !== false,
      enableKeyboardNavigation: config.enableKeyboardNavigation !== false,
      enableScreenReaderSupport: config.enableScreenReaderSupport !== false,
      enableFocusManagement: config.enableFocusManagement !== false,
      announceChanges: config.announceChanges !== false,
      keyboardShortcuts: config.keyboardShortcuts || this.getDefaultKeyboardShortcuts(),
      ...config
    };
  }

  /**
   * Enable accessibility features for a grid container
   */
  enableAccessibility(
    containerSelector: string,
    options: GridAccessibilityOptions = {}
  ): GridAccessibilityResult {
    const cacheKey = `accessibility-${containerSelector}-${JSON.stringify(options)}`;

    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const {
      gridRole = 'grid',
      enableKeyboardNavigation = true,
      enableScreenReaderSupport = true,
      enableFocusManagement = true,
      announceChanges = true,
      customLabels = {},
      navigationMode = 'cell'
    } = options;

    const container = document.querySelector(containerSelector) as HTMLElement;
    if (!container) {
      throw new Error(`Container not found: ${containerSelector}`);
    }

    const accessibilityFeatures: AccessibilityFeature[] = [];
    const ariaAttributes: AriaAttribute[] = [];

    // Set up basic ARIA structure
    if (this.config.enableAriaAttributes) {
      ariaAttributes.push(...this.setupAriaAttributes(container, gridRole, customLabels));
    }

    // Enable keyboard navigation
    if (enableKeyboardNavigation) {
      const keyboardFeature = this.setupKeyboardNavigation(container, navigationMode);
      accessibilityFeatures.push(keyboardFeature);
    }

    // Enable screen reader support
    if (enableScreenReaderSupport) {
      const screenReaderFeature = this.setupScreenReaderSupport(container, customLabels);
      accessibilityFeatures.push(screenReaderFeature);
    }

    // Enable focus management
    if (enableFocusManagement) {
      const focusFeature = this.setupFocusManagement(container);
      accessibilityFeatures.push(focusFeature);
    }

    // Enable change announcements
    if (announceChanges) {
      const announcementFeature = this.setupChangeAnnouncements(container);
      accessibilityFeatures.push(announcementFeature);
    }

    // Create accessibility manager instance
    const manager = new AccessibilityManager(container, {
      features: accessibilityFeatures,
      ariaAttributes,
      navigationMode,
      keyboardShortcuts: this.config.keyboardShortcuts || this.getDefaultKeyboardShortcuts()
    });

    manager.initialize();
    this.activeManagers.set(containerSelector, manager);

    const result: GridAccessibilityResult = {
      containerSelector,
      accessibilityFeatures,
      ariaAttributes,
      manager,
      isActive: true,
      metadata: {
        gridRole,
        navigationMode,
        featuresEnabled: {
          keyboardNavigation: enableKeyboardNavigation,
          screenReaderSupport: enableScreenReaderSupport,
          focusManagement: enableFocusManagement,
          changeAnnouncements: announceChanges
        },
        generatedAt: Date.now()
      }
    };

    // Cache result
    this.cache.set(cacheKey, result);

    return result;
  }

  /**
   * Disable accessibility features for a container
   */
  disableAccessibility(containerSelector: string): void {
    const manager = this.activeManagers.get(containerSelector);
    if (manager) {
      manager.destroy();
      this.activeManagers.delete(containerSelector);
    }
  }

  /**
   * Audit grid accessibility
   */
  auditAccessibility(containerSelector: string): AccessibilityAuditResult {
    const container = document.querySelector(containerSelector) as HTMLElement;
    if (!container) {
      throw new Error(`Container not found: ${containerSelector}`);
    }

    const audit: AccessibilityAuditResult = {
      containerSelector,
      issues: [],
      recommendations: [],
      score: 0,
      details: {
        ariaAttributes: this.auditAriaAttributes(container),
        keyboardNavigation: this.auditKeyboardNavigation(container),
        screenReaderSupport: this.auditScreenReaderSupport(container),
        focusManagement: this.auditFocusManagement(container),
        colorContrast: this.auditColorContrast(container)
      },
      generatedAt: Date.now()
    };

    // Calculate overall score
    audit.score = this.calculateAccessibilityScore(audit.details);

    return audit;
  }

  /**
   * Generate accessibility report
   */
  generateAccessibilityReport(containerSelector: string): AccessibilityReport {
    const audit = this.auditAccessibility(containerSelector);
    const container = document.querySelector(containerSelector) as HTMLElement;

    if (!container) {
      throw new Error(`Container not found: ${containerSelector}`);
    }

    const report: AccessibilityReport = {
      containerSelector,
      audit,
      guidelines: this.getAccessibilityGuidelines(),
      implementation: this.generateImplementationGuide(audit),
      testing: this.generateTestingGuide(),
      resources: this.getAccessibilityResources(),
      generatedAt: Date.now()
    };

    return report;
  }

  /**
   * Clear accessibility cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private methods

  private getDefaultKeyboardShortcuts(): KeyboardShortcuts {
    return {
      moveUp: ['ArrowUp'],
      moveDown: ['ArrowDown'],
      moveLeft: ['ArrowLeft'],
      moveRight: ['ArrowRight'],
      moveToStart: ['Home'],
      moveToEnd: ['End'],
      moveToFirstRow: ['Ctrl+Home'],
      moveToLastRow: ['Ctrl+End'],
      selectItem: ['Enter', ' '],
      selectMultiple: ['Ctrl+Enter'],
      selectRange: ['Shift+Enter']
    };
  }

  private setupAriaAttributes(
    container: HTMLElement,
    gridRole: string,
    customLabels: Record<string, string>
  ): AriaAttribute[] {
    const attributes: AriaAttribute[] = [];

    // Set container role and properties
    container.setAttribute('role', gridRole);
    attributes.push({ element: container, attribute: 'role', value: gridRole });

    // Set grid dimensions
    const gridInfo = this.getGridDimensions(container);
    if (gridInfo.columns > 0) {
      container.setAttribute('aria-colcount', gridInfo.columns.toString());
      attributes.push({ element: container, attribute: 'aria-colcount', value: gridInfo.columns.toString() });
    }

    if (gridInfo.rows > 0) {
      container.setAttribute('aria-rowcount', gridInfo.rows.toString());
      attributes.push({ element: container, attribute: 'aria-rowcount', value: gridInfo.rows.toString() });
    }

    // Set container label
    const containerLabel = customLabels.container || 'Data grid';
    container.setAttribute('aria-label', containerLabel);
    attributes.push({ element: container, attribute: 'aria-label', value: containerLabel });

    // Set up grid items
    const items = Array.from(container.children) as HTMLElement[];
    items.forEach((item, index) => {
      const itemPosition = this.getItemGridPosition(item);

      // Set cell role
      item.setAttribute('role', 'gridcell');
      attributes.push({ element: item, attribute: 'role', value: 'gridcell' });

      // Set position attributes
      if (itemPosition.column > 0) {
        item.setAttribute('aria-colindex', itemPosition.column.toString());
        attributes.push({ element: item, attribute: 'aria-colindex', value: itemPosition.column.toString() });
      }

      if (itemPosition.row > 0) {
        item.setAttribute('aria-rowindex', itemPosition.row.toString());
        attributes.push({ element: item, attribute: 'aria-rowindex', value: itemPosition.row.toString() });
      }

      // Set item label
      const itemLabel = customLabels[`item-${index}`] ||
                       item.getAttribute('aria-label') ||
                       `Grid item ${index + 1}`;
      item.setAttribute('aria-label', itemLabel);
      attributes.push({ element: item, attribute: 'aria-label', value: itemLabel });

      // Make items focusable
      if (!item.hasAttribute('tabindex')) {
        item.setAttribute('tabindex', index === 0 ? '0' : '-1');
        attributes.push({ element: item, attribute: 'tabindex', value: index === 0 ? '0' : '-1' });
      }
    });

    return attributes;
  }

  private setupKeyboardNavigation(
    container: HTMLElement,
    navigationMode: 'cell' | 'row' | 'column'
  ): AccessibilityFeature {
    const keyboardHandler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (!container.contains(target)) return;

      const items = Array.from(container.children) as HTMLElement[];
      const currentIndex = items.indexOf(target);

      if (currentIndex === -1) return;

      let nextIndex = currentIndex;
      const gridInfo = this.getGridDimensions(container);

      switch (event.key) {
        case 'ArrowUp':
          nextIndex = this.getNavigationIndex(currentIndex, 'up', gridInfo, navigationMode);
          break;
        case 'ArrowDown':
          nextIndex = this.getNavigationIndex(currentIndex, 'down', gridInfo, navigationMode);
          break;
        case 'ArrowLeft':
          nextIndex = this.getNavigationIndex(currentIndex, 'left', gridInfo, navigationMode);
          break;
        case 'ArrowRight':
          nextIndex = this.getNavigationIndex(currentIndex, 'right', gridInfo, navigationMode);
          break;
        case 'Home':
          nextIndex = event.ctrlKey ? 0 : this.getRowStart(currentIndex, gridInfo);
          break;
        case 'End':
          nextIndex = event.ctrlKey ? items.length - 1 : this.getRowEnd(currentIndex, gridInfo);
          break;
        case 'Enter':
        case ' ':
          this.handleItemActivation(target, event);
          return;
      }

      if (nextIndex !== currentIndex && nextIndex >= 0 && nextIndex < items.length) {
        event.preventDefault();
        this.moveFocus(items[currentIndex], items[nextIndex]);
      }
    };

    container.addEventListener('keydown', keyboardHandler);

    return {
      type: 'keyboard-navigation',
      handler: keyboardHandler,
      cleanup: () => container.removeEventListener('keydown', keyboardHandler)
    };
  }

  private setupScreenReaderSupport(
    container: HTMLElement,
    customLabels: Record<string, string>
  ): AccessibilityFeature {
    // Create live region for announcements
    const liveRegion = document.createElement('div');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.className = 'sr-only';
    liveRegion.style.cssText = `
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    `;

    container.appendChild(liveRegion);

    // Set up focus announcements
    const focusHandler = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      if (!container.contains(target) || target === container) return;

      const position = this.getItemGridPosition(target);
      const itemLabel = target.getAttribute('aria-label') || 'Grid item';
      const announcement = `${itemLabel}, row ${position.row}, column ${position.column}`;

      // Delay announcement to avoid conflicts
      setTimeout(() => {
        liveRegion.textContent = announcement;
      }, 100);
    };

    container.addEventListener('focus', focusHandler, true);

    return {
      type: 'screen-reader-support',
      handler: focusHandler,
      liveRegion,
      cleanup: () => {
        container.removeEventListener('focus', focusHandler, true);
        if (liveRegion.parentNode) {
          liveRegion.parentNode.removeChild(liveRegion);
        }
      }
    };
  }

  private setupFocusManagement(container: HTMLElement): AccessibilityFeature {
    let lastFocusedItem: HTMLElement | null = null;

    const focusInHandler = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      if (container.contains(target) && target !== container) {
        lastFocusedItem = target;
        this.updateTabIndexes(container, target);
      }
    };

    const focusOutHandler = (event: FocusEvent) => {
      const relatedTarget = event.relatedTarget as HTMLElement;
      if (!container.contains(relatedTarget)) {
        // Focus is leaving the grid, store the last focused item
        if (lastFocusedItem) {
          lastFocusedItem.setAttribute('tabindex', '0');
        }
      }
    };

    container.addEventListener('focusin', focusInHandler);
    container.addEventListener('focusout', focusOutHandler);

    return {
      type: 'focus-management',
      handler: focusInHandler,
      cleanup: () => {
        container.removeEventListener('focusin', focusInHandler);
        container.removeEventListener('focusout', focusOutHandler);
      }
    };
  }

  private setupChangeAnnouncements(container: HTMLElement): AccessibilityFeature {
    // Create announcement region
    const announcementRegion = document.createElement('div');
    announcementRegion.setAttribute('aria-live', 'assertive');
    announcementRegion.setAttribute('aria-atomic', 'true');
    announcementRegion.className = 'sr-only';
    announcementRegion.style.cssText = `
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    `;

    container.appendChild(announcementRegion);

    // Monitor grid changes
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          const addedNodes = Array.from(mutation.addedNodes).filter(node =>
            node.nodeType === Node.ELEMENT_NODE
          ) as HTMLElement[];

          const removedNodes = Array.from(mutation.removedNodes).filter(node =>
            node.nodeType === Node.ELEMENT_NODE
          ) as HTMLElement[];

          if (addedNodes.length > 0) {
            announcementRegion.textContent = `${addedNodes.length} item${addedNodes.length > 1 ? 's' : ''} added to grid`;
          } else if (removedNodes.length > 0) {
            announcementRegion.textContent = `${removedNodes.length} item${removedNodes.length > 1 ? 's' : ''} removed from grid`;
          }
        }
      });
    });

    observer.observe(container, { childList: true });

    return {
      type: 'change-announcements',
      observer,
      announcementRegion,
      cleanup: () => {
        observer.disconnect();
        if (announcementRegion.parentNode) {
          announcementRegion.parentNode.removeChild(announcementRegion);
        }
      }
    };
  }

  private getGridDimensions(container: HTMLElement): GridDimensions {
    const computedStyle = getComputedStyle(container);
    const columns = computedStyle.gridTemplateColumns;
    const rows = computedStyle.gridTemplateRows;

    return {
      columns: columns === 'none' ? 0 : columns.split(' ').length,
      rows: rows === 'none' ? 0 : rows.split(' ').length
    };
  }

  private getItemGridPosition(item: HTMLElement): GridPosition {
    const computedStyle = getComputedStyle(item);

    // Parse grid-column and grid-row values
    const columnStart = parseInt(computedStyle.gridColumnStart) || 1;
    const rowStart = parseInt(computedStyle.gridRowStart) || 1;

    return {
      column: columnStart,
      row: rowStart
    };
  }

  private getNavigationIndex(
    currentIndex: number,
    direction: 'up' | 'down' | 'left' | 'right',
    gridInfo: GridDimensions,
    navigationMode: 'cell' | 'row' | 'column'
  ): number {
    const { columns, rows } = gridInfo;

    if (columns === 0) return currentIndex;

    const currentRow = Math.floor(currentIndex / columns);
    const currentCol = currentIndex % columns;

    switch (direction) {
      case 'up':
        if (navigationMode === 'row') return currentIndex;
        return currentRow > 0 ? currentIndex - columns : currentIndex;

      case 'down':
        if (navigationMode === 'row') return currentIndex;
        return currentRow < rows - 1 ? currentIndex + columns : currentIndex;

      case 'left':
        if (navigationMode === 'column') return currentIndex;
        return currentCol > 0 ? currentIndex - 1 : currentIndex;

      case 'right':
        if (navigationMode === 'column') return currentIndex;
        return currentCol < columns - 1 ? currentIndex + 1 : currentIndex;

      default:
        return currentIndex;
    }
  }

  private getRowStart(currentIndex: number, gridInfo: GridDimensions): number {
    const { columns } = gridInfo;
    if (columns === 0) return 0;

    const currentRow = Math.floor(currentIndex / columns);
    return currentRow * columns;
  }

  private getRowEnd(currentIndex: number, gridInfo: GridDimensions): number {
    const { columns } = gridInfo;
    if (columns === 0) return currentIndex;

    const currentRow = Math.floor(currentIndex / columns);
    return Math.min((currentRow + 1) * columns - 1, currentIndex);
  }

  private moveFocus(fromItem: HTMLElement, toItem: HTMLElement): void {
    fromItem.setAttribute('tabindex', '-1');
    toItem.setAttribute('tabindex', '0');
    toItem.focus();
  }

  private updateTabIndexes(container: HTMLElement, focusedItem: HTMLElement): void {
    const items = Array.from(container.children) as HTMLElement[];
    items.forEach(item => {
      item.setAttribute('tabindex', item === focusedItem ? '0' : '-1');
    });
  }

  private handleItemActivation(item: HTMLElement, event: KeyboardEvent): void {
    // Dispatch custom activation event
    const activationEvent = new CustomEvent('griditemactivate', {
      detail: { item, originalEvent: event },
      bubbles: true,
      cancelable: true
    });

    item.dispatchEvent(activationEvent);

    // If no custom handler prevented default, trigger click
    if (!activationEvent.defaultPrevented) {
      item.click();
    }
  }

  // Audit methods

  private auditAriaAttributes(container: HTMLElement): AuditResult {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Check container attributes
    if (!container.hasAttribute('role')) {
      issues.push('Container missing role attribute');
      recommendations.push('Add role="grid" to container');
    }

    if (!container.hasAttribute('aria-label') && !container.hasAttribute('aria-labelledby')) {
      issues.push('Container missing accessible name');
      recommendations.push('Add aria-label or aria-labelledby to container');
    }

    // Check grid items
    const items = Array.from(container.children) as HTMLElement[];
    items.forEach((item, index) => {
      if (!item.hasAttribute('role')) {
        issues.push(`Item ${index + 1} missing role attribute`);
        recommendations.push(`Add role="gridcell" to item ${index + 1}`);
      }

      if (!item.hasAttribute('aria-label') && !item.textContent?.trim()) {
        issues.push(`Item ${index + 1} missing accessible name`);
        recommendations.push(`Add aria-label to item ${index + 1}`);
      }
    });

    return {
      passed: issues.length === 0,
      issues,
      recommendations,
      score: Math.max(0, 100 - (issues.length * 10))
    };
  }

  private auditKeyboardNavigation(container: HTMLElement): AuditResult {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Check if items are focusable
    const items = Array.from(container.children) as HTMLElement[];
    const focusableItems = items.filter(item =>
      item.hasAttribute('tabindex') ||
      ['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(item.tagName)
    );

    if (focusableItems.length === 0) {
      issues.push('No focusable items in grid');
      recommendations.push('Add tabindex attributes to grid items');
    }

    // Check tabindex management
    const tabIndexZero = items.filter(item => item.getAttribute('tabindex') === '0');
    if (tabIndexZero.length > 1) {
      issues.push('Multiple items with tabindex="0"');
      recommendations.push('Only one item should have tabindex="0" at a time');
    }

    return {
      passed: issues.length === 0,
      issues,
      recommendations,
      score: Math.max(0, 100 - (issues.length * 15))
    };
  }

  private auditScreenReaderSupport(container: HTMLElement): AuditResult {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Check for live regions
    const liveRegions = container.querySelectorAll('[aria-live]');
    if (liveRegions.length === 0) {
      recommendations.push('Consider adding live regions for dynamic content announcements');
    }

    // Check grid structure
    const gridInfo = this.getGridDimensions(container);
    if (gridInfo.columns === 0 && gridInfo.rows === 0) {
      issues.push('Grid structure not detectable');
      recommendations.push('Ensure grid has explicit template columns/rows');
    }

    return {
      passed: issues.length === 0,
      issues,
      recommendations,
      score: Math.max(0, 100 - (issues.length * 20))
    };
  }

  private auditFocusManagement(container: HTMLElement): AuditResult {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Check focus indicators
    const items = Array.from(container.children) as HTMLElement[];
    const itemsWithFocusStyles = items.filter(item => {
      const computedStyle = getComputedStyle(item, ':focus');
      return computedStyle.outline !== 'none' ||
             computedStyle.boxShadow !== 'none' ||
             computedStyle.backgroundColor !== getComputedStyle(item).backgroundColor;
    });

    if (itemsWithFocusStyles.length < items.length * 0.5) {
      issues.push('Many items lack visible focus indicators');
      recommendations.push('Ensure all focusable items have visible focus styles');
    }

    return {
      passed: issues.length === 0,
      issues,
      recommendations,
      score: Math.max(0, 100 - (issues.length * 25))
    };
  }

  private auditColorContrast(container: HTMLElement): AuditResult {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Basic color contrast check (simplified)
    const items = Array.from(container.children) as HTMLElement[];
    items.forEach((item, index) => {
      const computedStyle = getComputedStyle(item);
      const backgroundColor = computedStyle.backgroundColor;
      const color = computedStyle.color;

      // This is a simplified check - in practice, you'd use a proper contrast calculation
      if (backgroundColor === 'rgba(0, 0, 0, 0)' && color === 'rgb(0, 0, 0)') {
        recommendations.push(`Consider checking color contrast for item ${index + 1}`);
      }
    });

    return {
      passed: issues.length === 0,
      issues,
      recommendations,
      score: 90 // Simplified scoring
    };
  }

  private calculateAccessibilityScore(details: AccessibilityAuditDetails): number {
    const scores = [
      details.ariaAttributes.score,
      details.keyboardNavigation.score,
      details.screenReaderSupport.score,
      details.focusManagement.score,
      details.colorContrast.score
    ];

    return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  }

  private getAccessibilityGuidelines(): AccessibilityGuideline[] {
    return [
      {
        id: 'wcag-2.1.1',
        title: 'Keyboard Navigation',
        description: 'All functionality must be available via keyboard',
        level: 'A',
        techniques: ['Using tabindex', 'Arrow key navigation', 'Enter/Space activation']
      },
      {
        id: 'wcag-4.1.2',
        title: 'Name, Role, Value',
        description: 'UI components must have accessible names and roles',
        level: 'A',
        techniques: ['ARIA roles', 'ARIA labels', 'ARIA properties']
      },
      {
        id: 'wcag-2.4.3',
        title: 'Focus Order',
        description: 'Focus order must be logical and meaningful',
        level: 'A',
        techniques: ['Tabindex management', 'DOM order', 'Focus indicators']
      }
    ];
  }

  private generateImplementationGuide(audit: AccessibilityAuditResult): ImplementationGuide {
    return {
      priority: audit.score < 70 ? 'high' : audit.score < 90 ? 'medium' : 'low',
      steps: [
        'Add proper ARIA roles and attributes',
        'Implement keyboard navigation',
        'Add focus management',
        'Test with screen readers',
        'Validate color contrast'
      ],
      codeExamples: [
        {
          title: 'Basic Grid Setup',
          code: `
<div role="grid" aria-label="Data grid" aria-colcount="3" aria-rowcount="4">
  <div role="gridcell" aria-colindex="1" aria-rowindex="1" tabindex="0">Cell 1</div>
  <div role="gridcell" aria-colindex="2" aria-rowindex="1" tabindex="-1">Cell 2</div>
  <!-- More cells... -->
</div>
          `
        }
      ]
    };
  }

  private generateTestingGuide(): TestingGuide {
    return {
      automated: [
        'Run axe-core accessibility tests',
        'Use WAVE browser extension',
        'Check with Lighthouse accessibility audit'
      ],
      manual: [
        'Navigate using only keyboard',
        'Test with screen reader (NVDA, JAWS, VoiceOver)',
        'Verify focus indicators are visible',
        'Check color contrast ratios'
      ],
      tools: [
        'axe DevTools',
        'WAVE',
        'Lighthouse',
        'Color Contrast Analyzer',
        'Screen readers'
      ]
    };
  }

  private getAccessibilityResources(): AccessibilityResource[] {
    return [
      {
        title: 'WCAG 2.1 Guidelines',
        url: 'https://www.w3.org/WAI/WCAG21/quickref/',
        description: 'Complete WCAG 2.1 quick reference'
      },
      {
        title: 'ARIA Authoring Practices',
        url: 'https://www.w3.org/WAI/ARIA/apg/',
        description: 'WAI-ARIA authoring practices guide'
      },
      {
        title: 'Grid Pattern Examples',
        url: 'https://www.w3.org/WAI/ARIA/apg/patterns/grid/',
        description: 'ARIA grid pattern implementation examples'
      }
    ];
  }
}

// Accessibility Manager Class
class AccessibilityManager {
  private container: HTMLElement;
  private config: AccessibilityManagerConfig;
  private features: AccessibilityFeature[] = [];
  private isInitialized: boolean = false;

  constructor(container: HTMLElement, config: AccessibilityManagerConfig) {
    this.container = container;
    this.config = config;
  }

  initialize(): void {
    if (this.isInitialized) return;

    // Apply ARIA attributes
    this.config.ariaAttributes.forEach(attr => {
      attr.element.setAttribute(attr.attribute, attr.value);
    });

    // Initialize features
    this.features = this.config.features;
    this.isInitialized = true;
  }

  destroy(): void {
    if (!this.isInitialized) return;

    // Clean up features
    this.features.forEach(feature => {
      if (feature.cleanup) {
        feature.cleanup();
      }
    });

    // Remove ARIA attributes
    this.config.ariaAttributes.forEach(attr => {
      attr.element.removeAttribute(attr.attribute);
    });

    this.features = [];
    this.isInitialized = false;
  }

  updateAriaAttributes(updates: AriaAttribute[]): void {
    updates.forEach(update => {
      update.element.setAttribute(update.attribute, update.value);
    });
  }

  announceChange(message: string): void {
    const liveRegion = this.container.querySelector('[aria-live]') as HTMLElement;
    if (liveRegion) {
      liveRegion.textContent = message;
    }
  }
}

// Supporting interfaces and types
interface GridAccessibilityConfig {
  enableAriaAttributes?: boolean;
  enableKeyboardNavigation?: boolean;
  enableScreenReaderSupport?: boolean;
  enableFocusManagement?: boolean;
  announceChanges?: boolean;
  keyboardShortcuts?: KeyboardShortcuts;
}

interface KeyboardShortcuts {
  moveUp: string[];
  moveDown: string[];
  moveLeft: string[];
  moveRight: string[];
  moveToStart: string[];
  moveToEnd: string[];
  moveToFirstRow: string[];
  moveToLastRow: string[];
  selectItem: string[];
  selectMultiple: string[];
  selectRange: string[];
}

interface AccessibilityFeature {
  type: string;
  handler?: EventListener;
  observer?: MutationObserver;
  liveRegion?: HTMLElement;
  announcementRegion?: HTMLElement;
  cleanup: () => void;
}

interface AriaAttribute {
  element: HTMLElement;
  attribute: string;
  value: string;
}

interface AccessibilityManagerConfig {
  features: AccessibilityFeature[];
  ariaAttributes: AriaAttribute[];
  navigationMode: 'cell' | 'row' | 'column';
  keyboardShortcuts: KeyboardShortcuts;
}

interface GridDimensions {
  columns: number;
  rows: number;
}

interface GridPosition {
  column: number;
  row: number;
}

interface AccessibilityAuditResult {
  containerSelector: string;
  issues: string[];
  recommendations: string[];
  score: number;
  details: AccessibilityAuditDetails;
  generatedAt: number;
}

interface AccessibilityAuditDetails {
  ariaAttributes: AuditResult;
  keyboardNavigation: AuditResult;
  screenReaderSupport: AuditResult;
  focusManagement: AuditResult;
  colorContrast: AuditResult;
}

interface AuditResult {
  passed: boolean;
  issues: string[];
  recommendations: string[];
  score: number;
}

interface AccessibilityReport {
  containerSelector: string;
  audit: AccessibilityAuditResult;
  guidelines: AccessibilityGuideline[];
  implementation: ImplementationGuide;
  testing: TestingGuide;
  resources: AccessibilityResource[];
  generatedAt: number;
}

interface AccessibilityGuideline {
  id: string;
  title: string;
  description: string;
  level: 'A' | 'AA' | 'AAA';
  techniques: string[];
}

interface ImplementationGuide {
  priority: 'low' | 'medium' | 'high';
  steps: string[];
  codeExamples: CodeExample[];
}

interface CodeExample {
  title: string;
  code: string;
}

interface TestingGuide {
  automated: string[];
  manual: string[];
  tools: string[];
}

interface AccessibilityResource {
  title: string;
  url: string;
  description: string;
}

// Utility functions
export function createGridAccessibilityManager(
  support: EnhancedModernCSSSupport,
  config?: GridAccessibilityConfig
): GridAccessibilityManager {
  return new GridAccessibilityManager(support, config);
}

export function enableGridAccessibility(
  containerSelector: string,
  support: EnhancedModernCSSSupport,
  options?: GridAccessibilityOptions
): GridAccessibilityResult {
  const manager = new GridAccessibilityManager(support);
  return manager.enableAccessibility(containerSelector, options);
}

export function auditGridAccessibility(
  containerSelector: string,
  support: EnhancedModernCSSSupport
): AccessibilityAuditResult {
  const manager = new GridAccessibilityManager(support);
  return manager.auditAccessibility(containerSelector);
}

export function generateAccessibilityReport(
  containerSelector: string,
  support: EnhancedModernCSSSupport
): AccessibilityReport {
  const manager = new GridAccessibilityManager(support);
  return manager.generateAccessibilityReport(containerSelector);
}
