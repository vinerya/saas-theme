import type { ModernCSSFeatures } from './modern-features';

export interface ThemeMetadata {
  name: string;
  version: string;
  tenant: string;
  description?: string;
  author?: string;
}

export interface ColorValue {
  light?: string;
  dark?: string;
  highContrast?: string;
}

export interface ColorTokens {
  [key: string]: string | ColorValue;
}

export interface TypographyTokens {
  fontFamily?: {
    [key: string]: string[];
  };
  fontSize?: {
    [key: string]: string;
  };
  fontWeight?: {
    [key: string]: number | string;
  };
  lineHeight?: {
    [key: string]: number | string;
  };
}

export interface SpacingTokens {
  [key: string]: string;
}

export interface BorderRadiusTokens {
  [key: string]: string;
}

export interface ShadowTokens {
  [key: string]: string;
}

export interface BreakpointTokens {
  [key: string]: string;
}

export interface GradientTokens {
  [key: string]: string;
}

export interface AnimationTokens {
  duration?: {
    [key: string]: string;
  };
  easing?: {
    [key: string]: string;
  };
}

export interface EffectTokens {
  blur?: {
    [key: string]: string;
  };
  opacity?: {
    [key: string]: number;
  };
}

export interface ComponentVariant {
  background?: string;
  color?: string;
  border?: string;
  borderRadius?: string;
  padding?: string;
  fontSize?: string;
  fontWeight?: string | number;
  boxShadow?: string;
  transform?: string;
  transition?: string;
  backdropFilter?: string;
}

export interface ComponentTokens {
  button?: {
    variants?: {
      [key: string]: ComponentVariant;
    };
  };
  card?: {
    variants?: {
      [key: string]: ComponentVariant;
    };
  };
}

export interface ThemeTokens {
  colors?: ColorTokens;
  typography?: TypographyTokens;
  spacing?: SpacingTokens;
  borderRadius?: BorderRadiusTokens;
  shadows?: ShadowTokens;
  breakpoints?: BreakpointTokens;
  gradients?: GradientTokens;
  animations?: AnimationTokens;
  effects?: EffectTokens;
  components?: ComponentTokens;
  modern?: ModernCSSFeatures;
}

export interface Theme {
  $schema?: string;
  extends?: string;
  metadata: ThemeMetadata;
  tokens: ThemeTokens;
}

export interface ResolvedTheme extends Theme {
  _resolved: true;
  _parentThemes: string[];
}

export interface AccessibilityConfig {
  wcagLevel?: 'AA' | 'AAA';
  contrastRatios?: {
    normal?: number;
    large?: number;
    enhanced?: number;
  };
  typography?: {
    minimumFontSize?: string;
    maximumLineLength?: number;
    minimumLineHeight?: number;
  };
  focusIndicators?: {
    required?: boolean;
    minimumWidth?: string;
    style?: 'solid' | 'dashed' | 'dotted';
  };
  colorBlindness?: {
    testTypes?: ('protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia')[];
    requireNonColorIdentification?: boolean;
  };
  motionSensitivity?: {
    respectPrefersReducedMotion?: boolean;
    maxAnimationDuration?: string;
  };
  touchTargets?: {
    minimumSize?: string;
    minimumSpacing?: string;
  };
  validation?: {
    enforceContrast?: boolean;
    enforceFontSize?: boolean;
    enforceFocusIndicators?: boolean;
    enforceColorBlindness?: boolean;
    strictMode?: boolean;
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  path: string;
  message: string;
  code: string;
  severity: 'error';
}

export interface ValidationWarning {
  path: string;
  message: string;
  code: string;
  severity: 'warning';
}

export interface BuildOptions {
  outputDir: string;
  format: 'css' | 'scss' | 'less';
  minify?: boolean;
  sourceMaps?: boolean;
  prefix?: string;
}

// Enhanced BuildOptions with modern CSS support
export interface ModernBuildOptions extends BuildOptions {
  modern?: boolean;
  containerQueries?: boolean;
  cssLayers?: boolean;
  logicalProperties?: boolean;
  colorFunctions?: boolean;
  polyfills?: boolean;
  featureDetection?: boolean;
}

// Enhanced Theme interface
export interface EnhancedTheme extends ResolvedTheme {
  tokens: EnhancedThemeTokens;
}

// Feature detection results
export interface ModernCSSSupport {
  containerQueries: boolean;
  cssLayers: boolean;
  logicalProperties: boolean;
  colorFunctions: boolean;
  customProperties: boolean;
}

// Polyfill configuration
export interface PolyfillConfig {
  containerQueries?: {
    enabled: boolean;
    polyfillUrl?: string;
  };
  cssLayers?: {
    enabled: boolean;
    fallbackStrategy: 'cascade' | 'specificity';
  };
  logicalProperties?: {
    enabled: boolean;
    generateFallbacks: boolean;
  };
}

export interface CSSVariables {
  [key: string]: string;
}

export interface ThemeBuilder {
  loadTheme(filePath: string): Promise<Theme>;
  resolveTheme(theme: Theme, basePath?: string): Promise<ResolvedTheme>;
  validateTheme(theme: Theme, accessibilityConfig?: AccessibilityConfig): Promise<ValidationResult>;
  buildCSS(theme: ResolvedTheme, options: BuildOptions): Promise<string>;
  generateVariables(theme: ResolvedTheme, prefix?: string): CSSVariables;
}

export interface ContrastResult {
  ratio: number;
  passes: {
    AA: boolean;
    AAA: boolean;
  };
}

export interface ColorAnalysis {
  hex: string;
  rgb: [number, number, number];
  hsl: [number, number, number];
  luminance: number;
}

// Advanced CSS Features Types

// CSS Anchor Positioning
export interface AnchorPositioningTokens {
  anchors: {
    [key: string]: {
      name: string;
      element?: string; // CSS selector for the anchor element
      fallback?: {
        position: 'absolute' | 'fixed' | 'relative';
        top?: string;
        right?: string;
        bottom?: string;
        left?: string;
      };
    };
  };
  positions: {
    [key: string]: {
      anchor: string; // Reference to anchor name
      positionAnchor?: string;
      insetArea?: string;
      positionArea?: string;
      anchorSize?: string;
      fallbackStrategy?: 'flip' | 'shift' | 'hide' | 'custom';
      customFallback?: Record<string, string>;
    };
  };
}

// View Transitions API
export interface ViewTransitionTokens {
  transitions: {
    [key: string]: {
      duration?: string;
      easing?: string;
      delay?: string;
      viewTransitionName?: string;
      oldImage?: {
        animation?: string;
        mixBlendMode?: string;
      };
      newImage?: {
        animation?: string;
        mixBlendMode?: string;
      };
      group?: {
        animation?: string;
        isolate?: boolean;
      };
    };
  };
  animations: {
    [key: string]: {
      keyframes: Record<string, Record<string, string>>;
      duration: string;
      easing?: string;
      fillMode?: 'none' | 'forwards' | 'backwards' | 'both';
    };
  };
  fallbacks: {
    [key: string]: {
      property: string;
      duration: string;
      easing?: string;
    };
  };
}

// CSS Nesting
export interface CSSNestingTokens {
  rules: {
    [key: string]: {
      selector: string;
      nested: Record<string, string | Record<string, string>>;
      fallback?: Record<string, string>; // Flattened version for non-supporting browsers
    };
  };
  mediaQueries: {
    [key: string]: {
      condition: string;
      nested: Record<string, Record<string, string>>;
    };
  };
  containerQueries: {
    [key: string]: {
      condition: string;
      nested: Record<string, Record<string, string>>;
    };
  };
}

// CSS Houdini Worklets
export interface HoudiniWorkletTokens {
  paintWorklets: {
    [key: string]: {
      name: string;
      url: string;
      properties?: {
        [key: string]: {
          syntax: string;
          initialValue: string;
          inherits?: boolean;
        };
      };
      fallback?: {
        background?: string;
        backgroundImage?: string;
      };
    };
  };
  animationWorklets: {
    [key: string]: {
      name: string;
      url: string;
      timeline?: string;
      fallback?: {
        animation?: string;
        transition?: string;
      };
    };
  };
  layoutWorklets: {
    [key: string]: {
      name: string;
      url: string;
      fallback?: {
        display?: string;
        position?: string;
      };
    };
  };
}

// Advanced CSS Features Collection
export interface AdvancedCSSFeatures {
  anchorPositioning?: AnchorPositioningTokens;
  viewTransitions?: ViewTransitionTokens;
  cssNesting?: CSSNestingTokens;
  houdiniWorklets?: HoudiniWorkletTokens;
}

// Enhanced ModernBuildOptions for advanced features
export interface AdvancedBuildOptions extends ModernBuildOptions {
  anchorPositioning?: boolean;
  viewTransitions?: boolean;
  cssNesting?: boolean;
  houdiniWorklets?: boolean;
  advancedPolyfills?: boolean;
  generateFallbacks?: boolean;
}

// Advanced feature detection results
export interface AdvancedCSSSupport extends ModernCSSSupport {
  anchorPositioning: boolean;
  viewTransitions: boolean;
  cssNesting: boolean;
  houdiniPaint: boolean;
  houdiniAnimation: boolean;
  houdiniLayout: boolean;
}

// Enhanced polyfill configuration
export interface AdvancedPolyfillConfig extends PolyfillConfig {
  anchorPositioning?: {
    enabled: boolean;
    polyfillUrl?: string;
    fallbackStrategy: 'absolute' | 'fixed' | 'transform';
  };
  viewTransitions?: {
    enabled: boolean;
    polyfillUrl?: string;
    fallbackAnimations: boolean;
  };
  cssNesting?: {
    enabled: boolean;
    generateFlattened: boolean;
    preserveNesting: boolean;
  };
  houdiniWorklets?: {
    enabled: boolean;
    paintPolyfill?: string;
    animationPolyfill?: string;
    layoutPolyfill?: string;
  };
}

// Framework Integration Types

// Vue.js Integration
export interface VueIntegrationConfig {
  compositionApi?: boolean;
  reactiveThemes?: boolean;
  globalProperties?: boolean;
  devtools?: boolean;
  ssr?: boolean;
}

// Angular Integration
export interface AngularIntegrationConfig {
  standalone?: boolean;
  signals?: boolean;
  dependencyInjection?: boolean;
  changeDetection?: 'OnPush' | 'Default';
  ssr?: boolean;
}

// Svelte Integration
export interface SvelteIntegrationConfig {
  stores?: boolean;
  actions?: boolean;
  transitions?: boolean;
  ssr?: boolean;
  svelteKit?: boolean;
}

// Enhanced React Integration
export interface ReactIntegrationConfig {
  hooks?: boolean;
  context?: boolean;
  suspense?: boolean;
  concurrent?: boolean;
  ssr?: boolean;
  nextjs?: boolean;
}

// Framework Integration Collection
export interface FrameworkIntegrations {
  vue?: VueIntegrationConfig;
  angular?: AngularIntegrationConfig;
  svelte?: SvelteIntegrationConfig;
  react?: ReactIntegrationConfig;
}

// Enhanced Modern CSS Feature Types

// Enhanced Container Query Types
export interface StyleContainerQueryTokens {
  styleQueries: {
    [key: string]: {
      property: string;
      value: string;
      operator?: '=' | '>' | '<' | '>=' | '<=';
      styles: Record<string, string>;
      fallback?: Record<string, string>;
    };
  };
  namedContainers: {
    [key: string]: {
      name: string;
      element?: string; // CSS selector
      type?: 'size' | 'style' | 'both';
      config?: {
        containment?: 'layout' | 'style' | 'paint' | 'size' | 'strict' | 'content';
        containerType?: 'normal' | 'size' | 'inline-size';
      };
    };
  };
  responsiveBreakpoints: {
    [key: string]: {
      containerName: string;
      condition: string;
      styles: Record<string, string>;
    };
  };
}

export interface ContainerVariantSystem {
  variants: {
    [key: string]: {
      containerName: string;
      conditions: ContainerCondition[];
      styles: ComponentVariant;
      priority?: number;
    };
  };
}

export interface ContainerCondition {
  type: 'size' | 'style';
  property?: string;
  value: string;
  operator?: '=' | '>' | '<' | '>=' | '<=';
}

// Advanced CSS Layer Types
export interface LayerInheritanceConfig {
  layers: {
    [key: string]: {
      parent?: string;
      children?: string[];
      inheritanceRules: {
        properties?: string[];
        selectors?: string[];
        cascade?: 'inherit' | 'override' | 'merge';
      };
      priority?: number;
    };
  };
  globalOrder: string[];
  conflictResolution: ConflictResolutionStrategy;
}

export interface ConflictResolutionStrategy {
  strategy: 'specificity' | 'order' | 'importance' | 'custom';
  customResolver?: (conflicts: LayerConflict[]) => ResolvedLayerRule[];
}

export interface LayerConflict {
  property: string;
  selector: string;
  conflictingLayers: string[];
  values: { layer: string; value: string; specificity: number }[];
}

export interface ResolvedLayerRule {
  layer: string;
  selector: string;
  property: string;
  value: string;
  resolution: 'winner' | 'fallback' | 'merged';
}

export interface ThemeLayerStrategy {
  baseLayer: string;
  componentLayers: string[];
  utilityLayers: string[];
  themeSpecificLayers: string[];
  organizationPattern: 'flat' | 'hierarchical' | 'modular';
}

export interface LayerDebuggingInfo {
  layerOrder: string[];
  layerContents: { [layer: string]: string[] };
  conflicts: LayerConflict[];
  resolutions: ResolvedLayerRule[];
  performance: {
    layerCount: number;
    ruleCount: number;
    conflictCount: number;
  };
}

// Complete Logical Properties Types
export interface WritingModeConfig {
  detection: {
    automatic: boolean;
    fallbackMode: 'ltr' | 'rtl';
    localeMapping: { [locale: string]: 'ltr' | 'rtl' };
    elementDetection: boolean;
  };
  adaptation: {
    generateFallbacks: boolean;
    preserveLogical: boolean;
    fallbackStrategy: 'physical' | 'transform' | 'both';
  };
}

export interface DirectionalFallbackSystem {
  fallbacks: {
    [logicalProperty: string]: {
      ltr: string;
      rtl: string;
      physical?: string;
    };
  };
  generation: {
    automatic: boolean;
    customMappings: { [property: string]: DirectionalMapping };
  };
}

export interface DirectionalMapping {
  ltr: { [logicalValue: string]: string };
  rtl: { [logicalValue: string]: string };
}

export interface InternationalTypographyTokens {
  locales: {
    [locale: string]: {
      fontFamily: string[];
      fontSize: { [key: string]: string };
      lineHeight: { [key: string]: number };
      letterSpacing?: { [key: string]: string };
      wordSpacing?: { [key: string]: string };
      textAlign?: 'start' | 'end' | 'left' | 'right' | 'center';
      writingMode?: 'horizontal-tb' | 'vertical-rl' | 'vertical-lr';
    };
  };
  fallbackChains: {
    [script: string]: string[];
  };
}

export interface DirectionalComponentVariants {
  variants: {
    [variantName: string]: {
      ltr: ComponentVariant;
      rtl: ComponentVariant;
      logical?: ComponentVariant;
    };
  };
  autoGenerate: boolean;
  preserveLogical: boolean;
}

// Advanced Color Function Types
export interface ColorHarmonyGenerator {
  harmonies: {
    [harmonyName: string]: {
      type: 'complementary' | 'triadic' | 'analogous' | 'monochromatic' | 'tetradic' | 'split-complementary';
      baseColor: string;
      count?: number;
      saturationRange?: [number, number];
      lightnessRange?: [number, number];
      hueShift?: number;
    };
  };
  palettes: {
    [paletteName: string]: {
      colors: string[];
      harmony: string;
      accessibility: AccessibilityColorConfig;
    };
  };
}

export interface AccessibilityColorConfig {
  wcagLevel: 'AA' | 'AAA';
  contrastRequirements: {
    normal: number;
    large: number;
    enhanced?: number;
  };
  colorBlindnessSupport: ('protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia')[];
  validation: {
    enforceContrast: boolean;
    suggestAlternatives: boolean;
    generateHighContrast: boolean;
  };
}

export interface AccessibilityColorValidator {
  rules: {
    [ruleName: string]: {
      foreground: string;
      background: string;
      wcagLevel: 'AA' | 'AAA';
      textSize: 'normal' | 'large';
      required: boolean;
    };
  };
  suggestions: {
    [colorName: string]: {
      alternatives: string[];
      adjustments: ColorAdjustment[];
    };
  };
}

export interface ColorAdjustment {
  type: 'lightness' | 'saturation' | 'hue' | 'alpha';
  value: number;
  reason: string;
}

export interface DynamicColorManipulation {
  manipulations: {
    [manipulationName: string]: {
      baseColor: string;
      operations: ColorOperation[];
      conditions?: ColorCondition[];
    };
  };
  runtime: {
    enabled: boolean;
    updateStrategy: 'immediate' | 'debounced' | 'manual';
    debounceMs?: number;
  };
}

export interface ColorOperation {
  type: 'lighten' | 'darken' | 'saturate' | 'desaturate' | 'rotate' | 'mix' | 'contrast';
  value: number | string;
  unit?: '%' | 'deg' | 'ratio';
}

export interface ColorCondition {
  type: 'media' | 'container' | 'supports' | 'custom';
  condition: string;
  operations: ColorOperation[];
}

export interface ColorSpaceOptimization {
  targetSpaces: ('srgb' | 'p3' | 'rec2020' | 'lab' | 'lch' | 'oklch' | 'hsl' | 'hwb')[];
  fallbackStrategy: 'srgb' | 'closest' | 'clamp';
  optimization: {
    gamutMapping: boolean;
    deltaE: number;
    preserveHue: boolean;
  };
}

// Enhanced Grid System Types
export interface ContainerAwareGridTokens {
  grids: {
    [gridName: string]: {
      containerName: string;
      baseGrid: {
        columns: string;
        rows?: string;
        gap?: string;
        areas?: string[];
      };
      containerQueries: {
        [condition: string]: {
          columns?: string;
          rows?: string;
          gap?: string;
          areas?: string[];
        };
      };
    };
  };
  subgrids: {
    [subgridName: string]: {
      parentGrid: string;
      gridArea: string;
      columns?: 'subgrid' | string;
      rows?: 'subgrid' | string;
      gap?: string;
    };
  };
}

export interface SubgridLayoutSystem {
  layouts: {
    [layoutName: string]: {
      parentGrid: string;
      subgridAreas: string[];
      alignment: {
        justifyItems?: 'start' | 'end' | 'center' | 'stretch';
        alignItems?: 'start' | 'end' | 'center' | 'stretch';
        justifyContent?: 'start' | 'end' | 'center' | 'stretch' | 'space-between' | 'space-around' | 'space-evenly';
        alignContent?: 'start' | 'end' | 'center' | 'stretch' | 'space-between' | 'space-around' | 'space-evenly';
      };
    };
  };
  fallbacks: {
    [layoutName: string]: {
      display: string;
      flexDirection?: string;
      gridTemplate?: string;
    };
  };
}

export interface ResponsiveGridPatterns {
  patterns: {
    [patternName: string]: {
      breakpoints: {
        [breakpoint: string]: {
          columns: string;
          rows?: string;
          gap?: string;
          areas?: string[];
        };
      };
      containerQueries?: {
        [condition: string]: {
          columns?: string;
          rows?: string;
          gap?: string;
          areas?: string[];
        };
      };
    };
  };
  presets: {
    [presetName: string]: {
      pattern: string;
      customization: Record<string, any>;
    };
  };
}

export interface GridDebuggingVisualization {
  debugging: {
    enabled: boolean;
    showGridLines: boolean;
    showGridNumbers: boolean;
    showGridAreas: boolean;
    highlightOverflows: boolean;
    colorScheme: 'light' | 'dark' | 'auto';
  };
  visualization: {
    gridLineColor: string;
    gridNumberColor: string;
    gridAreaColor: string;
    overflowColor: string;
    opacity: number;
  };
}

// Enhanced Modern CSS Features Collection
export interface EnhancedModernCSSFeatures {
  containerQueries?: StyleContainerQueryTokens;
  containerVariants?: ContainerVariantSystem;
  layerInheritance?: LayerInheritanceConfig;
  layerDebugging?: LayerDebuggingInfo;
  writingMode?: WritingModeConfig;
  directionalFallbacks?: DirectionalFallbackSystem;
  internationalTypography?: InternationalTypographyTokens;
  directionalVariants?: DirectionalComponentVariants;
  colorHarmony?: ColorHarmonyGenerator;
  accessibilityColors?: AccessibilityColorValidator;
  dynamicColors?: DynamicColorManipulation;
  colorSpaceOptimization?: ColorSpaceOptimization;
  containerAwareGrids?: ContainerAwareGridTokens;
  subgridLayouts?: SubgridLayoutSystem;
  responsiveGridPatterns?: ResponsiveGridPatterns;
  gridDebugging?: GridDebuggingVisualization;
}

// Enhanced Theme Tokens
export interface EnhancedThemeTokens extends ThemeTokens {
  modern?: ModernCSSFeatures;
  enhanced?: EnhancedModernCSSFeatures;
}

// Enhanced Theme Interface
export interface EnhancedTheme extends Theme {
  tokens: EnhancedThemeTokens;
}

// Enhanced Resolved Theme
export interface EnhancedResolvedTheme extends ResolvedTheme {
  tokens: EnhancedThemeTokens;
  _enhancedFeatures?: {
    containerQueries: boolean;
    cssLayers: boolean;
    logicalProperties: boolean;
    colorFunctions: boolean;
    gridSystems: boolean;
  };
}

// Enhanced Build Options
export interface EnhancedModernBuildOptions extends ModernBuildOptions {
  enhanced?: {
    containerQueries?: boolean;
    cssLayers?: boolean;
    logicalProperties?: boolean;
    colorFunctions?: boolean;
    gridSystems?: boolean;
    debugging?: boolean;
    accessibility?: boolean;
    internationalization?: boolean;
  };
  optimization?: {
    removeUnusedFeatures?: boolean;
    minifyModernCSS?: boolean;
    generateFallbacks?: boolean;
    optimizeColorSpaces?: boolean;
  };
}

// Enhanced Feature Detection
export interface EnhancedModernCSSSupport extends ModernCSSSupport {
  styleContainerQueries: boolean;
  namedContainers: boolean;
  cssLayerInheritance: boolean;
  logicalPropertiesComplete: boolean;
  colorFunctionsAdvanced: boolean;
  subgrid: boolean;
  containerAwareGrids: boolean;
}

// Enhanced Polyfill Configuration
export interface EnhancedPolyfillConfig extends PolyfillConfig {
  enhanced?: {
    styleContainerQueries?: {
      enabled: boolean;
      polyfillUrl?: string;
    };
    cssLayerInheritance?: {
      enabled: boolean;
      fallbackStrategy: 'cascade' | 'specificity' | 'custom';
    };
    logicalPropertiesComplete?: {
      enabled: boolean;
      generateFallbacks: boolean;
      rtlSupport: boolean;
    };
    colorFunctionsAdvanced?: {
      enabled: boolean;
      colorSpaceFallbacks: boolean;
    };
    subgrid?: {
      enabled: boolean;
      fallbackStrategy: 'flexbox' | 'grid' | 'block';
    };
  };
}

// Utility Types for Enhanced Features
export type WritingMode = 'ltr' | 'rtl' | 'ttb' | 'btt';
export type HarmonyType = 'complementary' | 'triadic' | 'analogous' | 'monochromatic' | 'tetradic' | 'split-complementary';
export type WCAGLevel = 'AA' | 'AAA';
export type ColorSpace = 'srgb' | 'p3' | 'rec2020' | 'lab' | 'lch' | 'oklch' | 'hsl' | 'hwb';
export type DebugLevel = 'none' | 'basic' | 'detailed' | 'verbose';

// Result Types
export interface ContrastResult {
  ratio: number;
  passes: {
    AA: boolean;
    AAA: boolean;
  };
  wcagLevel: WCAGLevel;
}

export interface ColorPalette {
  name: string;
  colors: string[];
  harmony: HarmonyType;
  accessibility: {
    contrastRatios: ContrastResult[];
    colorBlindSafe: boolean;
  };
}

export interface AccessibilityResult {
  contrast: ContrastResult;
  colorBlindness: {
    protanopia: boolean;
    deuteranopia: boolean;
    tritanopia: boolean;
    achromatopsia: boolean;
  };
  suggestions: ColorAdjustment[];
}

export interface InternationalValidation {
  supportedLocales: string[];
  missingFallbacks: string[];
  writingModeSupport: WritingMode[];
  recommendations: string[];
}
