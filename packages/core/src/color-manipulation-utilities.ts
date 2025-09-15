import type {
  EnhancedModernCSSSupport,
  ColorManipulationOptions,
  ColorTransformResult
} from './types';

/**
 * Color Manipulation Utilities
 * Provides comprehensive color manipulation capabilities including
 * transformations, blending, filtering, and dynamic color adjustments.
 */
export class ColorManipulationUtilities {
  private support: EnhancedModernCSSSupport;
  private cache: Map<string, ColorTransformResult> = new Map();
  private config: ColorManipulationConfig;

  constructor(support: EnhancedModernCSSSupport, config: ColorManipulationConfig = {}) {
    this.support = support;
    this.config = {
      cacheResults: config.cacheResults !== false,
      preserveAlpha: config.preserveAlpha !== false,
      outputFormat: config.outputFormat || 'auto',
      precision: config.precision || 2,
      ...config
    };
  }

  /**
   * Lighten a color by a specified amount
   */
  lighten(color: string, amount: number): string {
    const hsl = this.parseColorToHSL(color);
    const newLightness = Math.min(100, hsl.l + amount);

    return this.formatColor({
      ...hsl,
      l: newLightness
    }, color);
  }

  /**
   * Darken a color by a specified amount
   */
  darken(color: string, amount: number): string {
    const hsl = this.parseColorToHSL(color);
    const newLightness = Math.max(0, hsl.l - amount);

    return this.formatColor({
      ...hsl,
      l: newLightness
    }, color);
  }

  /**
   * Saturate a color by a specified amount
   */
  saturate(color: string, amount: number): string {
    const hsl = this.parseColorToHSL(color);
    const newSaturation = Math.min(100, hsl.s + amount);

    return this.formatColor({
      ...hsl,
      s: newSaturation
    }, color);
  }

  /**
   * Desaturate a color by a specified amount
   */
  desaturate(color: string, amount: number): string {
    const hsl = this.parseColorToHSL(color);
    const newSaturation = Math.max(0, hsl.s - amount);

    return this.formatColor({
      ...hsl,
      s: newSaturation
    }, color);
  }

  /**
   * Adjust the hue of a color by a specified amount
   */
  adjustHue(color: string, degrees: number): string {
    const hsl = this.parseColorToHSL(color);
    const newHue = (hsl.h + degrees + 360) % 360;

    return this.formatColor({
      ...hsl,
      h: newHue
    }, color);
  }

  /**
   * Set the opacity/alpha of a color
   */
  setOpacity(color: string, opacity: number): string {
    const rgba = this.parseColorToRGBA(color);
    const clampedOpacity = Math.max(0, Math.min(1, opacity));

    return `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${clampedOpacity})`;
  }

  /**
   * Mix two colors together
   */
  mix(color1: string, color2: string, weight: number = 0.5): string {
    const rgb1 = this.parseColorToRGB(color1);
    const rgb2 = this.parseColorToRGB(color2);
    const w = Math.max(0, Math.min(1, weight));

    const mixed = {
      r: Math.round(rgb1.r * (1 - w) + rgb2.r * w),
      g: Math.round(rgb1.g * (1 - w) + rgb2.g * w),
      b: Math.round(rgb1.b * (1 - w) + rgb2.b * w)
    };

    return `rgb(${mixed.r}, ${mixed.g}, ${mixed.b})`;
  }

  /**
   * Create a tint (mix with white)
   */
  tint(color: string, weight: number = 0.5): string {
    return this.mix(color, '#ffffff', weight);
  }

  /**
   * Create a shade (mix with black)
   */
  shade(color: string, weight: number = 0.5): string {
    return this.mix(color, '#000000', weight);
  }

  /**
   * Create a tone (mix with gray)
   */
  tone(color: string, weight: number = 0.5): string {
    return this.mix(color, '#808080', weight);
  }

  /**
   * Invert a color
   */
  invert(color: string): string {
    const rgb = this.parseColorToRGB(color);

    return `rgb(${255 - rgb.r}, ${255 - rgb.g}, ${255 - rgb.b})`;
  }

  /**
   * Convert color to grayscale
   */
  grayscale(color: string): string {
    const rgb = this.parseColorToRGB(color);
    const gray = Math.round(0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b);

    return `rgb(${gray}, ${gray}, ${gray})`;
  }

  /**
   * Apply sepia effect to a color
   */
  sepia(color: string, intensity: number = 1): string {
    const rgb = this.parseColorToRGB(color);
    const i = Math.max(0, Math.min(1, intensity));

    const sepiaR = Math.min(255, Math.round((rgb.r * 0.393) + (rgb.g * 0.769) + (rgb.b * 0.189)));
    const sepiaG = Math.min(255, Math.round((rgb.r * 0.349) + (rgb.g * 0.686) + (rgb.b * 0.168)));
    const sepiaB = Math.min(255, Math.round((rgb.r * 0.272) + (rgb.g * 0.534) + (rgb.b * 0.131)));

    const finalR = Math.round(rgb.r * (1 - i) + sepiaR * i);
    const finalG = Math.round(rgb.g * (1 - i) + sepiaG * i);
    const finalB = Math.round(rgb.b * (1 - i) + sepiaB * i);

    return `rgb(${finalR}, ${finalG}, ${finalB})`;
  }

  /**
   * Generate a color scale between two colors
   */
  generateScale(
    startColor: string,
    endColor: string,
    steps: number = 10
  ): string[] {
    const scale: string[] = [];

    for (let i = 0; i < steps; i++) {
      const weight = i / (steps - 1);
      scale.push(this.mix(startColor, endColor, weight));
    }

    return scale;
  }

  /**
   * Generate monochromatic color variations
   */
  generateMonochromatic(
    baseColor: string,
    options: MonochromaticOptions = {}
  ): MonochromaticResult {
    const {
      lightnessSteps = 5,
      saturationSteps = 3,
      lightnessRange = { min: 10, max: 90 },
      saturationRange = { min: 20, max: 100 }
    } = options;

    const hsl = this.parseColorToHSL(baseColor);
    const variations: MonochromaticResult = {
      base: baseColor,
      lighter: [],
      darker: [],
      saturated: [],
      desaturated: [],
      tints: [],
      shades: [],
      tones: []
    };

    // Generate lighter variations
    for (let i = 1; i <= lightnessSteps; i++) {
      const lightness = hsl.l + (lightnessRange.max - hsl.l) * (i / lightnessSteps);
      variations.lighter.push(this.formatColor({ ...hsl, l: lightness }, baseColor));
    }

    // Generate darker variations
    for (let i = 1; i <= lightnessSteps; i++) {
      const lightness = hsl.l - (hsl.l - lightnessRange.min) * (i / lightnessSteps);
      variations.darker.push(this.formatColor({ ...hsl, l: lightness }, baseColor));
    }

    // Generate saturated variations
    for (let i = 1; i <= saturationSteps; i++) {
      const saturation = hsl.s + (saturationRange.max - hsl.s) * (i / saturationSteps);
      variations.saturated.push(this.formatColor({ ...hsl, s: saturation }, baseColor));
    }

    // Generate desaturated variations
    for (let i = 1; i <= saturationSteps; i++) {
      const saturation = hsl.s - (hsl.s - saturationRange.min) * (i / saturationSteps);
      variations.desaturated.push(this.formatColor({ ...hsl, s: saturation }, baseColor));
    }

    // Generate tints, shades, and tones
    for (let i = 1; i <= 5; i++) {
      const weight = i / 6;
      variations.tints.push(this.tint(baseColor, weight));
      variations.shades.push(this.shade(baseColor, weight));
      variations.tones.push(this.tone(baseColor, weight));
    }

    return variations;
  }

  /**
   * Apply color temperature adjustment
   */
  adjustTemperature(color: string, temperature: number): string {
    const rgb = this.parseColorToRGB(color);
    const temp = Math.max(-100, Math.min(100, temperature));

    let r = rgb.r;
    let g = rgb.g;
    let b = rgb.b;

    if (temp > 0) {
      // Warmer (more red/yellow)
      const factor = temp / 100;
      r = Math.min(255, r + (255 - r) * factor * 0.3);
      g = Math.min(255, g + (255 - g) * factor * 0.1);
    } else if (temp < 0) {
      // Cooler (more blue)
      const factor = Math.abs(temp) / 100;
      b = Math.min(255, b + (255 - b) * factor * 0.3);
      g = Math.min(255, g + (255 - g) * factor * 0.1);
    }

    return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
  }

  /**
   * Apply color filters (similar to CSS filters)
   */
  applyFilter(color: string, filter: ColorFilter): string {
    let result = color;

    if (filter.brightness !== undefined) {
      result = this.adjustBrightness(result, filter.brightness);
    }

    if (filter.contrast !== undefined) {
      result = this.adjustContrast(result, filter.contrast);
    }

    if (filter.saturation !== undefined) {
      const currentHsl = this.parseColorToHSL(result);
      const newSaturation = currentHsl.s * filter.saturation;
      result = this.formatColor({ ...currentHsl, s: Math.max(0, Math.min(100, newSaturation)) }, result);
    }

    if (filter.hueRotate !== undefined) {
      result = this.adjustHue(result, filter.hueRotate);
    }

    if (filter.sepia !== undefined) {
      result = this.sepia(result, filter.sepia);
    }

    if (filter.grayscale !== undefined && filter.grayscale > 0) {
      const grayColor = this.grayscale(result);
      result = this.mix(result, grayColor, filter.grayscale);
    }

    if (filter.invert !== undefined && filter.invert > 0) {
      const invertedColor = this.invert(result);
      result = this.mix(result, invertedColor, filter.invert);
    }

    return result;
  }

  /**
   * Blend two colors using different blend modes
   */
  blend(color1: string, color2: string, mode: BlendMode = 'normal'): string {
    const rgb1 = this.parseColorToRGB(color1);
    const rgb2 = this.parseColorToRGB(color2);

    let result: RGBColor;

    switch (mode) {
      case 'multiply':
        result = {
          r: Math.round((rgb1.r * rgb2.r) / 255),
          g: Math.round((rgb1.g * rgb2.g) / 255),
          b: Math.round((rgb1.b * rgb2.b) / 255)
        };
        break;

      case 'screen':
        result = {
          r: Math.round(255 - ((255 - rgb1.r) * (255 - rgb2.r)) / 255),
          g: Math.round(255 - ((255 - rgb1.g) * (255 - rgb2.g)) / 255),
          b: Math.round(255 - ((255 - rgb1.b) * (255 - rgb2.b)) / 255)
        };
        break;

      case 'overlay':
        result = {
          r: rgb1.r < 128 ? Math.round((2 * rgb1.r * rgb2.r) / 255) : Math.round(255 - (2 * (255 - rgb1.r) * (255 - rgb2.r)) / 255),
          g: rgb1.g < 128 ? Math.round((2 * rgb1.g * rgb2.g) / 255) : Math.round(255 - (2 * (255 - rgb1.g) * (255 - rgb2.g)) / 255),
          b: rgb1.b < 128 ? Math.round((2 * rgb1.b * rgb2.b) / 255) : Math.round(255 - (2 * (255 - rgb1.b) * (255 - rgb2.b)) / 255)
        };
        break;

      case 'soft-light':
        result = {
          r: Math.round(rgb2.r < 128 ? rgb1.r - (255 - 2 * rgb2.r) * rgb1.r * (255 - rgb1.r) / (255 * 255) : rgb1.r + (2 * rgb2.r - 255) * (Math.sqrt(rgb1.r / 255) * 255 - rgb1.r) / 255),
          g: Math.round(rgb2.g < 128 ? rgb1.g - (255 - 2 * rgb2.g) * rgb1.g * (255 - rgb1.g) / (255 * 255) : rgb1.g + (2 * rgb2.g - 255) * (Math.sqrt(rgb1.g / 255) * 255 - rgb1.g) / 255),
          b: Math.round(rgb2.b < 128 ? rgb1.b - (255 - 2 * rgb2.b) * rgb1.b * (255 - rgb1.b) / (255 * 255) : rgb1.b + (2 * rgb2.b - 255) * (Math.sqrt(rgb1.b / 255) * 255 - rgb1.b) / 255)
        };
        break;

      case 'hard-light':
        result = {
          r: rgb2.r < 128 ? Math.round((2 * rgb1.r * rgb2.r) / 255) : Math.round(255 - (2 * (255 - rgb1.r) * (255 - rgb2.r)) / 255),
          g: rgb2.g < 128 ? Math.round((2 * rgb1.g * rgb2.g) / 255) : Math.round(255 - (2 * (255 - rgb1.g) * (255 - rgb2.g)) / 255),
          b: rgb2.b < 128 ? Math.round((2 * rgb1.b * rgb2.b) / 255) : Math.round(255 - (2 * (255 - rgb1.b) * (255 - rgb2.b)) / 255)
        };
        break;

      case 'difference':
        result = {
          r: Math.abs(rgb1.r - rgb2.r),
          g: Math.abs(rgb1.g - rgb2.g),
          b: Math.abs(rgb1.b - rgb2.b)
        };
        break;

      case 'exclusion':
        result = {
          r: Math.round(rgb1.r + rgb2.r - (2 * rgb1.r * rgb2.r) / 255),
          g: Math.round(rgb1.g + rgb2.g - (2 * rgb1.g * rgb2.g) / 255),
          b: Math.round(rgb1.b + rgb2.b - (2 * rgb1.b * rgb2.b) / 255)
        };
        break;

      default: // normal
        result = rgb2;
    }

    return `rgb(${result.r}, ${result.g}, ${result.b})`;
  }

  /**
   * Generate theme-aware color variations
   */
  generateThemeVariations(
    baseColor: string,
    themeType: 'light' | 'dark' | 'auto' = 'auto'
  ): ThemeColorVariations {
    const hsl = this.parseColorToHSL(baseColor);
    const variations: ThemeColorVariations = {
      base: baseColor,
      light: {
        primary: '',
        secondary: '',
        tertiary: '',
        surface: '',
        background: '',
        onPrimary: '',
        onSecondary: '',
        onSurface: '',
        onBackground: ''
      },
      dark: {
        primary: '',
        secondary: '',
        tertiary: '',
        surface: '',
        background: '',
        onPrimary: '',
        onSecondary: '',
        onSurface: '',
        onBackground: ''
      },
      contrast: {
        primary: '',
        secondary: '',
        tertiary: '',
        surface: '',
        background: '',
        onPrimary: '',
        onSecondary: '',
        onSurface: '',
        onBackground: ''
      }
    };

    // Light theme variations
    variations.light = {
      primary: baseColor,
      secondary: this.lighten(baseColor, 10),
      tertiary: this.lighten(baseColor, 20),
      surface: this.tint(baseColor, 0.95),
      background: this.tint(baseColor, 0.98),
      onPrimary: hsl.l > 50 ? '#000000' : '#ffffff',
      onSecondary: this.lighten(baseColor, 10) > '#808080' ? '#000000' : '#ffffff',
      onSurface: '#000000',
      onBackground: '#000000'
    };

    // Dark theme variations
    variations.dark = {
      primary: this.lighten(baseColor, hsl.l < 50 ? 20 : -20),
      secondary: this.lighten(baseColor, hsl.l < 50 ? 10 : -10),
      tertiary: this.lighten(baseColor, hsl.l < 50 ? 5 : -5),
      surface: this.shade(baseColor, 0.85),
      background: this.shade(baseColor, 0.95),
      onPrimary: '#ffffff',
      onSecondary: '#ffffff',
      onSurface: '#ffffff',
      onBackground: '#ffffff'
    };

    // High contrast variations
    variations.contrast = {
      primary: hsl.l > 50 ? this.darken(baseColor, 30) : this.lighten(baseColor, 30),
      secondary: hsl.l > 50 ? this.darken(baseColor, 20) : this.lighten(baseColor, 20),
      tertiary: hsl.l > 50 ? this.darken(baseColor, 10) : this.lighten(baseColor, 10),
      surface: hsl.l > 50 ? '#ffffff' : '#000000',
      background: hsl.l > 50 ? '#ffffff' : '#000000',
      onPrimary: hsl.l > 50 ? '#ffffff' : '#000000',
      onSecondary: hsl.l > 50 ? '#ffffff' : '#000000',
      onSurface: hsl.l > 50 ? '#000000' : '#ffffff',
      onBackground: hsl.l > 50 ? '#000000' : '#ffffff'
    };

    return variations;
  }

  /**
   * Clear manipulation cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private methods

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

  private parseColorToRGBA(color: string): RGBAColor {
    if (color.startsWith('#')) {
      const rgb = this.hexToRGB(color);
      return { ...rgb, a: 1 };
    } else if (color.startsWith('rgba')) {
      return this.parseRGBAString(color);
    } else if (color.startsWith('rgb')) {
      const rgb = this.parseRGBString(color);
      return { ...rgb, a: 1 };
    } else if (color.startsWith('hsl')) {
      const rgb = this.hslToRGB(this.parseHSLString(color));
      return { ...rgb, a: 1 };
    }
    return { r: 0, g: 0, b: 0, a: 1 };
  }

  private formatColor(hsl: HSLColor, originalColor: string): string {
    switch (this.config.outputFormat) {
      case 'hex':
        return this.hslToHex(hsl);
      case 'rgb':
        return this.hslToRgbString(hsl);
      case 'hsl':
        return this.hslToString(hsl);
      case 'auto':
      default:
        // Match the format of the original color
        if (originalColor.startsWith('#')) {
          return this.hslToHex(hsl);
        } else if (originalColor.startsWith('rgb')) {
          return this.hslToRgbString(hsl);
        } else if (originalColor.startsWith('hsl')) {
          return this.hslToString(hsl);
        }
        return this.hslToHex(hsl);
    }
  }

  private adjustBrightness(color: string, brightness: number): string {
    const hsl = this.parseColorToHSL(color);
    const newLightness = Math.max(0, Math.min(100, hsl.l * brightness));

    return this.formatColor({ ...hsl, l: newLightness }, color);
  }

  private adjustContrast(color: string, contrast: number): string {
    const hsl = this.parseColorToHSL(color);
    const factor = contrast;
    const newLightness = Math.max(0, Math.min(100, ((hsl.l - 50) * factor) + 50));

    return this.formatColor({ ...hsl, l: newLightness }, color);
  }

  // Color conversion methods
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

  private parseRGBAString(rgba: string): RGBAColor {
    const match = rgba.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
    if (!match) return { r: 0, g: 0, b: 0, a: 1 };

    return {
      r: parseInt(match[1]),
      g: parseInt(match[2]),
      b: parseInt(match[3]),
      a: parseFloat(match[4])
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

  private hslToHex(hsl: HSLColor): string {
    const rgb = this.hslToRGB(hsl);
    const toHex = (c: number) => {
      const hex = Math.round(c).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
  }

  private hslToRgbString(hsl: HSLColor): string {
    const rgb = this.hslToRGB(hsl);
    return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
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
interface ColorManipulationConfig {
  cacheResults?: boolean;
  preserveAlpha?: boolean;
  outputFormat?: 'auto' | 'hex' | 'rgb' | 'hsl';
  precision?: number;
}

interface MonochromaticOptions {
  lightnessSteps?: number;
  saturationSteps?: number;
  lightnessRange?: { min: number; max: number };
  saturationRange?: { min: number; max: number };
}

interface MonochromaticResult {
  base: string;
  lighter: string[];
  darker: string[];
  saturated: string[];
  desaturated: string[];
  tints: string[];
  shades: string[];
  tones: string[];
}

interface ColorFilter {
  brightness?: number;
  contrast?: number;
  saturation?: number;
  hueRotate?: number;
  sepia?: number;
  grayscale?: number;
  invert?: number;
}

interface ThemeColorVariations {
  base: string;
  light: ThemeColorSet;
  dark: ThemeColorSet;
  contrast: ThemeColorSet;
}

interface ThemeColorSet {
  primary: string;
  secondary: string;
  tertiary: string;
  surface: string;
  background: string;
  onPrimary: string;
  onSecondary: string;
  onSurface: string;
  onBackground: string;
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

interface RGBAColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'soft-light'
  | 'hard-light'
  | 'difference'
  | 'exclusion';

// Utility functions
export function createColorManipulationUtilities(
  support: EnhancedModernCSSSupport,
  config?: ColorManipulationConfig
): ColorManipulationUtilities {
  return new ColorManipulationUtilities(support, config);
}

export function lightenColor(
  color: string,
  amount: number,
  support: EnhancedModernCSSSupport
): string {
  const utils = new ColorManipulationUtilities(support);
  return utils.lighten(color, amount);
}

export function darkenColor(
  color: string,
  amount: number,
  support: EnhancedModernCSSSupport
): string {
  const utils = new ColorManipulationUtilities(support);
  return utils.darken(color, amount);
}

export function mixColors(
  color1: string,
  color2: string,
  weight: number,
  support: EnhancedModernCSSSupport
): string {
  const utils = new ColorManipulationUtilities(support);
  return utils.mix(color1, color2, weight);
}

export function generateColorScale(
  startColor: string,
  endColor: string,
  steps: number,
  support: EnhancedModernCSSSupport
): string[] {
  const utils = new ColorManipulationUtilities(support);
  return utils.generateScale(startColor, endColor, steps);
}
