import type {
  EnhancedModernCSSSupport,
  ColorSpaceConversionOptions,
  ColorSpaceResult
} from './types';

/**
 * Color Space Conversion Tools
 * Provides comprehensive color space conversion capabilities including
 * RGB, HSL, HSV, LAB, XYZ, LCH, and other color spaces with high precision.
 */
export class ColorSpaceConverter {
  private support: EnhancedModernCSSSupport;
  private cache: Map<string, ColorSpaceResult> = new Map();
  private config: ColorSpaceConfig;

  constructor(support: EnhancedModernCSSSupport, config: ColorSpaceConfig = {}) {
    this.support = support;
    this.config = {
      cacheResults: config.cacheResults !== false,
      precision: config.precision || 6,
      whitePoint: config.whitePoint || 'D65',
      gammaCorrection: config.gammaCorrection !== false,
      ...config
    };
  }

  /**
   * Convert color to different color spaces
   */
  convert(color: string, targetSpace: ColorSpace): ColorSpaceResult {
    const cacheKey = `${color}-${targetSpace}`;

    if (this.config.cacheResults && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const sourceRGB = this.parseColorToRGB(color);
    let result: ColorSpaceResult;

    switch (targetSpace) {
      case 'rgb':
        result = { space: 'rgb', values: [sourceRGB.r, sourceRGB.g, sourceRGB.b] };
        break;
      case 'hsl':
        const hsl = this.rgbToHSL(sourceRGB);
        result = { space: 'hsl', values: [hsl.h, hsl.s, hsl.l] };
        break;
      case 'hsv':
        const hsv = this.rgbToHSV(sourceRGB);
        result = { space: 'hsv', values: [hsv.h, hsv.s, hsv.v] };
        break;
      case 'lab':
        const lab = this.rgbToLAB(sourceRGB);
        result = { space: 'lab', values: [lab.l, lab.a, lab.b] };
        break;
      case 'xyz':
        const xyz = this.rgbToXYZ(sourceRGB);
        result = { space: 'xyz', values: [xyz.x, xyz.y, xyz.z] };
        break;
      case 'lch':
        const lch = this.rgbToLCH(sourceRGB);
        result = { space: 'lch', values: [lch.l, lch.c, lch.h] };
        break;
      case 'oklab':
        const oklab = this.rgbToOKLAB(sourceRGB);
        result = { space: 'oklab', values: [oklab.l, oklab.a, oklab.b] };
        break;
      case 'oklch':
        const oklch = this.rgbToOKLCH(sourceRGB);
        result = { space: 'oklch', values: [oklch.l, oklch.c, oklch.h] };
        break;
      default:
        result = { space: 'rgb', values: [sourceRGB.r, sourceRGB.g, sourceRGB.b] };
    }

    // Round values to specified precision
    const precision = this.config.precision || 6;
    result.values = result.values.map(v =>
      Math.round(v * Math.pow(10, precision)) / Math.pow(10, precision)
    );

    // Cache result
    if (this.config.cacheResults) {
      this.cache.set(cacheKey, result);
    }

    return result;
  }

  /**
   * Convert from one color space to another
   */
  convertBetween(
    values: number[],
    fromSpace: ColorSpace,
    toSpace: ColorSpace
  ): ColorSpaceResult {
    // First convert to RGB as intermediate
    let rgb: RGBColor;

    switch (fromSpace) {
      case 'rgb':
        rgb = { r: values[0], g: values[1], b: values[2] };
        break;
      case 'hsl':
        rgb = this.hslToRGB({ h: values[0], s: values[1], l: values[2] });
        break;
      case 'hsv':
        rgb = this.hsvToRGB({ h: values[0], s: values[1], v: values[2] });
        break;
      case 'lab':
        rgb = this.labToRGB({ l: values[0], a: values[1], b: values[2] });
        break;
      case 'xyz':
        rgb = this.xyzToRGB({ x: values[0], y: values[1], z: values[2] });
        break;
      case 'lch':
        rgb = this.lchToRGB({ l: values[0], c: values[1], h: values[2] });
        break;
      case 'oklab':
        rgb = this.oklabToRGB({ l: values[0], a: values[1], b: values[2] });
        break;
      case 'oklch':
        rgb = this.oklchToRGB({ l: values[0], c: values[1], h: values[2] });
        break;
      default:
        rgb = { r: values[0], g: values[1], b: values[2] };
    }

    // Convert RGB to target space
    return this.convert(this.rgbToString(rgb), toSpace);
  }

  /**
   * Get color difference using Delta E algorithms
   */
  getDeltaE(color1: string, color2: string, algorithm: DeltaEAlgorithm = 'cie2000'): number {
    const lab1 = this.rgbToLAB(this.parseColorToRGB(color1));
    const lab2 = this.rgbToLAB(this.parseColorToRGB(color2));

    switch (algorithm) {
      case 'cie76':
        return this.deltaE76(lab1, lab2);
      case 'cie94':
        return this.deltaE94(lab1, lab2);
      case 'cie2000':
        return this.deltaE2000(lab1, lab2);
      case 'cmc':
        return this.deltaECMC(lab1, lab2);
      default:
        return this.deltaE2000(lab1, lab2);
    }
  }

  /**
   * Find closest color in a palette
   */
  findClosestColor(
    targetColor: string,
    palette: string[],
    algorithm: DeltaEAlgorithm = 'cie2000'
  ): ClosestColorResult {
    let minDistance = Infinity;
    let closestColor = palette[0];
    let closestIndex = 0;

    palette.forEach((color, index) => {
      const distance = this.getDeltaE(targetColor, color, algorithm);
      if (distance < minDistance) {
        minDistance = distance;
        closestColor = color;
        closestIndex = index;
      }
    });

    return {
      color: closestColor,
      index: closestIndex,
      distance: minDistance,
      algorithm
    };
  }

  /**
   * Generate color gamut information
   */
  getGamutInfo(color: string): GamutInfo {
    const rgb = this.parseColorToRGB(color);
    const xyz = this.rgbToXYZ(rgb);
    const lab = this.xyzToLAB(xyz);
    const lch = this.labToLCH(lab);

    return {
      inSRGB: this.isInSRGBGamut(rgb),
      inP3: this.isInP3Gamut(xyz),
      inRec2020: this.isInRec2020Gamut(xyz),
      chromaticity: {
        x: xyz.x / (xyz.x + xyz.y + xyz.z),
        y: xyz.y / (xyz.x + xyz.y + xyz.z)
      },
      chroma: lch.c,
      lightness: lch.l
    };
  }

  /**
   * Convert color to CSS color function
   */
  toCSSColor(color: string, targetSpace: ColorSpace = 'rgb'): string {
    const result = this.convert(color, targetSpace);

    switch (targetSpace) {
      case 'rgb':
        return `rgb(${result.values[0]} ${result.values[1]} ${result.values[2]})`;
      case 'hsl':
        return `hsl(${result.values[0]} ${result.values[1]}% ${result.values[2]}%)`;
      case 'lab':
        return `lab(${result.values[0]}% ${result.values[1]} ${result.values[2]})`;
      case 'lch':
        return `lch(${result.values[0]}% ${result.values[1]} ${result.values[2]})`;
      case 'oklab':
        return `oklab(${result.values[0]} ${result.values[1]} ${result.values[2]})`;
      case 'oklch':
        return `oklch(${result.values[0]} ${result.values[1]} ${result.values[2]})`;
      default:
        return `rgb(${result.values[0]} ${result.values[1]} ${result.values[2]})`;
    }
  }

  /**
   * Clear conversion cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Private conversion methods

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

  private hexToRGB(hex: string): RGBColor {
    return {
      r: parseInt(hex.slice(1, 3), 16),
      g: parseInt(hex.slice(3, 5), 16),
      b: parseInt(hex.slice(5, 7), 16)
    };
  }

  private parseRGBString(rgb: string): RGBColor {
    const match = rgb.match(/rgb\((\d+),?\s*(\d+),?\s*(\d+)\)/);
    if (!match) return { r: 0, g: 0, b: 0 };

    return {
      r: parseInt(match[1]),
      g: parseInt(match[2]),
      b: parseInt(match[3])
    };
  }

  private parseHSLString(hsl: string): HSLColor {
    const match = hsl.match(/hsl\((\d+),?\s*(\d+)%?,?\s*(\d+)%?\)/);
    if (!match) return { h: 0, s: 0, l: 0 };

    return {
      h: parseInt(match[1]),
      s: parseInt(match[2]),
      l: parseInt(match[3])
    };
  }

  private rgbToString(rgb: RGBColor): string {
    return `rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`;
  }

  // RGB to other color spaces
  private rgbToHSL(rgb: RGBColor): HSLColor {
    const r = rgb.r / 255;
    const g = rgb.g / 255;
    const b = rgb.b / 255;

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
      h: h * 360,
      s: s * 100,
      l: l * 100
    };
  }

  private rgbToHSV(rgb: RGBColor): HSVColor {
    const r = rgb.r / 255;
    const g = rgb.g / 255;
    const b = rgb.b / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const diff = max - min;

    const v = max;
    const s = max === 0 ? 0 : diff / max;

    let h = 0;
    if (diff !== 0) {
      switch (max) {
        case r: h = ((g - b) / diff) + (g < b ? 6 : 0); break;
        case g: h = (b - r) / diff + 2; break;
        case b: h = (r - g) / diff + 4; break;
      }
      h /= 6;
    }

    return {
      h: h * 360,
      s: s * 100,
      v: v * 100
    };
  }

  private rgbToXYZ(rgb: RGBColor): XYZColor {
    let r = rgb.r / 255;
    let g = rgb.g / 255;
    let b = rgb.b / 255;

    // Apply gamma correction
    if (this.config.gammaCorrection) {
      r = r > 0.04045 ? Math.pow((r + 0.055) / 1.055, 2.4) : r / 12.92;
      g = g > 0.04045 ? Math.pow((g + 0.055) / 1.055, 2.4) : g / 12.92;
      b = b > 0.04045 ? Math.pow((b + 0.055) / 1.055, 2.4) : b / 12.92;
    }

    // sRGB to XYZ matrix (D65 illuminant)
    const x = r * 0.4124564 + g * 0.3575761 + b * 0.1804375;
    const y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750;
    const z = r * 0.0193339 + g * 0.1191920 + b * 0.9503041;

    return { x: x * 100, y: y * 100, z: z * 100 };
  }

  private rgbToLAB(rgb: RGBColor): LABColor {
    const xyz = this.rgbToXYZ(rgb);
    return this.xyzToLAB(xyz);
  }

  private rgbToLCH(rgb: RGBColor): LCHColor {
    const lab = this.rgbToLAB(rgb);
    return this.labToLCH(lab);
  }

  private rgbToOKLAB(rgb: RGBColor): OKLABColor {
    const xyz = this.rgbToXYZ(rgb);

    // XYZ to linear RGB (for OKLAB)
    let r = xyz.x * 0.01 * 1.2270138511 + xyz.y * 0.01 * -0.5577999807 + xyz.z * 0.01 * 0.2812561490;
    let g = xyz.x * 0.01 * -0.0405801784 + xyz.y * 0.01 * 1.1122568696 + xyz.z * 0.01 * -0.0716766787;
    let b = xyz.x * 0.01 * -0.0763812845 + xyz.y * 0.01 * -0.4214819784 + xyz.z * 0.01 * 1.5861632204;

    // Apply cube root
    r = Math.cbrt(r);
    g = Math.cbrt(g);
    b = Math.cbrt(b);

    // Linear RGB to OKLAB
    const l = 0.2104542553 * r + 0.7936177850 * g - 0.0040720468 * b;
    const a = 1.9779984951 * r - 2.4285922050 * g + 0.4505937099 * b;
    const bValue = 0.0259040371 * r + 0.7827717662 * g - 0.8086757660 * b;

    return { l, a, b: bValue };
  }

  private rgbToOKLCH(rgb: RGBColor): OKLCHColor {
    const oklab = this.rgbToOKLAB(rgb);
    return this.oklabToOKLCH(oklab);
  }

  // Conversion from other color spaces to RGB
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

  private hsvToRGB(hsv: HSVColor): RGBColor {
    const h = hsv.h / 360;
    const s = hsv.s / 100;
    const v = hsv.v / 100;

    const i = Math.floor(h * 6);
    const f = h * 6 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);

    let r, g, b;

    switch (i % 6) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      case 5: r = v; g = p; b = q; break;
      default: r = g = b = 0;
    }

    return {
      r: Math.round(r * 255),
      g: Math.round(g * 255),
      b: Math.round(b * 255)
    };
  }

  private xyzToRGB(xyz: XYZColor): RGBColor {
    const x = xyz.x / 100;
    const y = xyz.y / 100;
    const z = xyz.z / 100;

    // XYZ to sRGB matrix (D65 illuminant)
    let r = x * 3.2404542 + y * -1.5371385 + z * -0.4985314;
    let g = x * -0.9692660 + y * 1.8760108 + z * 0.0415560;
    let b = x * 0.0556434 + y * -0.2040259 + z * 1.0572252;

    // Apply gamma correction
    if (this.config.gammaCorrection) {
      r = r > 0.0031308 ? 1.055 * Math.pow(r, 1 / 2.4) - 0.055 : 12.92 * r;
      g = g > 0.0031308 ? 1.055 * Math.pow(g, 1 / 2.4) - 0.055 : 12.92 * g;
      b = b > 0.0031308 ? 1.055 * Math.pow(b, 1 / 2.4) - 0.055 : 12.92 * b;
    }

    return {
      r: Math.max(0, Math.min(255, Math.round(r * 255))),
      g: Math.max(0, Math.min(255, Math.round(g * 255))),
      b: Math.max(0, Math.min(255, Math.round(b * 255)))
    };
  }

  private labToRGB(lab: LABColor): RGBColor {
    const xyz = this.labToXYZ(lab);
    return this.xyzToRGB(xyz);
  }

  private lchToRGB(lch: LCHColor): RGBColor {
    const lab = this.lchToLAB(lch);
    return this.labToRGB(lab);
  }

  private oklabToRGB(oklab: OKLABColor): RGBColor {
    // OKLAB to linear RGB
    let r = oklab.l + 0.3963377774 * oklab.a + 0.2158037573 * oklab.b;
    let g = oklab.l - 0.1055613458 * oklab.a - 0.0638541728 * oklab.b;
    let b = oklab.l - 0.0894841775 * oklab.a - 1.2914855480 * oklab.b;

    // Apply cube
    r = r * r * r;
    g = g * g * g;
    b = b * b * b;

    // Linear RGB to XYZ
    const x = (r * 0.8189330101 + g * -0.3282678426 + b * 0.0482317119) * 100;
    const y = (r * -0.0329845436 + g * 1.0979797637 + b * -0.0649953201) * 100;
    const z = (r * 0.0482003018 + g * 0.2599040371 + b * 0.6837660553) * 100;

    return this.xyzToRGB({ x, y, z });
  }

  private oklchToRGB(oklch: OKLCHColor): RGBColor {
    const oklab = this.oklchToOKLAB(oklch);
    return this.oklabToRGB(oklab);
  }

  // Helper conversion methods
  private xyzToLAB(xyz: XYZColor): LABColor {
    // D65 white point
    const xn = 95.047;
    const yn = 100.000;
    const zn = 108.883;

    let x = xyz.x / xn;
    let y = xyz.y / yn;
    let z = xyz.z / zn;

    x = x > 0.008856 ? Math.pow(x, 1/3) : (7.787 * x + 16/116);
    y = y > 0.008856 ? Math.pow(y, 1/3) : (7.787 * y + 16/116);
    z = z > 0.008856 ? Math.pow(z, 1/3) : (7.787 * z + 16/116);

    const l = 116 * y - 16;
    const a = 500 * (x - y);
    const b = 200 * (y - z);

    return { l, a, b };
  }

  private labToXYZ(lab: LABColor): XYZColor {
    // D65 white point
    const xn = 95.047;
    const yn = 100.000;
    const zn = 108.883;

    const fy = (lab.l + 16) / 116;
    const fx = lab.a / 500 + fy;
    const fz = fy - lab.b / 200;

    const x = fx > 0.206897 ? Math.pow(fx, 3) : (fx - 16/116) / 7.787;
    const y = fy > 0.206897 ? Math.pow(fy, 3) : (fy - 16/116) / 7.787;
    const z = fz > 0.206897 ? Math.pow(fz, 3) : (fz - 16/116) / 7.787;

    return {
      x: x * xn,
      y: y * yn,
      z: z * zn
    };
  }

  private labToLCH(lab: LABColor): LCHColor {
    const c = Math.sqrt(lab.a * lab.a + lab.b * lab.b);
    let h = Math.atan2(lab.b, lab.a) * 180 / Math.PI;
    if (h < 0) h += 360;

    return { l: lab.l, c, h };
  }

  private lchToLAB(lch: LCHColor): LABColor {
    const hRad = lch.h * Math.PI / 180;
    const a = lch.c * Math.cos(hRad);
    const b = lch.c * Math.sin(hRad);

    return { l: lch.l, a, b };
  }

  private oklabToOKLCH(oklab: OKLABColor): OKLCHColor {
    const c = Math.sqrt(oklab.a * oklab.a + oklab.b * oklab.b);
    let h = Math.atan2(oklab.b, oklab.a) * 180 / Math.PI;
    if (h < 0) h += 360;

    return { l: oklab.l, c, h };
  }

  private oklchToOKLAB(oklch: OKLCHColor): OKLABColor {
    const hRad = oklch.h * Math.PI / 180;
    const a = oklch.c * Math.cos(hRad);
    const b = oklch.c * Math.sin(hRad);

    return { l: oklch.l, a, b };
  }

  // Delta E calculations
  private deltaE76(lab1: LABColor, lab2: LABColor): number {
    const deltaL = lab1.l - lab2.l;
    const deltaA = lab1.a - lab2.a;
    const deltaB = lab1.b - lab2.b;

    return Math.sqrt(deltaL * deltaL + deltaA * deltaA + deltaB * deltaB);
  }

  private deltaE94(lab1: LABColor, lab2: LABColor): number {
    const deltaL = lab1.l - lab2.l;
    const deltaA = lab1.a - lab2.a;
    const deltaB = lab1.b - lab2.b;

    const c1 = Math.sqrt(lab1.a * lab1.a + lab1.b * lab1.b);
    const c2 = Math.sqrt(lab2.a * lab2.a + lab2.b * lab2.b);
    const deltaC = c1 - c2;

    const deltaH = Math.sqrt(deltaA * deltaA + deltaB * deltaB - deltaC * deltaC);

    const sl = 1;
    const sc = 1 + 0.045 * c1;
    const sh = 1 + 0.015 * c1;

    return Math.sqrt(
      Math.pow(deltaL / sl, 2) +
      Math.pow(deltaC / sc, 2) +
      Math.pow(deltaH / sh, 2)
    );
  }

  private deltaE2000(lab1: LABColor, lab2: LABColor): number {
    // Simplified CIEDE2000 implementation
    const deltaL = lab2.l - lab1.l;
    const avgL = (lab1.l + lab2.l) / 2;

    const c1 = Math.sqrt(lab1.a * lab1.a + lab1.b * lab1.b);
    const c2 = Math.sqrt(lab2.a * lab2.a + lab2.b * lab2.b);
    const avgC = (c1 + c2) / 2;

    const g = 0.5 * (1 - Math.sqrt(Math.pow(avgC, 7) / (Math.pow(avgC, 7) + Math.pow(25, 7))));

    const a1Prime = lab1.a * (1 + g);
    const a2Prime = lab2.a * (1 + g);

    const c1Prime = Math.sqrt(a1Prime * a1Prime + lab1.b * lab1.b);
    const c2Prime = Math.sqrt(a2Prime * a2Prime + lab2.b * lab2.b);

    const deltaC = c2Prime - c1Prime;
    const avgCPrime = (c1Prime + c2Prime) / 2;

    let h1Prime = Math.atan2(lab1.b, a1Prime) * 180 / Math.PI;
    let h2Prime = Math.atan2(lab2.b, a2Prime) * 180 / Math.PI;

    if (h1Prime < 0) h1Prime += 360;
    if (h2Prime < 0) h2Prime += 360;

    let deltaH = h2Prime - h1Prime;
    if (Math.abs(deltaH) > 180) {
      deltaH = deltaH > 0 ? deltaH - 360 : deltaH + 360;
    }

    const deltaHPrime = 2 * Math.sqrt(c1Prime * c2Prime) * Math.sin(deltaH * Math.PI / 360);

    const avgHPrime = Math.abs(h1Prime - h2Prime) > 180 ?
      (h1Prime + h2Prime + 360) / 2 : (h1Prime + h2Prime) / 2;

    const t = 1 - 0.17 * Math.cos((avgHPrime - 30) * Math.PI / 180) +
      0.24 * Math.cos(2 * avgHPrime * Math.PI / 180) +
      0.32 * Math.cos((3 * avgHPrime + 6) * Math.PI / 180) -
      0.20 * Math.cos((4 * avgHPrime - 63) * Math.PI / 180);

    const sl = 1 + (0.015 * Math.pow(avgL - 50, 2)) / Math.sqrt(20 + Math.pow(avgL - 50, 2));
    const sc = 1 + 0.045 * avgCPrime;
    const sh = 1 + 0.015 * avgCPrime * t;

    const rt = -2 * Math.sqrt(Math.pow(avgCPrime, 7) / (Math.pow(avgCPrime, 7) + Math.pow(25, 7))) *
      Math.sin(60 * Math.exp(-Math.pow((avgHPrime - 275) / 25, 2)) * Math.PI / 180);

    return Math.sqrt(
      Math.pow(deltaL / sl, 2) +
      Math.pow(deltaC / sc, 2) +
      Math.pow(deltaHPrime / sh, 2) +
      rt * (deltaC / sc) * (deltaHPrime / sh)
    );
  }

  private deltaECMC(lab1: LABColor, lab2: LABColor, l: number = 2, c: number = 1): number {
    const deltaL = lab1.l - lab2.l;
    const deltaA = lab1.a - lab2.a;
    const deltaB = lab1.b - lab2.b;

    const c1 = Math.sqrt(lab1.a * lab1.a + lab1.b * lab1.b);
    const c2 = Math.sqrt(lab2.a * lab2.a + lab2.b * lab2.b);
    const deltaC = c1 - c2;

    const deltaH = Math.sqrt(deltaA * deltaA + deltaB * deltaB - deltaC * deltaC);

    const h1 = Math.atan2(lab1.b, lab1.a) * 180 / Math.PI;
    const h1Normalized = h1 < 0 ? h1 + 360 : h1;

    const f = Math.sqrt(Math.pow(c1, 4) / (Math.pow(c1, 4) + 1900));
    const t = h1Normalized >= 164 && h1Normalized <= 345 ?
      0.56 + Math.abs(0.2 * Math.cos((h1Normalized + 168) * Math.PI / 180)) :
      0.36 + Math.abs(0.4 * Math.cos((h1Normalized + 35) * Math.PI / 180));

    const sl = lab1.l < 16 ? 0.511 : (0.040975 * lab1.l) / (1 + 0.01765 * lab1.l);
    const sc = ((0.0638 * c1) / (1 + 0.0131 * c1)) + 0.638;
    const sh = sc * (f * t + 1 - f);

    return Math.sqrt(
      Math.pow(deltaL / (l * sl), 2) +
      Math.pow(deltaC / (c * sc), 2) +
      Math.pow(deltaH / sh, 2)
    );
  }

  // Gamut checking methods
  private isInSRGBGamut(rgb: RGBColor): boolean {
    return rgb.r >= 0 && rgb.r <= 255 &&
           rgb.g >= 0 && rgb.g <= 255 &&
           rgb.b >= 0 && rgb.b <= 255;
  }

  private isInP3Gamut(xyz: XYZColor): boolean {
    // Simplified P3 gamut check
    const x = xyz.x / 100;
    const y = xyz.y / 100;
    const z = xyz.z / 100;

    // P3 to XYZ matrix (approximate)
    const r = x * 2.4934969119 + y * -0.9313836179 + z * -0.4027107845;
    const g = x * -0.8294889696 + y * 1.7626640603 + z * 0.0236246858;
    const b = x * 0.0358458302 + y * -0.0761723893 + z * 0.9568845240;

    return r >= 0 && r <= 1 && g >= 0 && g <= 1 && b >= 0 && b <= 1;
  }

  private isInRec2020Gamut(xyz: XYZColor): boolean {
    // Simplified Rec2020 gamut check
    const x = xyz.x / 100;
    const y = xyz.y / 100;
    const z = xyz.z / 100;

    // Rec2020 to XYZ matrix (approximate)
    const r = x * 1.7166511 + y * -0.3556708 + z * -0.2533663;
    const g = x * -0.6666844 + y * 1.6164812 + z * 0.0157685;
    const b = x * 0.0176399 + y * -0.0427706 + z * 0.9421031;

    return r >= 0 && r <= 1 && g >= 0 && g <= 1 && b >= 0 && b <= 1;
  }
}

// Supporting interfaces and types
interface ColorSpaceConfig {
  cacheResults?: boolean;
  precision?: number;
  whitePoint?: 'D65' | 'D50' | 'A' | 'C';
  gammaCorrection?: boolean;
}

interface ColorSpaceResult {
  space: ColorSpace;
  values: number[];
}

interface ClosestColorResult {
  color: string;
  index: number;
  distance: number;
  algorithm: DeltaEAlgorithm;
}

interface GamutInfo {
  inSRGB: boolean;
  inP3: boolean;
  inRec2020: boolean;
  chromaticity: {
    x: number;
    y: number;
  };
  chroma: number;
  lightness: number;
}

interface RGBColor {
  r: number;
  g: number;
  b: number;
}

interface HSLColor {
  h: number;
  s: number;
  l: number;
}

interface HSVColor {
  h: number;
  s: number;
  v: number;
}

interface XYZColor {
  x: number;
  y: number;
  z: number;
}

interface LABColor {
  l: number;
  a: number;
  b: number;
}

interface LCHColor {
  l: number;
  c: number;
  h: number;
}

interface OKLABColor {
  l: number;
  a: number;
  b: number;
}

interface OKLCHColor {
  l: number;
  c: number;
  h: number;
}

type ColorSpace = 'rgb' | 'hsl' | 'hsv' | 'lab' | 'xyz' | 'lch' | 'oklab' | 'oklch';
type DeltaEAlgorithm = 'cie76' | 'cie94' | 'cie2000' | 'cmc';

// Utility functions
export function createColorSpaceConverter(
  support: EnhancedModernCSSSupport,
  config?: ColorSpaceConfig
): ColorSpaceConverter {
  return new ColorSpaceConverter(support, config);
}

export function convertColorSpace(
  color: string,
  targetSpace: ColorSpace,
  support: EnhancedModernCSSSupport
): ColorSpaceResult {
  const converter = new ColorSpaceConverter(support);
  return converter.convert(color, targetSpace);
}

export function getColorDifference(
  color1: string,
  color2: string,
  algorithm: DeltaEAlgorithm,
  support: EnhancedModernCSSSupport
): number {
  const converter = new ColorSpaceConverter(support);
  return converter.getDeltaE(color1, color2, algorithm);
}

export function findClosestColorInPalette(
  targetColor: string,
  palette: string[],
  support: EnhancedModernCSSSupport,
  algorithm?: DeltaEAlgorithm
): ClosestColorResult {
  const converter = new ColorSpaceConverter(support);
  return converter.findClosestColor(targetColor, palette, algorithm);
}
