import { ThemeDefinition, ThemeExport } from '../types';
import { createThemeBuilder } from '@saas-theme/core';
import type { Theme } from '@saas-theme/core';

export class StorybookThemeLoader {
  private themeBuilder = createThemeBuilder();
  private loadedThemes = new Map<string, Theme>();
  private currentThemeLink: HTMLLinkElement | null = null;

  /**
   * Load and apply a theme to the Storybook preview
   */
  async loadTheme(themeDefinition: ThemeDefinition): Promise<void> {
    try {
      // Remove existing theme
      this.removeCurrentTheme();

      // Load theme from file or use cached version
      let theme = this.loadedThemes.get(themeDefinition.id);
      if (!theme) {
        theme = await this.themeBuilder.loadTheme(themeDefinition.path);
        this.loadedThemes.set(themeDefinition.id, theme);
      }

      // Resolve theme with inheritance
      const resolvedTheme = await this.themeBuilder.resolveTheme(theme);

      // Generate CSS
      const css = await this.themeBuilder.buildCSS(resolvedTheme, {
        outputDir: '',
        format: 'css',
        minify: false,
        prefix: '--'
      });

      // Apply CSS to preview
      this.applyCSSToPreview(css, themeDefinition.id);

      // Notify listeners
      this.notifyThemeChanged(themeDefinition.id);

    } catch (error) {
      console.error('Failed to load theme:', error);
      this.notifyThemeError(themeDefinition.id, error as Error);
      throw error;
    }
  }

  /**
   * Get available themes from a directory
   */
  async discoverThemes(themesPath: string): Promise<ThemeDefinition[]> {
    // In a real implementation, this would scan the filesystem
    // For now, return example themes
    return [
      {
        id: 'base',
        name: 'Base Theme',
        description: 'Default theme with blue primary colors',
        path: `${themesPath}/base.json`,
        author: 'SaaS Theme Team',
        tags: ['default', 'blue'],
        version: '1.0.0'
      },
      {
        id: 'client-a',
        name: 'Client A Theme',
        description: 'Red and warm color palette',
        path: `${themesPath}/client-a.json`,
        author: 'Client A Design Team',
        tags: ['client', 'red', 'warm'],
        version: '1.0.0'
      },
      {
        id: 'client-b',
        name: 'Client B Theme',
        description: 'Purple and dark color scheme',
        path: `${themesPath}/client-b.json`,
        author: 'Client B Design Team',
        tags: ['client', 'purple', 'dark'],
        version: '1.0.0'
      }
    ];
  }

  /**
   * Export theme as downloadable package
   */
  async exportTheme(themeDefinition: ThemeDefinition): Promise<ThemeExport> {
    const theme = this.loadedThemes.get(themeDefinition.id);
    if (!theme) {
      throw new Error(`Theme ${themeDefinition.id} not loaded`);
    }

    const resolvedTheme = await this.themeBuilder.resolveTheme(theme);
    const css = await this.themeBuilder.buildCSS(resolvedTheme, {
      outputDir: '',
      format: 'css',
      minify: true,
      prefix: '--'
    });

    return {
      theme,
      css,
      metadata: {
        exportedAt: Date.now(),
        version: themeDefinition.version || '1.0.0'
      }
    };
  }

  /**
   * Validate theme for accessibility and schema compliance
   */
  async validateTheme(themeDefinition: ThemeDefinition): Promise<{
    valid: boolean;
    errors: string[];
    warnings: string[];
  }> {
    try {
      const theme = await this.themeBuilder.loadTheme(themeDefinition.path);
      const resolvedTheme = await this.themeBuilder.resolveTheme(theme);
      const result = await this.themeBuilder.validateTheme(resolvedTheme);

      return {
        valid: result.valid,
        errors: result.errors.map(e => e.message),
        warnings: result.warnings.map(w => w.message)
      };
    } catch (error) {
      return {
        valid: false,
        errors: [(error as Error).message],
        warnings: []
      };
    }
  }

  /**
   * Apply CSS to the Storybook preview iframe
   */
  private applyCSSToPreview(css: string, themeId: string): void {
    // Create style element
    const style = document.createElement('style');
    style.setAttribute('data-theme-id', themeId);
    style.textContent = css;

    // Add to preview document
    const previewDocument = this.getPreviewDocument();
    if (previewDocument) {
      previewDocument.head.appendChild(style);
      this.currentThemeLink = style as any; // Type assertion for consistency
    } else {
      // Fallback: add to current document
      document.head.appendChild(style);
      this.currentThemeLink = style as any;
    }
  }

  /**
   * Remove currently applied theme
   */
  private removeCurrentTheme(): void {
    if (this.currentThemeLink) {
      this.currentThemeLink.remove();
      this.currentThemeLink = null;
    }

    // Also remove any existing theme styles
    const previewDocument = this.getPreviewDocument();
    const document = previewDocument || window.document;

    const existingStyles = document.querySelectorAll('style[data-theme-id]');
    existingStyles.forEach(style => style.remove());
  }

  /**
   * Get the preview iframe document
   */
  private getPreviewDocument(): Document | null {
    try {
      const previewIframe = window.parent.document.getElementById('storybook-preview-iframe') as HTMLIFrameElement;
      return previewIframe?.contentDocument || null;
    } catch {
      return null;
    }
  }

  /**
   * Notify theme change listeners
   */
  private notifyThemeChanged(themeId: string): void {
    window.dispatchEvent(new CustomEvent('saas-theme-changed', {
      detail: { themeId }
    }));
  }

  /**
   * Notify theme error listeners
   */
  private notifyThemeError(themeId: string, error: Error): void {
    window.dispatchEvent(new CustomEvent('saas-theme-error', {
      detail: { themeId, error: error.message }
    }));
  }

  /**
   * Clear all cached themes
   */
  clearCache(): void {
    this.loadedThemes.clear();
  }

  /**
   * Get currently loaded theme IDs
   */
  getLoadedThemeIds(): string[] {
    return Array.from(this.loadedThemes.keys());
  }
}

// Singleton instance
export const themeLoader = new StorybookThemeLoader();
