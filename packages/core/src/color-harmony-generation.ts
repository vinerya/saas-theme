import type {
  EnhancedModernCSSSupport,
  ColorHarmonyTokens,
  ColorAccessibilityValidation
} from './types';

/**
 * Color Harmony Generation
 * Provides comprehensive color harmony generation with multiple algorithms,
 * accessibility validation, and dynamic color scheme creation.
 */
export class ColorHarmonyGenerator {
  private support: EnhancedModernCSSSupport;
  private cache: Map<string, GeneratedHarmony> = new Map();
  private config: HarmonyGenerationConfig;

  constructor(support: EnhancedModernCSSSupport, config: HarmonyGenerationConfig = {}) {
    this.support = support;
    this.config = {
      cacheResults: config.cacheResults !== false,
      validateAccessibility: config.validateAccessibility !== false,
      generateFallbacks: config.generateFallbacks !== false,
      optimizeForColorBlindness: config.optimizeForColorBlindness !== false,
      ...config
    };
  }

  /**
   * Generate complementary color harmony
   */
  generateComplementary(
    baseColor: string,
    options: HarmonyOptions = {}
  ): ColorHarmonyResult {
    const cacheKey = `complementary-${baseColor}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.result;
    }

    const hsl = this.parseColorToHSL(baseColor);
    const complementaryHue = (hsl.h + 180) % 360;

    const harmony: ColorHarmonyResult = {
      type: 'complementary',
      baseColor,
      colors: [
        baseColor,
        this.hslToString({ ...hsl, h: complementaryHue })
      ],
      variations: this.generateVariations([
        hsl,
        { ...hsl, h: complementaryHue }
      ], options),
      accessibility: this.config.validateAccessibility ?
        this.validateHarmonyAccessibility([baseColor, this.hslToString({ ...hsl, h: complementaryHue })]) :
        undefined,
      metadata: {
        algorithm: 'complementary',
        baseHue: hsl.h,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        result: harmony,
        timestamp: Date.now()
      });
    }

    return harmony;
  }

  /**
   * Generate triadic color harmony
   */
  generateTriadic(
    baseColor: string,
    options: HarmonyOptions = {}
  ): ColorHarmonyResult {
    const cacheKey = `triadic-${baseColor}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.result;
    }

    const hsl = this.parseColorToHSL(baseColor);
    const triad1Hue = (hsl.h + 120) % 360;
    const triad2Hue = (hsl.h + 240) % 360;

    const colors = [
      baseColor,
      this.hslToString({ ...hsl, h: triad1Hue }),
      this.hslToString({ ...hsl, h: triad2Hue })
    ];

    const harmony: ColorHarmonyResult = {
      type: 'triadic',
      baseColor,
      colors,
      variations: this.generateVariations([
        hsl,
        { ...hsl, h: triad1Hue },
        { ...hsl, h: triad2Hue }
      ], options),
      accessibility: this.config.validateAccessibility ?
        this.validateHarmonyAccessibility(colors) :
        undefined,
      metadata: {
        algorithm: 'triadic',
        baseHue: hsl.h,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        result: harmony,
        timestamp: Date.now()
      });
    }

    return harmony;
  }

  /**
   * Generate analogous color harmony
   */
  generateAnalogous(
    baseColor: string,
    count: number = 5,
    options: HarmonyOptions = {}
  ): ColorHarmonyResult {
    const cacheKey = `analogous-${baseColor}-${count}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.result;
    }

    const hsl = this.parseColorToHSL(baseColor);
    const step = options.analogousStep || 30;
    const colors: string[] = [baseColor];
    const hslColors: HSLColor[] = [hsl];

    // Generate colors on both sides of the base hue
    const sideCount = Math.floor((count - 1) / 2);

    for (let i = 1; i <= sideCount; i++) {
      const leftHue = (hsl.h - (step * i) + 360) % 360;
      const rightHue = (hsl.h + (step * i)) % 360;

      const leftColor = { ...hsl, h: leftHue };
      const rightColor = { ...hsl, h: rightHue };

      colors.push(this.hslToString(leftColor));
      hslColors.push(leftColor);

      if (colors.length < count) {
        colors.push(this.hslToString(rightColor));
        hslColors.push(rightColor);
      }
    }

    const harmony: ColorHarmonyResult = {
      type: 'analogous',
      baseColor,
      colors: colors.slice(0, count),
      variations: this.generateVariations(hslColors.slice(0, count), options),
      accessibility: this.config.validateAccessibility ?
        this.validateHarmonyAccessibility(colors.slice(0, count)) :
        undefined,
      metadata: {
        algorithm: 'analogous',
        baseHue: hsl.h,
        step,
        count,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        result: harmony,
        timestamp: Date.now()
      });
    }

    return harmony;
  }

  /**
   * Generate monochromatic color harmony
   */
  generateMonochromatic(
    baseColor: string,
    steps: number = 7,
    options: HarmonyOptions = {}
  ): ColorHarmonyResult {
    const cacheKey = `monochromatic-${baseColor}-${steps}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.result;
    }

    const hsl = this.parseColorToHSL(baseColor);
    const colors: string[] = [];
    const hslColors: HSLColor[] = [];

    // Generate variations by adjusting lightness and saturation
    const lightnessRange = options.lightnessRange || { min: 10, max: 90 };
    const saturationRange = options.saturationRange || { min: 20, max: 100 };

    for (let i = 0; i < steps; i++) {
      const factor = i / (steps - 1);

      const lightness = lightnessRange.min + (lightnessRange.max - lightnessRange.min) * factor;
      const saturation = saturationRange.min + (saturationRange.max - saturationRange.min) * (1 - Math.abs(factor - 0.5) * 2);

      const color = {
        h: hsl.h,
        s: Math.round(saturation),
        l: Math.round(lightness)
      };

      colors.push(this.hslToString(color));
      hslColors.push(color);
    }

    const harmony: ColorHarmonyResult = {
      type: 'monochromatic',
      baseColor,
      colors,
      variations: this.generateVariations(hslColors, options),
      accessibility: this.config.validateAccessibility ?
        this.validateHarmonyAccessibility(colors) :
        undefined,
      metadata: {
        algorithm: 'monochromatic',
        baseHue: hsl.h,
        steps,
        lightnessRange,
        saturationRange,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        result: harmony,
        timestamp: Date.now()
      });
    }

    return harmony;
  }

  /**
   * Generate tetradic (square) color harmony
   */
  generateTetradic(
    baseColor: string,
    options: HarmonyOptions = {}
  ): ColorHarmonyResult {
    const cacheKey = `tetradic-${baseColor}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.result;
    }

    const hsl = this.parseColorToHSL(baseColor);
    const colors = [
      baseColor,
      this.hslToString({ ...hsl, h: (hsl.h + 90) % 360 }),
      this.hslToString({ ...hsl, h: (hsl.h + 180) % 360 }),
      this.hslToString({ ...hsl, h: (hsl.h + 270) % 360 })
    ];

    const hslColors = [
      hsl,
      { ...hsl, h: (hsl.h + 90) % 360 },
      { ...hsl, h: (hsl.h + 180) % 360 },
      { ...hsl, h: (hsl.h + 270) % 360 }
    ];

    const harmony: ColorHarmonyResult = {
      type: 'tetradic',
      baseColor,
      colors,
      variations: this.generateVariations(hslColors, options),
      accessibility: this.config.validateAccessibility ?
        this.validateHarmonyAccessibility(colors) :
        undefined,
      metadata: {
        algorithm: 'tetradic',
        baseHue: hsl.h,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        result: harmony,
        timestamp: Date.now()
      });
    }

    return harmony;
  }

  /**
   * Generate split-complementary color harmony
   */
  generateSplitComplementary(
    baseColor: string,
    options: HarmonyOptions = {}
  ): ColorHarmonyResult {
    const cacheKey = `split-complementary-${baseColor}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.result;
    }

    const hsl = this.parseColorToHSL(baseColor);
    const complementaryHue = (hsl.h + 180) % 360;
    const splitAngle = options.splitAngle || 30;

    const colors = [
      baseColor,
      this.hslToString({ ...hsl, h: (complementaryHue - splitAngle + 360) % 360 }),
      this.hslToString({ ...hsl, h: (complementaryHue + splitAngle) % 360 })
    ];

    const hslColors = [
      hsl,
      { ...hsl, h: (complementaryHue - splitAngle + 360) % 360 },
      { ...hsl, h: (complementaryHue + splitAngle) % 360 }
    ];

    const harmony: ColorHarmonyResult = {
      type: 'split-complementary',
      baseColor,
      colors,
      variations: this.generateVariations(hslColors, options),
      accessibility: this.config.validateAccessibility ?
        this.validateHarmonyAccessibility(colors) :
        undefined,
      metadata: {
        algorithm: 'split-complementary',
        baseHue: hsl.h,
        splitAngle,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        result: harmony,
        timestamp: Date.now()
      });
    }

    return harmony;
  }

  /**
   * Generate custom color harmony based on specific hue relationships
   */
  generateCustomHarmony(
    baseColor: string,
    hueOffsets: number[],
    options: HarmonyOptions = {}
  ): ColorHarmonyResult {
    const cacheKey = `custom-${baseColor}-${hueOffsets.join(',')}-${JSON.stringify(options)}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!.result;
    }

    const hsl = this.parseColorToHSL(baseColor);
    const colors = [baseColor];
    const hslColors = [hsl];

    hueOffsets.forEach(offset => {
      const newHue = (hsl.h + offset + 360) % 360;
      const newColor = { ...hsl, h: newHue };
      colors.push(this.hslToString(newColor));
      hslColors.push(newColor);
    });

    const harmony: ColorHarmonyResult = {
      type: 'custom',
      baseColor,
      colors,
      variations: this.generateVariations(hslColors, options),
      accessibility: this.config.validateAccessibility ?
        this.validateHarmonyAccessibility(colors) :
        undefined,
      metadata: {
        algorithm: 'custom',
        baseHue: hsl.h,
        hueOffsets,
        generatedAt: Date.now()
      }
    };

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, {
        result: harmony,
        timestamp: Date.now()
      });
    }

    return harmony;
  }

  /**
   * Generate color harmony tokens for theme integration
   */
  generateHarmonyTokens(
    harmony: ColorHarmonyResult,
    tokenPrefix: string = 'harmony'
  ): ColorHarmonyTokens {
    const tokens: ColorHarmonyTokens = {
      base: {},
      variations: {},
      accessibility: {},
      metadata: harmony.metadata
    };

    // Generate base color tokens
    harmony.colors.forEach((color, index) => {
      const tokenName = index === 0 ? 'primary' : `secondary-${index}`;
      tokens.base[`${tokenPrefix}-${tokenName}`] = color;
    });

    // Generate variation tokens
    if (harmony.variations) {
      Object.entries(harmony.variations).forEach(([variationType, colors]) => {
        tokens.variations[variationType] = {};
        colors.forEach((color, index) => {
          const tokenName = index === 0 ? 'primary' : `secondary-${index}`;
          tokens.variations[variationType][`${tokenPrefix}-${tokenName}-${variationType}`] = color;
        });
      });
    }

    // Generate accessibility tokens
    if (harmony.accessibility) {
      tokens.accessibility = {
        contrastPairs: harmony.accessibility.contrastPairs,
        wcagCompliant: harmony.accessibility.wcagCompliant,
        colorBlindSafe: harmony.accessibility.colorBlindSafe
      };
    }

    return tokens;
  }

  /**
   * Optimize harmony for color blindness
   */
  optimizeForColorBlindness(
    harmony: ColorHarmonyResult,
    colorBlindnessType: ColorBlindnessType = 'deuteranopia'
  ): ColorHarmonyResult {
    const optimizedColors = harmony.colors.map(color => {
      return this.adjustColorForColorBlindness(color, colorBlindnessType);
    });

    return {
      ...harmony,
      colors: optimizedColors,
      accessibility: this.config.validateAccessibility ?
        this.validateHarmonyAccessibility(optimizedColors) :
        undefined,
      metadata: {
        ...harmony.metadata,
        optimizedFor: colorBlindnessType,
        originalColors: harmony.colors
      }
    };
  }

  /**
   * Clear harmony cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private methods

  private parseColorToHSL(color: string): HSLColor {
    // Handle different color formats
    if (color.startsWith('#')) {
      return this.hexToHSL(color);
    } else if (color.startsWith('rgb')) {
      return this.rgbToHSL(color);
    } else if (color.startsWith('hsl')) {
      return this.parseHSLString(color);
    } else {
      // Try to parse as named color or fallback to black
      return this.namedColorToHSL(color) || { h: 0, s: 0, l: 0 };
    }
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
        case r:
          h = ((g - b) / diff) + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / diff + 2;
          break;
        case b:
          h = (r - g) / diff + 4;
          break;
      }
      h /= 6;
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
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
        case r:
          h = ((g - b) / diff) + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / diff + 2;
          break;
        case b:
          h = (r - g) / diff + 4;
          break;
      }
      h /= 6;
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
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

  private namedColorToHSL(colorName: string): HSLColor | null {
    const namedColors: Record<string, string> = {
      'red': '#FF0000',
      'green': '#008000',
      'blue': '#0000FF',
      'yellow': '#FFFF00',
      'cyan': '#00FFFF',
      'magenta': '#FF00FF',
      'black': '#000000',
      'white': '#FFFFFF',
      'gray': '#808080',
      'orange': '#FFA500',
      'purple': '#800080',
      'pink': '#FFC0CB'
    };

    const hex = namedColors[colorName.toLowerCase()];
    return hex ? this.hexToHSL(hex) : null;
  }

  private hslToString(hsl: HSLColor): string {
    return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
  }

  private hslToHex(hsl: HSLColor): string {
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

    const toHex = (c: number) => {
      const hex = Math.round(c * 255).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  private generateVariations(
    colors: HSLColor[],
    options: HarmonyOptions
  ): ColorVariations {
    const variations: ColorVariations = {};

    if (options.generateTints !== false) {
      variations.tints = colors.map(color =>
        this.hslToString({ ...color, l: Math.min(100, color.l + 20) })
      );
    }

    if (options.generateShades !== false) {
      variations.shades = colors.map(color =>
        this.hslToString({ ...color, l: Math.max(0, color.l - 20) })
      );
    }

    if (options.generateTones !== false) {
      variations.tones = colors.map(color =>
        this.hslToString({ ...color, s: Math.max(0, color.s - 20) })
      );
    }

    if (options.generateVibrant !== false) {
      variations.vibrant = colors.map(color =>
        this.hslToString({ ...color, s: Math.min(100, color.s + 20) })
      );
    }

    return variations;
  }

  private validateHarmonyAccessibility(colors: string[]): ColorAccessibilityValidation {
    const contrastPairs: ContrastPair[] = [];
    let wcagCompliant = true;
    let colorBlindSafe = true;

    // Check contrast between all color pairs
    for (let i = 0; i < colors.length; i++) {
      for (let j = i + 1; j < colors.length; j++) {
        const contrast = this.calculateContrast(colors[i], colors[j]);
        const pair: ContrastPair = {
          color1: colors[i],
          color2: colors[j],
          contrast,
          wcagAA: contrast >= 4.5,
          wcagAAA: contrast >= 7
        };

        contrastPairs.push(pair);

        if (!pair.wcagAA) {
          wcagCompliant = false;
        }
      }
    }

    // Basic color blindness check (simplified)
    const colorBlindnessTypes: ColorBlindnessType[] = ['deuteranopia', 'protanopia', 'tritanopia'];
    for (const type of colorBlindnessTypes) {
      const simulatedColors = colors.map(color => this.simulateColorBlindness(color, type));
      const uniqueColors = new Set(simulatedColors);
      if (uniqueColors.size < colors.length) {
        colorBlindSafe = false;
        break;
      }
    }

    return {
      contrastPairs,
      wcagCompliant,
      colorBlindSafe,
      recommendations: this.generateAccessibilityRecommendations(contrastPairs, wcagCompliant, colorBlindSafe)
    };
  }

  private calculateContrast(color1: string, color2: string): number {
    const getLuminance = (color: string): number => {
      const hsl = this.parseColorToHSL(color);
      const rgb = this.hslToRgb(hsl);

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

  private hslToRgb(hsl: HSLColor): { r: number; g: number; b: number } {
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

  private simulateColorBlindness(color: string, type: ColorBlindnessType): string {
    const rgb = this.hslToRgb(this.parseColorToHSL(color));

    // Simplified color blindness simulation matrices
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
    const r = rgb.r * matrix[0][0] + rgb.g * matrix[0][1] + rgb.b * matrix[0][2];
    const g = rgb.r * matrix[1][0] + rgb.g * matrix[1][1] + rgb.b * matrix[1][2];
    const b = rgb.r * matrix[2][0] + rgb.g * matrix[2][1] + rgb.b * matrix[2][2];

    return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
  }

  private adjustColorForColorBlindness(color: string, type: ColorBlindnessType): string {
    const hsl = this.parseColorToHSL(color);

    // Adjust hue based on color blindness type
    switch (type) {
      case 'deuteranopia':
      case 'protanopia':
        // Adjust red-green confusion
        if (hsl.h >= 0 && hsl.h <= 60) {
          hsl.h = Math.min(60, hsl.h + 15);
        } else if (hsl.h >= 120 && hsl.h <= 180) {
          hsl.h = Math.max(120, hsl.h - 15);
        }
        break;
      case 'tritanopia':
        // Adjust blue-yellow confusion
        if (hsl.h >= 180 && hsl.h <= 240) {
          hsl.h = Math.min(240, hsl.h + 15);
        } else if (hsl.h >= 60 && hsl.h <= 120) {
          hsl.h = Math.max(60, hsl.h - 15);
        }
        break;
    }

    return this.hslToString(hsl);
  }

  private generateAccessibilityRecommendations(
    contrastPairs: ContrastPair[],
    wcagCompliant: boolean,
    colorBlindSafe: boolean
  ): string[] {
    const recommendations: string[] = [];

    if (!wcagCompliant) {
      recommendations.push('Some color pairs do not meet WCAG AA contrast requirements (4.5:1)');
      recommendations.push('Consider adjusting lightness values to improve contrast');
    }

    if (!colorBlindSafe) {
      recommendations.push('Color harmony may not be distinguishable for color blind users');
      recommendations.push('Consider using different hues or adding patterns/textures');
    }

    const lowContrastPairs = contrastPairs.filter(pair => pair.contrast < 3);
    if (lowContrastPairs.length > 0) {
      recommendations.push(`${lowContrastPairs.length} color pairs have very low contrast (< 3:1)`);
    }

    return recommendations;
  }
}

// Supporting interfaces and types
interface HarmonyGenerationConfig {
  cacheResults?: boolean;
  validateAccessibility?: boolean;
  generateFallbacks?: boolean;
  optimizeForColorBlindness?: boolean;
}

interface HarmonyOptions {
  analogousStep?: number;
  splitAngle?: number;
  lightnessRange?: { min: number; max: number };
  saturationRange?: { min: number; max: number };
  generateTints?: boolean;
  generateShades?: boolean;
  generateTones?: boolean;
  generateVibrant?: boolean;
}

interface ColorHarmonyResult {
  type: HarmonyType;
  baseColor: string;
  colors: string[];
  variations?: ColorVariations;
  accessibility?: ColorAccessibilityValidation;
  metadata: HarmonyMetadata;
}

interface HSLColor {
  h: number;
  s: number;
  l: number;
}

interface ColorVariations {
  tints?: string[];
  shades?: string[];
  tones?: string[];
  vibrant?: string[];
}

interface ContrastPair {
  color1: string;
  color2: string;
  contrast: number;
  wcagAA: boolean;
  wcagAAA: boolean;
}

interface ColorAccessibilityValidation {
  contrastPairs: ContrastPair[];
  wcagCompliant: boolean;
  colorBlindSafe: boolean;
  recommendations: string[];
}

interface HarmonyMetadata {
  algorithm: string;
  baseHue: number;
  generatedAt: number;
  [key: string]: any;
}

interface GeneratedHarmony {
  result: ColorHarmonyResult;
  timestamp: number;
}

interface ColorHarmonyTokens {
  base: Record<string, string>;
  variations: Record<string, Record<string, string>>;
  accessibility: Record<string, any>;
  metadata: HarmonyMetadata;
}

type HarmonyType = 'complementary' | 'triadic' | 'analogous' | 'monochromatic' | 'tetradic' | 'split-complementary' | 'custom';
type ColorBlindnessType = 'deuteranopia' | 'protanopia' | 'tritanopia';

// Utility functions
export function createColorHarmonyGenerator(
  support: EnhancedModernCSSSupport,
  config?: HarmonyGenerationConfig
): ColorHarmonyGenerator {
  return new ColorHarmonyGenerator(support, config);
}

export function generateComplementaryHarmony(
  baseColor: string,
  support: EnhancedModernCSSSupport,
  options?: HarmonyOptions
): ColorHarmonyResult {
  const generator = new ColorHarmonyGenerator(support);
  return generator.generateComplementary(baseColor, options);
}

export function generateTriadicHarmony(
  baseColor: string,
  support: EnhancedModernCSSSupport,
  options?: HarmonyOptions
): ColorHarmonyResult {
  const generator = new ColorHarmonyGenerator(support);
  return generator.generateTriadic(baseColor, options);
}

export function generateAnalogousHarmony(
  baseColor: string,
  count: number,
  support: EnhancedModernCSSSupport,
  options?: HarmonyOptions
): ColorHarmonyResult {
  const generator = new ColorHarmonyGenerator(support);
  return generator.generateAnalogous(baseColor, count, options);
}
