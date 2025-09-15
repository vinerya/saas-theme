# Modern CSS Features Demo

This example demonstrates the integration of modern CSS features into the SaaS Theme Toolkit, showcasing Container Queries, CSS Layers, Logical Properties, and Modern Color Functions.

## Features Demonstrated

### 🔍 Container Queries

- **Responsive components** that adapt based on container size, not viewport
- **Container-based breakpoints** for truly modular design
- **Dynamic layouts** that respond to available space

### 🎯 CSS Layers (@layer)

- **Explicit cascade control** without specificity wars
- **Predictable style ordering** across components
- **Maintainable architecture** with clear layer hierarchy

### 🌐 Logical Properties

- **Writing mode awareness** for international applications
- **Direction-agnostic spacing** and positioning
- **RTL/LTR automatic adaptation**

### 🎨 Modern Color Functions

- **OKLCH color space** for perceptually uniform colors
- **color-mix()** for dynamic color blending
- **Relative color syntax** for systematic color variations

## Quick Start

### 1. Build the Theme

```bash
# Navigate to the demo directory
cd examples/modern-css-demo

# Build with modern CSS features enabled
npx saas-theme build -i . -o . --modern --container-queries --css-layers --logical-properties --color-functions

# Or use the modern command
npx saas-theme modern -i . -o . --container-queries --css-layers --logical-properties --color-functions
```

### 2. View the Demo

Open `index.html` in a modern browser to see all features in action:

```bash
# Open in default browser (macOS)
open index.html

# Or serve with a local server
npx serve .
```

### 3. Feature Detection

Check browser support for modern CSS features:

```bash
npx saas-theme modern --detect
```

## Theme Structure

### Modern CSS Tokens

The `modern-theme.json` file includes comprehensive modern CSS token definitions:

```json
{
  "tokens": {
    "modern": {
      "containerQueries": {
        "card": {
          "small": "width < 300px",
          "medium": "300px <= width < 500px",
          "large": "width >= 500px"
        }
      },
      "layers": {
        "reset": { "order": 1 },
        "base": { "order": 2 },
        "components": { "order": 3 }
      },
      "logicalProperties": {
        "spacing": {
          "blockStart": "margin-block-start",
          "inlineStart": "margin-inline-start"
        }
      },
      "colorFunctions": {
        "oklch": {
          "primary": {
            "base": "oklch(0.5 0.2 250)"
          }
        }
      }
    }
  }
}
```

## Generated CSS Output

The build process generates modern CSS with appropriate fallbacks:

### Container Queries

```css
.responsive-card {
  container-type: inline-size;
  container-name: card;
}

@container card (width < 300px) {
  .card-content {
    flex-direction: column;
  }
}
```

### CSS Layers

```css
@layer reset, base, components, utilities, theme;

@layer base {
  .demo-section {
    margin-block: 2rem;
  }
}
```

### Logical Properties

```css
.logical-box {
  margin-block: 1rem;
  padding-inline: 1.5rem;
  border-inline-start: 4px solid var(--color-primary-500);
}
```

### Modern Color Functions

```css
:root {
  --color-primary: oklch(0.5 0.2 250);
  --color-tint: color-mix(in oklch, var(--color-primary) 80%, white);
}
```

## Browser Support

### Full Support

- **Chrome/Edge**: 105+
- **Firefox**: 110+
- **Safari**: 16+

### Partial Support

- **Container Queries**: Chrome 105+, Firefox 110+, Safari 16+
- **CSS Layers**: Chrome 99+, Firefox 97+, Safari 15.4+
- **Logical Properties**: Chrome 87+, Firefox 66+, Safari 12.1+
- **OKLCH Colors**: Chrome 111+, Firefox 113+, Safari 15.4+

### Fallbacks

The toolkit automatically generates fallbacks for unsupported features:

```css
/* Fallback for container queries */
@media (max-width: 300px) {
  .card-content {
    flex-direction: column;
  }
}

/* Modern container query */
@container card (width < 300px) {
  .card-content {
    flex-direction: column;
  }
}
```

## CLI Commands

### Build with Modern Features

```bash
# Enable all modern features
saas-theme build --modern

# Enable specific features
saas-theme build --container-queries --css-layers

# Build with polyfills
saas-theme build --modern --polyfills

# Generate feature detection CSS
saas-theme build --modern --feature-detection
```

### Modern CSS Command

```bash
# Detect browser support
saas-theme modern --detect

# Build with modern features
saas-theme modern -i themes -o dist --container-queries --css-layers

# Enable all features with polyfills
saas-theme modern -i themes -o dist --container-queries --css-layers --logical-properties --color-functions --polyfills
```

## Integration Examples

### React Component

```jsx
import "./modern-theme.css";

function ResponsiveCard({ children }) {
  return (
    <div className="responsive-card" data-container="card">
      {children}
    </div>
  );
}
```

### Vue Component

```vue
<template>
  <div class="responsive-card" data-container="card">
    <slot />
  </div>
</template>

<style>
@import "./modern-theme.css";
</style>
```

### Angular Component

```typescript
@Component({
  selector: "app-responsive-card",
  template: `
    <div class="responsive-card" data-container="card">
      <ng-content></ng-content>
    </div>
  `,
  styleUrls: ["./modern-theme.css"],
})
export class ResponsiveCardComponent {}
```

## Performance Considerations

### Container Queries

- **Minimal overhead**: Only affects elements with `container-type`
- **Efficient updates**: Browser optimizes container query evaluation
- **Memory usage**: Slight increase for container context tracking

### CSS Layers

- **Parse-time optimization**: Layers are resolved during CSS parsing
- **No runtime cost**: Layer ordering doesn't affect runtime performance
- **Bundle size**: Minimal impact on CSS file size

### Modern Color Functions

- **Color space conversion**: OKLCH colors may require conversion
- **Fallback generation**: Increases CSS bundle size slightly
- **Browser optimization**: Modern browsers optimize color calculations

## Troubleshooting

### Container Queries Not Working

1. Ensure `container-type: inline-size` is set on parent
2. Check browser support (Chrome 105+, Firefox 110+, Safari 16+)
3. Verify container name matches query selector

### CSS Layers Issues

1. Ensure all layers are declared in order
2. Check for specificity conflicts within layers
3. Verify layer names match across declarations

### Color Function Problems

1. Check browser support for OKLCH (Chrome 111+)
2. Ensure fallback colors are provided
3. Verify color-mix() syntax is correct

### Logical Properties Not Applied

1. Check browser support (varies by property)
2. Ensure writing-mode is set if needed
3. Verify logical property syntax

## Resources

- [Container Queries Specification](https://www.w3.org/TR/css-contain-3/)
- [CSS Layers Specification](https://www.w3.org/TR/css-cascade-5/)
- [Logical Properties Specification](https://www.w3.org/TR/css-logical-1/)
- [Color Functions Specification](https://www.w3.org/TR/css-color-4/)

## Contributing

To add new modern CSS features to this demo:

1. Update `modern-theme.json` with new tokens
2. Add corresponding CSS examples to `index.html`
3. Update the build process in the core toolkit
4. Add tests for the new features
5. Update documentation

## License

This example is part of the SaaS Theme Toolkit and follows the same license terms.
