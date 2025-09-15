import { ThemeLoader } from './loader';
import { ThemeValidator } from './validator';
import { CSSGenerator } from './generator';
import {
  Theme,
  ResolvedTheme,
  AccessibilityConfig,
  ValidationResult,
  BuildOptions,
  CSSVariables,
  ThemeBuilder as IThemeBuilder
} from './types';

export class ThemeBuilder implements IThemeBuilder {
  private loader: ThemeLoader;
  private validator: ThemeValidator;
  private generator: CSSGenerator;

  constructor() {
    this.loader = new ThemeLoader();
    this.validator = new ThemeValidator();
    this.generator = new CSSGenerator();
  }

  async loadTheme(filePath: string): Promise<Theme> {
    return this.loader.loadTheme(filePath);
  }

  async resolveTheme(theme: Theme, basePath?: string): Promise<ResolvedTheme> {
    return this.loader.resolveTheme(theme, basePath);
  }

  async validateTheme(theme: Theme, accessibilityConfig?: AccessibilityConfig): Promise<ValidationResult> {
    return this.validator.validateTheme(theme, accessibilityConfig);
  }

  async buildCSS(theme: ResolvedTheme, options: BuildOptions): Promise<string> {
    return this.generator.buildCSS(theme, options);
  }

  generateVariables(theme: ResolvedTheme, prefix?: string): CSSVariables {
    const { light } = this.generator.generateVariables(theme, prefix);
    return light;
  }

  async buildThemeFromFile(
    filePath: string,
    options: BuildOptions,
    accessibilityConfig?: AccessibilityConfig
  ): Promise<{ css: string; validation: ValidationResult }> {
    // Load and resolve theme
    const theme = await this.loadTheme(filePath);
    const resolvedTheme = await this.resolveTheme(theme, filePath);

    // Validate theme
    const validation = await this.validateTheme(resolvedTheme, accessibilityConfig);

    // Build CSS regardless of validation (warnings don't prevent build)
    const css = await this.buildCSS(resolvedTheme, options);

    return { css, validation };
  }

  clearCache(): void {
    this.loader.clearCache();
  }

  getCachedThemes(): string[] {
    return this.loader.getCachedThemes();
  }
}
