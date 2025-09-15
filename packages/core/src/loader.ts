import { readFileSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { Theme, ResolvedTheme } from './types';

export class ThemeLoader {
  private loadedThemes = new Map<string, Theme>();

  async loadTheme(filePath: string): Promise<Theme> {
    const absolutePath = resolve(filePath);

    if (this.loadedThemes.has(absolutePath)) {
      return this.loadedThemes.get(absolutePath)!;
    }

    if (!existsSync(absolutePath)) {
      throw new Error(`Theme file not found: ${absolutePath}`);
    }

    try {
      const content = readFileSync(absolutePath, 'utf8');
      const theme: Theme = JSON.parse(content);

      // Validate basic structure
      if (!theme.metadata || !theme.tokens) {
        throw new Error('Invalid theme structure: missing metadata or tokens');
      }

      this.loadedThemes.set(absolutePath, theme);
      return theme;
    } catch (error) {
      throw new Error(`Failed to load theme from ${absolutePath}: ${error}`);
    }
  }

  async resolveTheme(theme: Theme, basePath?: string): Promise<ResolvedTheme> {
    const resolved: ResolvedTheme = {
      ...theme,
      _resolved: true,
      _parentThemes: []
    };

    // Handle theme inheritance
    if (theme.extends) {
      const parentPath = basePath
        ? resolve(dirname(basePath), theme.extends)
        : resolve(theme.extends);

      const parentTheme = await this.loadTheme(parentPath);
      const resolvedParent = await this.resolveTheme(parentTheme, parentPath);

      // Merge parent theme tokens
      resolved.tokens = this.mergeTokens(resolvedParent.tokens, theme.tokens);
      resolved._parentThemes = [...resolvedParent._parentThemes, parentPath];
    }

    return resolved;
  }

  private mergeTokens(parent: any, child: any): any {
    const merged = { ...parent };

    for (const [key, value] of Object.entries(child)) {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        merged[key] = this.mergeTokens(merged[key] || {}, value);
      } else {
        merged[key] = value;
      }
    }

    return merged;
  }

  clearCache(): void {
    this.loadedThemes.clear();
  }

  getCachedThemes(): string[] {
    return Array.from(this.loadedThemes.keys());
  }
}
