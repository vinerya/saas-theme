import type {
  EnhancedModernCSSSupport,
  ColorAccessibilityValidation,
  WCAGLevel
} from './types';

/**
 * Color Accessibility Validation
 * Provides comprehensive WCAG-compliant color accessibility validation,
 * contrast checking, and color blindness simulation.
 */
export class ColorAccessibilityValidator {
  private support: EnhancedModernCSSSupport;
  private cache: Map<string, ValidationResult> = new Map();
  private config: AccessibilityValidationConfig;

  constructor(support: EnhancedModernCSSSupport, config: AccessibilityValidationConfig = {}) {
    this.support = support;
    this.config = {
      cacheResults: config.cacheResults !== false,
      wcagLevel: config.wcagLevel || 'AA',
      includeColorBlindness: config.includeColorBlindness !== false,
      includeLowVision: config.includeLowVision !== false,
      generateSuggestions: config.generateSuggestions !== false,
      ...config
    };
  }

  /**
   * Validate color contrast according to WCAG guidelines
   */
  validateContrast(
    foreground: string,
    background: string,
    options: ContrastValidationOptions = {}
  ): ContrastValidationResult {
    const cacheKey = `contrast-${foreground}-${background}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.contrast!;
    }

    const contrast = this.calculateContrast(foreground, background);
    const textSize = options.textSize || 'normal';
    const wcagLevel = options.wcagLevel || this.config.wcagLevel!;

    // WCAG contrast requirements
    const requirements = this.getContrastRequirements(textSize, wcagLevel);

    const result: ContrastValidationResult = {
      contrast,
      foreground,
      background,
      textSize,
      wcagLevel,
      passes: {
        AA: contrast >= requirements.AA,
        AAA: contrast >= requirements.AAA
      },
      requirements,
      rating: this.getContrastRating(contrast, requirements),
      suggestions: this.config.generateSuggestions ?
        this.generateContrastSuggestions(foreground, background, contrast, requirements) :
        []
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        contrast: result,
        timestamp: Date.now()
      });
    }

    return result;
  }

  /**
   * Validate color palette accessibility
   */
  validatePalette(
    colors: string[],
    options: PaletteValidationOptions = {}
  ): PaletteValidationResult {
    const cacheKey = `palette-${colors.join(',')}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.palette!;
    }

    const contrastMatrix: ContrastPair[][] = [];
    const issues: AccessibilityIssue[] = [];
    const warnings: AccessibilityWarning[] = [];
    let overallCompliance = true;

    // Check all color combinations
    for (let i = 0; i < colors.length; i++) {
      contrastMatrix[i] = [];
      for (let j = 0; j < colors.length; j++) {
        if (i !== j) {
          const contrastResult = this.validateContrast(colors[i], colors[j], options);
          contrastMatrix[i][j] = {
            color1: colors[i],
            color2: colors[j],
            contrast: contrastResult.contrast,
            wcagAA: contrastResult.passes.AA,
            wcagAAA: contrastResult.passes.AAA
          };

          if (!contrastResult.passes.AA) {
            overallCompliance = false;
            issues.push({
              type: 'low-contrast',
              severity: 'high',
              message: `Low contrast between ${colors[i]} and ${colors[j]} (${contrastResult.contrast.toFixed(2)}:1)`,
              colors: [colors[i], colors[j]],
              suggestions: contrastResult.suggestions
            });
          }
        }
      }
    }

    // Color blindness validation
    let colorBlindnessCompliance = true;
    const colorBlindnessResults: ColorBlindnessValidation[] = [];

    if (this.config.includeColorBlindness) {
      const colorBlindnessTypes: ColorBlindnessType[] = ['deuteranopia', 'protanopia', 'tritanopia'];

      for (const type of colorBlindnessTypes) {
        const simulatedColors = colors.map(color => this.simulateColorBlindness(color, type));
        const uniqueSimulated = new Set(simulatedColors);

        const result: ColorBlindnessValidation = {
          type,
          originalColors: colors,
          simulatedColors,
          distinguishable: uniqueSimulated.size === colors.length,
          similarityScore: this.calculateColorSimilarity(simulatedColors)
        };

        colorBlindnessResults.push(result);

        if (!result.distinguishable) {
          colorBlindnessCompliance = false;
          issues.push({
            type: 'color-blindness',
            severity: 'medium',
            message: `Colors may not be distinguishable for ${type} users`,
            colors: colors,
            suggestions: [`Consider using different hues or adding patterns/textures for ${type}`]
          });
        }
      }
    }

    // Low vision validation
    let lowVisionCompliance = true;
    const lowVisionResults: LowVisionValidation[] = [];

    if (this.config.includeLowVision) {
      const lowVisionConditions: LowVisionCondition[] = [
        'cataracts',
        'glaucoma',
        'macular-degeneration',
        'diabetic-retinopathy'
      ];

      for (const condition of lowVisionConditions) {
        const simulatedColors = colors.map(color => this.simulateLowVision(color, condition));
        const contrastLoss = this.calculateContrastLoss(colors, simulatedColors);

        const result: LowVisionValidation = {
          condition,
          originalColors: colors,
          simulatedColors,
          contrastLoss,
          acceptable: contrastLoss < 0.3 // Less than 30% contrast loss
        };

        lowVisionResults.push(result);

        if (!result.acceptable) {
          lowVisionCompliance = false;
          warnings.push({
            type: 'low-vision',
            severity: 'medium',
            message: `Significant contrast loss for ${condition} users (${(contrastLoss * 100).toFixed(1)}%)`,
            colors: colors,
            suggestions: [`Consider higher contrast alternatives for ${condition} accessibility`]
          });
        }
      }
    }

    const result: PaletteValidationResult = {
      colors,
      contrastMatrix,
      overallCompliance,
      colorBlindnessCompliance,
      lowVisionCompliance,
      colorBlindnessResults,
      lowVisionResults,
      issues,
      warnings,
      recommendations: this.generatePaletteRecommendations(issues, warnings),
      score: this.calculateAccessibilityScore(overallCompliance, colorBlindnessCompliance, lowVisionCompliance, issues.length)
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        palette: result,
        timestamp: Date.now()
      });
    }

    return result;
  }

  /**
   * Generate accessible color suggestions
   */
  generateAccessibleColors(
    baseColor: string,
    targetContrast: number = 4.5,
    options: ColorSuggestionOptions = {}
  ): ColorSuggestionResult {
    const suggestions: ColorSuggestion[] = [];
    const baseHSL = this.parseColorToHSL(baseColor);

    // Generate lighter variations
    for (let lightness = baseHSL.l + 10; lightness <= 95; lightness += 5) {
      const candidate = this.hslToString({ ...baseHSL, l: lightness });
      const contrast = this.calculateContrast(baseColor, candidate);

      if (contrast >= targetContrast) {
        suggestions.push({
          color: candidate,
          contrast,
          type: 'lighter',
          hslAdjustment: { l: lightness - baseHSL.l }
        });
      }
    }

    // Generate darker variations
    for (let lightness = baseHSL.l - 10; lightness >= 5; lightness -= 5) {
      const candidate = this.hslToString({ ...baseHSL, l: lightness });
      const contrast = this.calculateContrast(baseColor, candidate);

      if (contrast >= targetContrast) {
        suggestions.push({
          color: candidate,
          contrast,
          type: 'darker',
          hslAdjustment: { l: lightness - baseHSL.l }
        });
      }
    }

    // Generate saturation variations
    if (options.includeSaturationVariations !== false) {
      for (let saturation = Math.max(0, baseHSL.s - 20); saturation <= Math.min(100, baseHSL.s + 20); saturation += 10) {
        if (saturation === baseHSL.s) continue;

        const candidate = this.hslToString({ ...baseHSL, s: saturation });
        const contrast = this.calculateContrast(baseColor, candidate);

        if (contrast >= targetContrast) {
          suggestions.push({
            color: candidate,
            contrast,
            type: 'saturation-adjusted',
            hslAdjustment: { s: saturation - baseHSL.s }
          });
        }
      }
    }

    // Sort by contrast ratio (highest first)
    suggestions.sort((a, b) => b.contrast - a.contrast);

    return {
      baseColor,
      targetContrast,
      suggestions: suggestions.slice(0, options.maxSuggestions || 10),
      bestSuggestion: suggestions[0] || null
    };
  }

  /**
   * Validate theme accessibility
   */
  validateThemeAccessibility(
    theme: Record<string, any>,
    options: ThemeValidationOptions = {}
  ): ThemeAccessibilityResult {
    const results: Record<string, PaletteValidationResult> = {};
    const overallIssues: AccessibilityIssue[] = [];
    const overallWarnings: AccessibilityWarning[] = [];
    let overallScore = 0;
    let categoryCount = 0;

    // Validate each color category
    Object.entries(theme).forEach(([category, colors]) => {
      if (Array.isArray(colors)) {
        const categoryResult = this.validatePalette(colors, options);
        results[category] = categoryResult;

        overallIssues.push(...categoryResult.issues.map(issue => ({
          ...issue,
          category
        })));

        overallWarnings.push(...categoryResult.warnings.map(warning => ({
          ...warning,
          category
        })));

        overallScore += categoryResult.score;
        categoryCount++;
      } else if (typeof colors === 'object' && colors !== null) {
        // Handle nested color objects
        const flatColors = this.flattenColorObject(colors);
        if (flatColors.length > 0) {
          const categoryResult = this.validatePalette(flatColors, options);
          results[category] = categoryResult;

          overallIssues.push(...categoryResult.issues.map(issue => ({
            ...issue,
            category
          })));

          overallWarnings.push(...categoryResult.warnings.map(warning => ({
            ...warning,
            category
          })));

          overallScore += categoryResult.score;
          categoryCount++;
        }
      }
    });

    const averageScore = categoryCount > 0 ? overallScore / categoryCount : 0;

    return {
      theme,
      categoryResults: results,
      overallScore: averageScore,
      overallIssues,
      overallWarnings,
      recommendations: this.generateThemeRecommendations(overallIssues, overallWarnings, averageScore),
      compliance: {
        wcag: overallIssues.filter(issue => issue.type === 'low-contrast').length === 0,
        colorBlindness: overallIssues.filter(issue => issue.type === 'color-blindness').length === 0,
        lowVision: overallWarnings.filter(warning => warning.type === 'low-vision').length === 0
      }
    };
  }

  /**
   * Clear validation cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private methods

  private calculateContrast(color1: string, color2: string): number {
    const getLuminance = (color: string): number => {
      const rgb = this.parseColorToRGB(color);

      const sRGB = [rgb.r, rgb.g, rgb.b].map(c => {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });

      return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
    };

    const lum1 = getLuminance(color1);
    const lum2 = getLuminance(color2);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);

    return (brightest + 0.05) / (darkest + 0.05);
  }

  private getContrastRequirements(textSize: TextSize, wcagLevel: WCAGLevel): ContrastRequirements {
    const requirements: Record<TextSize, Record<WCAGLevel, ContrastRequirements>> = {
      'normal': {
        'AA': { AA: 4.5, AAA: 7 },
        'AAA': { AA: 4.5, AAA: 7 }
      },
      'large': {
        'AA': { AA: 3, AAA: 4.5 },
        'AAA': { AA: 3, AAA: 4.5 }
      },
      'small': {
        'AA': { AA: 4.5, AAA: 7 },
        'AAA': { AA: 4.5, AAA: 7 }
      }
    };

    return requirements[textSize][wcagLevel];
  }

  private getContrastRating(contrast: number, requirements: ContrastRequirements): ContrastRating {
    if (contrast >= requirements.AAA) return 'excellent';
    if (contrast >= requirements.AA) return 'good';
    if (contrast >= 3) return 'fair';
    return 'poor';
  }

  private generateContrastSuggestions(
    foreground: string,
    background: string,
    currentContrast: number,
    requirements: ContrastRequirements
  ): string[] {
    const suggestions: string[] = [];

    if (currentContrast < requirements.AA) {
      suggestions.push(`Current contrast ratio is ${currentContrast.toFixed(2)}:1, needs to be at least ${requirements.AA}:1`);

      const foregroundHSL = this.parseColorToHSL(foreground);
      const backgroundHSL = this.parseColorToHSL(background);

      if (foregroundHSL.l > backgroundHSL.l) {
        suggestions.push('Try making the foreground color darker or the background color lighter');
      } else {
        suggestions.push('Try making the foreground color lighter or the background color darker');
      }

      suggestions.push('Consider using a different color combination with higher natural contrast');
    }

    return suggestions;
  }

  private simulateColorBlindness(color: string, type: ColorBlindnessType): string {
    const rgb = this.parseColorToRGB(color);

    // Color blindness simulation matrices
    const matrices: Record<ColorBlindnessType, number[][]> = {
      'deuteranopia': [
        [0.625, 0.375, 0],
        [0.7, 0.3, 0],
        [0, 0.3, 0.7]
      ],
      'protanopia': [
        [0.567, 0.433, 0],
        [0.558, 0.442, 0],
        [0, 0.242, 0.758]
      ],
      'tritanopia': [
        [0.95, 0.05, 0],
        [0, 0.433, 0.567],
        [0, 0.475, 0.525]
      ]
    };

    const matrix = matrices[type];
    const r = Math.round(rgb.r * matrix[0][0] + rgb.g * matrix[0][1] + rgb.b * matrix[0][2]);
    const g = Math.round(rgb.r * matrix[1][0] + rgb.g * matrix[1][1] + rgb.b * matrix[1][2]);
    const b = Math.round(rgb.r * matrix[2][0] + rgb.g * matrix[2][1] + rgb.b * matrix[2][2]);

    return `rgb(${Math.max(0, Math.min(255, r))}, ${Math.max(0, Math.min(255, g))}, ${Math.max(0, Math.min(255, b))})`;
  }

  private simulateLowVision(color: string, condition: LowVisionCondition): string {
    const hsl = this.parseColorToHSL(color);

    // Simulate different low vision conditions
    switch (condition) {
      case 'cataracts':
        // Reduce contrast and add yellow tint
        return this.hslToString({
          h: Math.min(60, hsl.h + 10),
          s: Math.max(0, hsl.s - 20),
          l: hsl.l > 50 ? Math.min(100, hsl.l + 10) : Math.max(0, hsl.l - 10)
        });

      case 'glaucoma':
        // Reduce overall brightness
        return this.hslToString({
          ...hsl,
          l: Math.max(0, hsl.l - 15)
        });

      case 'macular-degeneration':
        // Reduce saturation and contrast
        return this.hslToString({
          ...hsl,
          s: Math.max(0, hsl.s - 30),
          l: hsl.l > 50 ? Math.max(50, hsl.l - 10) : Math.min(50, hsl.l + 10)
        });

      case 'diabetic-retinopathy':
        // Reduce contrast and add slight blur effect (simulated by desaturation)
        return this.hslToString({
          ...hsl,
          s: Math.max(0, hsl.s - 25),
          l: hsl.l > 50 ? Math.max(30, hsl.l - 20) : Math.min(70, hsl.l + 20)
        });

      default:
        return color;
    }
  }

  private calculateColorSimilarity(colors: string[]): number {
    if (colors.length < 2) return 1;

    let totalSimilarity = 0;
    let comparisons = 0;

    for (let i = 0; i < colors.length; i++) {
      for (let j = i + 1; j < colors.length; j++) {
        const hsl1 = this.parseColorToHSL(colors[i]);
        const hsl2 = this.parseColorToHSL(colors[j]);

        const hueDiff = Math.min(Math.abs(hsl1.h - hsl2.h), 360 - Math.abs(hsl1.h - hsl2.h));
        const satDiff = Math.abs(hsl1.s - hsl2.s);
        const lightDiff = Math.abs(hsl1.l - hsl2.l);

        const similarity = 1 - ((hueDiff / 180) + (satDiff / 100) + (lightDiff / 100)) / 3;
        totalSimilarity += similarity;
        comparisons++;
      }
    }

    return comparisons > 0 ? totalSimilarity / comparisons : 0;
  }

  private calculateContrastLoss(originalColors: string[], simulatedColors: string[]): number {
    if (originalColors.length !== simulatedColors.length) return 0;

    let totalLoss = 0;
    let comparisons = 0;

    for (let i = 0; i < originalColors.length; i++) {
      for (let j = i + 1; j < originalColors.length; j++) {
        const originalContrast = this.calculateContrast(originalColors[i], originalColors[j]);
        const simulatedContrast = this.calculateContrast(simulatedColors[i], simulatedColors[j]);

        const loss = Math.max(0, (originalContrast - simulatedContrast) / originalContrast);
        totalLoss += loss;
        comparisons++;
      }
    }

    return comparisons > 0 ? totalLoss / comparisons : 0;
  }

  private generatePaletteRecommendations(
    issues: AccessibilityIssue[],
    warnings: AccessibilityWarning[]
  ): string[] {
    const recommendations: string[] = [];

    const contrastIssues = issues.filter(issue => issue.type === 'low-contrast');
    if (contrastIssues.length > 0) {
      recommendations.push(`Address ${contrastIssues.length} contrast issues to meet WCAG guidelines`);
      recommendations.push('Consider using darker/lighter color variations for better contrast');
    }

    const colorBlindnessIssues = issues.filter(issue => issue.type === 'color-blindness');
    if (colorBlindnessIssues.length > 0) {
      recommendations.push('Add patterns, textures, or icons to distinguish colors for color blind users');
      recommendations.push('Consider using color combinations that work for all types of color blindness');
    }

    const lowVisionWarnings = warnings.filter(warning => warning.type === 'low-vision');
    if (lowVisionWarnings.length > 0) {
      recommendations.push('Increase contrast ratios to support users with low vision conditions');
      recommendations.push('Consider providing high contrast theme alternatives');
    }

    return recommendations;
  }

  private generateThemeRecommendations(
    issues: AccessibilityIssue[],
    warnings: AccessibilityWarning[],
    score: number
  ): string[] {
    const recommendations: string[] = [];

    if (score < 0.7) {
      recommendations.push('Overall accessibility score is low - consider comprehensive color review');
    }

    const categoriesWithIssues = new Set(issues.map(issue => issue.category).filter(Boolean));
    if (categoriesWithIssues.size > 0) {
      recommendations.push(`Review color accessibility in: ${Array.from(categoriesWithIssues).join(', ')}`);
    }

    if (issues.length > warnings.length * 2) {
      recommendations.push('Focus on resolving critical accessibility issues before addressing warnings');
    }

    recommendations.push('Test your theme with actual users who have visual impairments');
    recommendations.push('Consider providing multiple theme variants (standard, high contrast, color blind friendly)');

    return recommendations;
  }

  private calculateAccessibilityScore(
    overallCompliance: boolean,
    colorBlindnessCompliance: boolean,
    lowVisionCompliance: boolean,
    issueCount: number
  ): number {
    let score = 1.0;

    if (!overallCompliance) score -= 0.4;
    if (!colorBlindnessCompliance) score -= 0.3;
    if (!lowVisionCompliance) score -= 0.2;

    // Reduce score based on number of issues
    score -= Math.min(0.3, issueCount * 0.05);

    return Math.max(0, score);
  }

  private flattenColorObject(obj: any): string[] {
    const colors: string[] = [];

    const traverse = (value: any) => {
      if (typeof value === 'string' && this.isValidColor(value)) {
        colors.push(value);
      } else if (Array.isArray(value)) {
        value.forEach(traverse);
      } else if (typeof value === 'object' && value !== null) {
        Object.values(value).forEach(traverse);
      }
    };

    traverse(obj);
    return colors;
  }

  private isValidColor(value: string): boolean {
    return /^#[0-9A-Fa-f]{6}$/.test(value) ||
           /^rgb\(\d+,\s*\d+,\s*\d+\)$/.test(value) ||
           /^hsl\(\d+,\s*\d+%,\s*\d+%\)$/.test(value);
  }

  private parseColorToHSL(color: string): HSLColor {
    if (color.startsWith('#')) {
      return this.hexToHSL(color);
    } else if (color.startsWith('rgb')) {
      return this.rgbToHSL(color);
    } else if (color.startsWith('hsl')) {
      return this.parseHSLString(color);
    }
    return { h: 0, s: 0, l: 0 };
  }

  private parseColorToRGB(color: string): RGBColor {
    if (color.startsWith('#')) {
      return this.hexToRGB(color);
    } else if (color.startsWith('rgb')) {
      return this.parseRGBString(color);
    } else if (color.startsWith('hsl')) {
      return this.hslToRGB(this.parseHSLString(color));
    }
    return { r: 0, g: 0, b: 0 };
  }

  private hexToHSL(hex: string): HSLColor {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const diff = max - min;
    const sum = max + min;
    const l = sum / 2;

    let h = 0;
    let s = 0;

    if (diff !== 0) {
      s = l > 0.5 ? diff / (2 - sum) : diff / sum;

      switch (max) {
        case r: h = ((g - b) / diff) + (g < b ? 6 : 0); break;
        case g: h = (b - r) / diff + 2; break;
        case b: h = (r - g) / diff + 4; break;
      }
      h /= 6;
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  private hexToRGB(hex: string): RGBColor {
    return {
      r: parseInt(hex.slice(1, 3), 16),
      g: parseInt(hex.slice(3, 5), 16),
      b: parseInt(hex.slice(5, 7), 16)
    };
  }

  private rgbToHSL(rgb: string): HSLColor {
    const match = rgb.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (!match) return { h: 0, s: 0, l: 0 };

    const r = parseInt(match[1]) / 255;
    const g = parseInt(match[2]) / 255;
    const b = parseInt(match[3]) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const diff = max - min;
    const sum = max + min;
    const l = sum / 2;

    let h = 0;
    let s = 0;

    if (diff !== 0) {
      s = l > 0.5 ? diff / (2 - sum) : diff / sum;

      switch (max) {
        case r: h = ((g - b) / diff) + (g < b ? 6 : 0); break;
        case g: h = (b - r) / diff + 2; break;
        case b: h = (r - g) / diff + 4; break;
      }
      h /= 6;
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  private parseRGBString(rgb: string): RGBColor {
    const match = rgb.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (!match) return { r: 0, g: 0, b: 0 };

    return {
      r: parseInt(match[1]),
      g: parseInt(match[2]),
      b: parseInt(match[3])
    };
  }

  private parseHSLString(hsl: string): HSLColor {
    const match = hsl.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
    if (!match) return { h: 0, s: 0, l: 0 };

    return {
      h: parseInt(match[1]),
      s: parseInt(match[2]),
      l: parseInt(match[3])
    };
  }

  private hslToString(hsl: HSLColor): string {
    return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
  }

  private hslToRGB(hsl: HSLColor): RGBColor {
    const h = hsl.h / 360;
    const s = hsl.s / 100;
    const l = hsl.l / 100;

    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };

    let r, g, b;

    if (s === 0) {
      r = g = b = l;
    } else {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1/3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1/3);
    }

    return {
      r: Math.round(r * 255),
      g: Math.round(g * 255),
      b: Math.round(b * 255)
    };
  }
}

// Supporting interfaces and types
interface AccessibilityValidationConfig {
  cacheResults?: boolean;
  wcagLevel?: WCAGLevel;
  includeColorBlindness?: boolean;
  includeLowVision?: boolean;
  generateSuggestions?: boolean;
}

interface ContrastValidationOptions {
  textSize?: TextSize;
  wcagLevel?: WCAGLevel;
}

interface PaletteValidationOptions extends ContrastValidationOptions {
  includeColorBlindness?: boolean;
  includeLowVision?: boolean;
}

interface ColorSuggestionOptions {
  includeSaturationVariations?: boolean;
  maxSuggestions?: number;
}

interface ThemeValidationOptions extends PaletteValidationOptions {}

interface ValidationResult {
  contrast?: ContrastValidationResult;
  palette?: PaletteValidationResult;
  timestamp: number;
}

interface ContrastValidationResult {
  contrast: number;
  foreground: string;
  background: string;
  textSize: TextSize;
  wcagLevel: WCAGLevel;
  passes: {
    AA: boolean;
    AAA: boolean;
  };
  requirements: ContrastRequirements;
  rating: ContrastRating;
  suggestions: string[];
}

interface PaletteValidationResult {
  colors: string[];
  contrastMatrix: ContrastPair[][];
  overallCompliance: boolean;
  colorBlindnessCompliance: boolean;
  lowVisionCompliance: boolean;
  colorBlindnessResults: ColorBlindnessValidation[];
  lowVisionResults: LowVisionValidation[];
  issues: AccessibilityIssue[];
  warnings: AccessibilityWarning[];
  recommendations: string[];
  score: number;
}

interface ColorSuggestionResult {
  baseColor: string;
  targetContrast: number;
  suggestions: ColorSuggestion[];
  bestSuggestion: ColorSuggestion | null;
}

interface ThemeAccessibilityResult {
  theme: Record<string, any>;
  categoryResults: Record<string, PaletteValidationResult>;
  overallScore: number;
  overallIssues: AccessibilityIssue[];
  overallWarnings: AccessibilityWarning[];
  recommendations: string[];
  compliance: {
    wcag: boolean;
    colorBlindness: boolean;
    lowVision: boolean;
  };
}

interface ContrastPair {
  color1: string;
  color2: string;
  contrast: number;
  wcagAA: boolean;
  wcagAAA: boolean;
}

interface ColorBlindnessValidation {
  type: ColorBlindnessType;
  originalColors: string[];
  simulatedColors: string[];
  distinguishable: boolean;
  similarityScore: number;
}

interface LowVisionValidation {
  condition: LowVisionCondition;
  originalColors: string[];
  simulatedColors: string[];
  contrastLoss: number;
  acceptable: boolean;
}

interface AccessibilityIssue {
  type: 'low-contrast' | 'color-blindness';
  severity: 'low' | 'medium' | 'high';
  message: string;
  colors: string[];
  suggestions: string[];
  category?: string;
}

interface AccessibilityWarning {
  type: 'low-vision';
  severity: 'low' | 'medium' | 'high';
  message: string;
  colors: string[];
  suggestions: string[];
  category?: string;
}

interface ColorSuggestion {
  color: string;
  contrast: number;
  type: 'lighter' | 'darker' | 'saturation-adjusted';
  hslAdjustment: {
    h?: number;
    s?: number;
    l?: number;
  };
}

interface ContrastRequirements {
  AA: number;
  AAA: number;
}

interface HSLColor {
  h: number;
  s: number;
  l: number;
}

interface RGBColor {
  r: number;
  g: number;
  b: number;
}

type TextSize = 'small' | 'normal' | 'large';
type ContrastRating = 'poor' | 'fair' | 'good' | 'excellent';
type ColorBlindnessType = 'deuteranopia' | 'protanopia' | 'tritanopia';
type LowVisionCondition = 'cataracts' | 'glaucoma' | 'macular-degeneration' | 'diabetic-retinopathy';

// Utility functions
export function createColorAccessibilityValidator(
  support: EnhancedModernCSSSupport,
  config?: AccessibilityValidationConfig
): ColorAccessibilityValidator {
  return new ColorAccessibilityValidator(support, config);
}

export function validateColorContrast(
  foreground: string,
  background: string,
  support: EnhancedModernCSSSupport,
  options?: ContrastValidationOptions
): ContrastValidationResult {
  const validator = new ColorAccessibilityValidator(support);
  return validator.validateContrast(foreground, background, options);
}

export function validateColorPalette(
  colors: string[],
  support: EnhancedModernCSSSupport,
  options?: PaletteValidationOptions
): PaletteValidationResult {
  const validator = new ColorAccessibilityValidator(support);
  return validator.validatePalette(colors, options);
}

export function generateAccessibleColorSuggestions(
  baseColor: string,
  targetContrast: number,
  support: EnhancedModernCSSSupport,
  options?: ColorSuggestionOptions
): ColorSuggestionResult {
  const validator = new ColorAccessibilityValidator(support);
  return validator.generateAccessibleColors(baseColor, targetContrast, options);
}
