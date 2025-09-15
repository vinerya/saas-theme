# 🚀 SaaS Theme Toolkit

**Multi-tenant theming with modern CSS features**

A comprehensive toolkit for multi-tenant SaaS theming with JSON tokens, modern CSS features, and powerful CLI tools. This toolkit provides everything you need to manage client-specific styles at scale while maintaining developer velocity and ensuring accessibility compliance.

## ✨ Modern CSS Features

- 🎨 **Container Queries** - Component-based responsive design with automatic polyfills
- 🎭 **CSS Layers (@layer)** - Better cascade control and style organization
- 🌍 **Logical Properties** - Internationalization-ready spacing and positioning
- 🌈 **Modern Color Functions** - OKLCH, color-mix(), and advanced color manipulation
- 🔍 **Feature Detection** - Runtime browser capability detection with fallbacks
- 📦 **Polyfill Management** - Automatic loading and configuration of polyfills

## 🎯 Features

### Core Features

- 🎨 **JSON-based theme tokens** with inheritance support
- 🔍 **Schema validation** with strict property and unit enforcement
- ♿ **Accessibility validation** with WCAG compliance checking
- 🛠️ **Powerful CLI** for building, validating, and linting themes
- 🎯 **Runtime theme loading** with zero dynamic injection
- 🌈 **Tailwind CSS integration** via dynamic preset generation
- 🚀 **Performance optimized** with prebuilt CSS files

### 🆕 Next-Generation Features

- 📱 **Container Queries** for component-based responsive design
- 🎭 **CSS Layers** for better style organization and cascade control
- 🌍 **CSS Logical Properties** for internationalization support
- 📚 **Complete Storybook Addon** with React components and TypeScript
- ⚡ **CLI Watch Mode** with hot reload and debounced rebuilding
- 🎨 **Pre-built Templates** (minimal, corporate, healthcare, fintech, glassmorphism, dark-mode)
- **Interactive Demo** showcasing all modern capabilities

## 🚀 Quick Start

### Installation

```bash
npm install @saas-theme/core @saas-theme/cli @saas-theme/storybook-addon
```

### Create Your First Theme

1. **Use a pre-built template:**

```bash
npx saas-theme init --tenant my-client --template corporate
```

2. **Or initialize with custom settings:**

```bash
npx saas-theme init --tenant my-client --brand-color "#007bff"
```

3. **Create a theme file** (`themes/my-client.json`):

```json
{
  "$schema": "../schemas/theme.schema.json",
  "metadata": {
    "name": "My Client Theme",
    "version": "2.0.0",
    "tenant": "my-client"
  },
  "tokens": {
    "colors": {
      "primary": {
        "50": "#eff6ff",
        "100": "#dbeafe",
        "500": "#007bff",
        "900": "#1e3a8a"
      },
      "semantic": {
        "success": "#10b981",
        "warning": "#f59e0b",
        "error": "#ef4444"
      }
    },
    "typography": {
      "fontFamily": {
        "sans": ["Inter", "system-ui", "sans-serif"],
        "mono": ["JetBrains Mono", "Consolas", "monospace"]
      },
      "fontSize": {
        "xs": "0.75rem",
        "sm": "0.875rem",
        "base": "1rem",
        "lg": "1.125rem",
        "xl": "1.25rem",
        "2xl": "1.5rem"
      }
    },
    "spacing": {
      "xs": "0.25rem",
      "sm": "0.5rem",
      "md": "1rem",
      "lg": "1.5rem",
      "xl": "2rem"
    },
    "modernFeatures": {
      "containerQueries": true,
      "cssLayers": true,
      "logicalProperties": true,
      "colorFunctions": true
    }
  }
}
```

4. **Build with modern features:**

```bash
npx saas-theme build --input ./themes --output ./dist/themes --modern
```

5. **Start watch mode for development:**

```bash
npx saas-theme watch --input ./themes --output ./dist/themes
```

## 🏗️ Architecture

### Core Components

- **`@saas-theme/core`** - Theme engine with modern CSS support
- **`@saas-theme/cli`** - Enhanced CLI with watch mode and templates
- **`@saas-theme/tailwind-preset`** - Tailwind CSS integration with modern features
- **`@saas-theme/storybook-addon`** - Complete React-based Storybook integration

### Modern Theme Structure

```
themes/
├── base.json              # Base theme with modern features
├── templates/             # Pre-built theme templates
│   ├── minimal.json
│   ├── corporate.json
│   ├── healthcare.json
│   ├── fintech.json
│   ├── glassmorphism.json
│   └── dark-mode.json
├── client-a.json          # Client A theme
└── client-b.json          # Client B theme with modern CSS

dist/themes/
├── base.css               # Generated CSS with modern features
├── client-a.css           # Client A theme CSS
└── client-b.css           # Modern CSS with Container Queries

examples/
├── modern-features-demo/  # Interactive demo showcase
├── vanilla-css/           # Basic implementation
├── tailwind-example/      # Tailwind integration
└── react-saas-ui/         # Complete React example
```

## 🛠️ CLI Commands

### Modern Build System

```bash
# Build with modern CSS features
saas-theme build --modern --container-queries --css-layers --logical-properties --color-functions

# Build with polyfills for unsupported browsers
saas-theme build --modern --polyfills --feature-detection

# Watch mode with hot reload
saas-theme watch --input ./themes --output ./dist
```

### Modern CSS Command

```bash
# Detect browser support for modern CSS features
saas-theme modern --detect

# Build with specific modern features
saas-theme modern -i themes -o dist --container-queries --css-layers

# Build with all modern features and polyfills
saas-theme modern -i themes -o dist --container-queries --css-layers --logical-properties --color-functions --polyfills
```

### Standard Commands

```bash
# Validate themes
saas-theme validate themes/*.json --wcag AA --strict

# Lint codebase for hardcoded styles
saas-theme lint --dir ./src --extensions js,jsx,ts,tsx

# Compare theme versions
saas-theme diff themes/old.json themes/new.json

# Initialize new theme project
saas-theme init --dir . --template basic --tenant my-client

# Preview themes in development server
saas-theme preview --port 3000 --dir ./themes
```

## 🎨 Modern CSS Features

### Container Queries

```css
/* Generated CSS with Container Queries */
.card {
  container-type: inline-size;
  container-name: card;
}

@container card (min-width: 400px) {
  .card-content {
    padding: var(--spacing-lg);
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}
```

### CSS Layers

```css
/* Organized with CSS Layers */
@layer base, components, utilities;

@layer base {
  :root {
    --primary-500: #007bff;
    --spacing-md: 1rem;
  }
}

@layer components {
  .button {
    background: var(--primary-500);
    padding: var(--spacing-md);
  }
}
```

### Logical Properties

```css
/* Internationalization-ready */
.content {
  margin-inline-start: var(--spacing-md);
  padding-block: var(--spacing-sm);
  border-inline-end: 1px solid var(--border-color);
}
```

## 📚 Complete Storybook Integration

### Setup

```javascript
// .storybook/main.js
module.exports = {
  addons: ["@saas-theme/storybook-addon"],
  features: {
    modernInlineRender: true,
  },
};
```

### Features

- **Real-time Theme Switching** - Live preview with instant updates
- **Client Approval Workflow** - Share themes and collect feedback
- **Theme Validation** - Built-in accessibility and design checks
- **Export Functionality** - Generate production-ready CSS
- **Modern CSS Preview** - Container Queries and CSS Layers support

```javascript
// stories/Button.stories.js
export default {
  title: "Components/Button",
  component: Button,
  parameters: {
    themes: {
      default: "corporate",
      list: [
        { name: "corporate", value: "corporate" },
        { name: "healthcare", value: "healthcare" },
        { name: "fintech", value: "fintech" },
      ],
    },
  },
};
```

## ⚡ Enhanced Runtime Usage

### Modern Theme Loading

```javascript
import { loadTheme, switchTheme, enableModernFeatures } from "@saas-theme/core";

// Enable modern CSS features
enableModernFeatures({
  containerQueries: true,
  cssLayers: true,
  logicalProperties: true,
});

// Load theme with modern features
await loadTheme("client-a", { modern: true });

// Switch themes dynamically
await switchTheme("client-b", { modern: true });
```

### Container Queries Integration

```javascript
import { ContainerQueryManager } from "@saas-theme/core";

const cqManager = new ContainerQueryManager();

// Register container queries
cqManager.register("card", {
  small: "(max-width: 300px)",
  medium: "(min-width: 301px) and (max-width: 600px)",
  large: "(min-width: 601px)",
});

// Apply responsive styling
cqManager.applyStyles("card", {
  small: { padding: "var(--spacing-sm)" },
  medium: { padding: "var(--spacing-md)" },
  large: { padding: "var(--spacing-lg)" },
});
```

## 🎯 Interactive Demo

Experience all features in the comprehensive demo:

```bash
# Open the modern features demo
open examples/modern-features-demo/index.html
```

The demo showcases:

- **Container Queries** - Responsive components based on container size
- **CSS Layers** - Organized styling with proper cascade control
- **Theme Switching** - Real-time theme changes with smooth transitions
- **Modern CSS Features** - All latest CSS capabilities in action

## 🌈 Advanced Color Science

### Color Harmony Generation

```javascript
import { ColorHarmonyGenerator } from "@saas-theme/core";

const harmonyGen = new ColorHarmonyGenerator();

// Generate complementary colors
const complementary = harmonyGen.generateComplementary("#007bff");

// Generate triadic harmony
const triadic = harmonyGen.generateTriadic("#007bff");

// Generate analogous colors
const analogous = harmonyGen.generateAnalogous("#007bff", 5);

// Generate monochromatic palette
const monochromatic = harmonyGen.generateMonochromatic("#007bff", 9);
```

### Accessibility-First Color Generation

```javascript
import { AccessibilityColorGenerator } from "@saas-theme/core";

const accessGen = new AccessibilityColorGenerator();

// Generate WCAG AAA compliant palette
const palette = await accessGen.generateAccessiblePalette("#007bff", {
  wcagLevel: "AAA",
  colorBlindnessSupport: true,
  highContrast: true,
});

// Validate color combinations
const validation = await accessGen.validateColorCombination(
  "#007bff", // foreground
  "#ffffff", // background
  { wcagLevel: "AA", fontSize: "16px" }
);
```

## 🎨 Pre-built Templates

### Available Templates

1. **Minimal** - Clean, simple design with essential elements
2. **Corporate** - Professional business theme with trust-building colors
3. **Healthcare** - Calming, accessible theme optimized for medical applications
4. **Fintech** - Secure, modern theme for financial services
5. **Glassmorphism** - Modern glass-effect design with backdrop filters
6. **Dark Mode** - Elegant dark theme with proper contrast ratios

### Using Templates

```bash
# Initialize with template
saas-theme init --template healthcare --tenant medical-client

# Apply template to existing theme
saas-theme template apply --template glassmorphism --theme themes/client-a.json

# Customize template
saas-theme template customize --template corporate --primary-color "#e74c3c"
```

## 📊 Performance & Analytics

### Build Performance

```javascript
import { PerformanceAnalyzer } from "@saas-theme/core";

const analyzer = new PerformanceAnalyzer();

// Analyze theme performance
const metrics = await analyzer.analyzeTheme("themes/client-a.json");
console.log(metrics);
// {
//   cssSize: "45.2kb",
//   gzippedSize: "12.1kb",
//   variableCount: 156,
//   buildTime: "234ms",
//   optimizationSuggestions: [...]
// }
```

### Runtime Performance

```javascript
// Enable performance monitoring
import { enablePerformanceMonitoring } from "@saas-theme/core";

enablePerformanceMonitoring({
  trackThemeSwitching: true,
  trackCSSLoading: true,
  reportMetrics: true,
});
```

## 🔧 Configuration

### Modern Features Config

```json
{
  "modernFeatures": {
    "containerQueries": {
      "enabled": true,
      "polyfill": "auto"
    },
    "cssLayers": {
      "enabled": true,
      "layerOrder": ["base", "components", "utilities"]
    },
    "logicalProperties": {
      "enabled": true,
      "fallbacks": true
    },
    "colorFunctions": {
      "enabled": true,
      "oklch": true,
      "colorMix": true
    }
  },
  "performance": {
    "monitoring": true,
    "optimization": "aggressive",
    "caching": true
  }
}
```

### Accessibility Config

```json
{
  "accessibility": {
    "wcagLevel": "AA",
    "contrastRatios": {
      "normal": 4.5,
      "large": 3.0,
      "enhanced": 7.0
    },
    "colorBlindness": {
      "simulate": true,
      "types": ["protanopia", "deuteranopia", "tritanopia"]
    },
    "validation": {
      "enforceContrast": true,
      "checkFocusIndicators": true,
      "validateTouchTargets": true
    }
  }
}
```

## 📚 Examples & Demos

### Modern Features Demo

- **Location**: `examples/modern-features-demo/`
- **Features**: Container Queries, CSS Layers, theme switching, interactive demo
- **Run**: `open examples/modern-features-demo/index.html`

### React SaaS UI

- **Location**: `examples/react-saas-ui/`
- **Features**: Complete React app with modern theming
- **Run**: `cd examples/react-saas-ui && npm start`

### Vanilla CSS Implementation

- **Location**: `examples/vanilla-css/`
- **Features**: Basic HTML/CSS usage with multiple themes
- **Run**: `open examples/vanilla-css/index.html`

### Tailwind Integration

- **Location**: `examples/tailwind-example/`
- **Features**: Tailwind CSS with dynamic theme presets
- **Run**: `cd examples/tailwind-example && npm run dev`

## 🚀 API Reference

### ModernCSSGenerator

```typescript
class ModernCSSGenerator {
  generateContainerQueries(breakpoints: Breakpoints): string;
  generateCSSLayers(layers: LayerDefinition[]): string;
  generateLogicalProperties(properties: Properties): string;
  generateModernColors(palette: ColorPalette): string;
}
```

### Enhanced ThemeBuilder

```typescript
class ThemeBuilder {
  // Existing methods
  loadTheme(filePath: string): Promise<Theme>;
  buildCSS(theme: ResolvedTheme, options: BuildOptions): Promise<string>;

  // New modern methods
  buildModernCSS(
    theme: ResolvedTheme,
    options: ModernBuildOptions
  ): Promise<string>;
  generateContainerQueries(theme: ResolvedTheme): Promise<string>;
  optimizeForPerformance(css: string): Promise<OptimizedCSS>;
  validateModernFeatures(theme: Theme): Promise<ModernValidationResult>;
}
```

## 🎯 Migration Guide

### From 1.x to 2.0

1. **Update dependencies:**

```bash
npm update @saas-theme/core @saas-theme/cli @saas-theme/storybook-addon
```

2. **Enable modern features:**

```json
{
  "modernFeatures": {
    "containerQueries": true,
    "cssLayers": true,
    "logicalProperties": true
  }
}
```

3. **Update build commands:**

```bash
# Old
saas-theme build

# New
saas-theme build --modern
```

4. **Migrate themes:**

```bash
saas-theme migrate --from 1.x --to 2.0 --themes ./themes/
```

## 🤝 Contributing

We welcome contributions! Here's how to get started:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes and add tests
4. Run the test suite: `npm test`
5. Submit a pull request

### Development Setup

```bash
git clone https://github.com/yourusername/saas-theme-toolkit.git
cd saas-theme-toolkit
npm install
npm run build
npm test
```

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support & Community

- 📖 [Documentation](https://saas-theme.dev/docs)
- 🎮 [Interactive Demo](https://demo.saas-theme.dev)
- 💬 [Discord Community](https://discord.gg/saas-theme)
- 🐛 [Issue Tracker](https://github.com/yourusername/saas-theme/issues)
- 📧 [Email Support](mailto:support@saas-theme.dev)
- 🎥 [Video Tutorials](https://youtube.com/saas-theme)

## 🏆 Acknowledgments

Special thanks to:

- The CSS Working Group for modern CSS features
- The accessibility community for WCAG guidelines
- All contributors and beta testers
- The open-source community for inspiration and feedback

---

**SaaS Theme Toolkit 2.0** - Powering the next generation of multi-tenant theming with modern CSS and developer-first tooling.
