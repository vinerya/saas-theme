import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import chroma from 'chroma-js';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  Theme,
  AccessibilityConfig,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  ContrastResult,
  ColorAnalysis
} from './types';

export class ThemeValidator {
  private ajv: Ajv;
  private themeSchema: any;
  private accessibilitySchema: any;

  constructor() {
    this.ajv = new Ajv({ allErrors: true, verbose: true });
    addFormats(this.ajv);

    // Load schemas
    this.loadSchemas();
  }

  private loadSchemas(): void {
    try {
      const schemaPath = join(__dirname, '../../../schemas');
      this.themeSchema = JSON.parse(readFileSync(join(schemaPath, 'theme.schema.json'), 'utf8'));
      this.accessibilitySchema = JSON.parse(readFileSync(join(schemaPath, 'accessibility.schema.json'), 'utf8'));

      this.ajv.addSchema(this.themeSchema, 'theme');
      this.ajv.addSchema(this.accessibilitySchema, 'accessibility');
    } catch (error) {
      throw new Error(`Failed to load schemas: ${error}`);
    }
  }

  async validateTheme(theme: Theme, accessibilityConfig?: AccessibilityConfig): Promise<ValidationResult> {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // JSON Schema validation
    const schemaValidation = this.validateSchema(theme);
    errors.push(...schemaValidation.errors);
    warnings.push(...schemaValidation.warnings);

    // Accessibility validation
    if (accessibilityConfig) {
      const a11yValidation = await this.validateAccessibility(theme, accessibilityConfig);
      errors.push(...a11yValidation.errors);
      warnings.push(...a11yValidation.warnings);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  private validateSchema(theme: Theme): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    const validate = this.ajv.getSchema('theme');
    if (!validate) {
      throw new Error('Theme schema not found');
    }

    const valid = validate(theme);
    if (!valid && validate.errors) {
      for (const error of validate.errors) {
        errors.push({
          path: error.instancePath || 'root',
          message: error.message || 'Unknown validation error',
          code: error.keyword || 'unknown',
          severity: 'error'
        });
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private async validateAccessibility(theme: Theme, config: AccessibilityConfig): Promise<ValidationResult> {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Validate colors and contrast ratios
    if (config.validation?.enforceContrast && theme.tokens.colors) {
      const contrastValidation = this.validateContrastRatios(theme.tokens.colors || {}, config);
      errors.push(...contrastValidation.errors);
      warnings.push(...contrastValidation.warnings);
    }

    // Validate typography
    if (config.validation?.enforceFontSize && theme.tokens.typography?.fontSize) {
      const typographyValidation = this.validateTypography(theme.tokens.typography, config);
      errors.push(...typographyValidation.errors);
      warnings.push(...typographyValidation.warnings);
    }

    // Validate color blindness considerations
    if (config.validation?.enforceColorBlindness && theme.tokens.colors) {
      const colorBlindnessValidation = this.validateColorBlindness(theme.tokens.colors, config);
      warnings.push(...colorBlindnessValidation.warnings);
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateContrastRatios(colors: { [key: string]: string | any }, config: AccessibilityConfig): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    const colorKeys = Object.keys(colors);
    const backgroundColors = colorKeys.filter(key =>
      key.includes('background') || key.includes('bg') || key === 'surface' || key === 'canvas'
    );
    const textColors = colorKeys.filter(key =>
      key.includes('text') || key.includes('foreground') || key.includes('content')
    );

    // If no specific background/text colors found, use common combinations
    const testCombinations = [];
    if (backgroundColors.length === 0 || textColors.length === 0) {
      // Test primary/secondary against white/black
      const primaryColors = colorKeys.filter(key => key.includes('primary') || key.includes('brand'));
      for (const primary of primaryColors) {
        testCombinations.push({ bg: '#ffffff', fg: colors[primary], name: `${primary} on white` });
        testCombinations.push({ bg: '#000000', fg: colors[primary], name: `${primary} on black` });
      }
    } else {
      // Test all background/text combinations
      for (const bg of backgroundColors) {
        for (const fg of textColors) {
          testCombinations.push({ bg: colors[bg], fg: colors[fg], name: `${fg} on ${bg}` });
        }
      }
    }

    const minRatio = config.contrastRatios?.normal || 4.5;
    const wcagLevel = config.wcagLevel || 'AA';

    for (const combo of testCombinations) {
      try {
        const contrast = this.calculateContrast(combo.fg, combo.bg);
        const passes = wcagLevel === 'AAA' ? contrast.ratio >= 7.0 : contrast.ratio >= minRatio;

        if (!passes) {
          const message = `Insufficient contrast ratio ${contrast.ratio.toFixed(2)}:1 for ${combo.name} (required: ${minRatio}:1)`;
          if (config.validation?.strictMode) {
            errors.push({
              path: `tokens.colors`,
              message,
              code: 'contrast-ratio',
              severity: 'error'
            });
          } else {
            warnings.push({
              path: `tokens.colors`,
              message,
              code: 'contrast-ratio',
              severity: 'warning'
            });
          }
        }
      } catch (error) {
        warnings.push({
          path: `tokens.colors`,
          message: `Could not calculate contrast for ${combo.name}: ${error}`,
          code: 'contrast-calculation',
          severity: 'warning'
        });
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateTypography(typography: any, config: AccessibilityConfig): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    const minFontSize = config.typography?.minimumFontSize || '16px';
    const minSizeValue = parseFloat(minFontSize);

    if (typography.fontSize) {
      for (const [key, value] of Object.entries(typography.fontSize)) {
        const fontSize = value as string;
        const sizeValue = parseFloat(fontSize);

        if (sizeValue < minSizeValue) {
          const message = `Font size ${fontSize} for ${key} is below minimum ${minFontSize}`;
          if (config.validation?.strictMode) {
            errors.push({
              path: `tokens.typography.fontSize.${key}`,
              message,
              code: 'font-size-minimum',
              severity: 'error'
            });
          } else {
            warnings.push({
              path: `tokens.typography.fontSize.${key}`,
              message,
              code: 'font-size-minimum',
              severity: 'warning'
            });
          }
        }
      }
    }

    const minLineHeight = config.typography?.minimumLineHeight || 1.5;
    if (typography.lineHeight) {
      for (const [key, value] of Object.entries(typography.lineHeight)) {
        const lineHeight = typeof value === 'number' ? value : parseFloat(value as string);

        if (lineHeight < minLineHeight) {
          warnings.push({
            path: `tokens.typography.lineHeight.${key}`,
            message: `Line height ${lineHeight} for ${key} is below recommended minimum ${minLineHeight}`,
            code: 'line-height-minimum',
            severity: 'warning'
          });
        }
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateColorBlindness(colors: { [key: string]: string | any }, config: AccessibilityConfig): ValidationResult {
    const warnings: ValidationWarning[] = [];

    // This is a simplified check - in a real implementation, you'd use a color blindness simulation library
    const problematicCombinations = [
      ['red', 'green'], // Problematic for deuteranopia/protanopia
      ['blue', 'purple'], // Problematic for tritanopia
    ];

    const colorNames = Object.keys(colors).map(k => k.toLowerCase());

    for (const [color1, color2] of problematicCombinations) {
      const hasColor1 = colorNames.some(name => name.includes(color1));
      const hasColor2 = colorNames.some(name => name.includes(color2));

      if (hasColor1 && hasColor2) {
        warnings.push({
          path: 'tokens.colors',
          message: `Consider providing alternative indicators beyond ${color1}/${color2} color distinction for color blind users`,
          code: 'color-blindness-consideration',
          severity: 'warning'
        });
      }
    }

    return { valid: true, errors: [], warnings };
  }

  calculateContrast(foreground: string, background: string): ContrastResult {
    try {
      const fgColor = chroma(foreground);
      const bgColor = chroma(background);

      const ratio = chroma.contrast(fgColor, bgColor);

      return {
        ratio,
        passes: {
          AA: ratio >= 4.5,
          AAA: ratio >= 7.0
        },
        wcagLevel: ratio >= 7.0 ? 'AAA' : (ratio >= 4.5 ? 'AA' : 'AA')
      };
    } catch (error) {
      throw new Error(`Invalid color format: ${error}`);
    }
  }

  analyzeColor(color: string): ColorAnalysis {
    try {
      const chromaColor = chroma(color);

      return {
        hex: chromaColor.hex(),
        rgb: chromaColor.rgb() as [number, number, number],
        hsl: chromaColor.hsl() as [number, number, number],
        luminance: chromaColor.luminance()
      };
    } catch (error) {
      throw new Error(`Invalid color format: ${error}`);
    }
  }
}
