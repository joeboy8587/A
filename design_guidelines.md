# Punk-Themed Evidence Command Center Design Guidelines

## Design Approach

**Selected Approach:** Aesthetic-Driven with Utility Foundation

This command center merges cyberpunk/industrial aesthetics with high-density data visualization. Primary inspiration: Cyberpunk interfaces (Cyberpunk 2077, Blade Runner terminals) + modern data dashboards (Linear, Grafana) with a rebellious, gritty edge.

**Core Principles:**
- Industrial brutalism meets digital rebellion
- Information density without overwhelming chaos
- Tactical precision in data presentation
- Visual hierarchy through typography contrast and scale
- Glitch/distress effects used sparingly for accent, not distraction

## Typography

**Font Stack:**
- **Primary Display:** "Share Tech Mono" or "VT323" (Google Fonts) - monospace for that terminal/hacker aesthetic
- **Body/Data:** "Inter" or "Roboto Mono" (Google Fonts) - clean, highly legible for dense information
- **Accent/Headers:** "Bebas Neue" or "Oswald" (Google Fonts) - bold, compressed, punk poster energy

**Type Scale:**
- Command titles: text-5xl to text-7xl, uppercase, font-bold
- Section headers: text-2xl to text-3xl, uppercase, tracking-wide
- Data labels: text-xs, uppercase, tracking-wider, font-medium
- Body text: text-sm to text-base, font-normal
- Monospace data: text-xs to text-sm for records, IDs, timestamps

## Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, 16, 24
- Micro spacing (gaps, padding): 2, 4
- Component spacing: 6, 8
- Section spacing: 12, 16, 24
- Never use 1, 3, 5 units - keep it systematic

**Grid Structure:**
- Dashboard: 12-column grid with asymmetric layouts
- Sidebar: Fixed 280px (w-70) for navigation/filters
- Main content: Fluid with max-w-full
- Data tables: Full-width with horizontal scroll capability
- Cards: Grid of 2-4 columns (grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4)

**Container Strategy:**
- No max-width constraints on dashboard views (use full viewport)
- Dense information panels with minimal padding (p-4 to p-6)
- Tight line-height (leading-tight to leading-snug) for data density

## Component Library

### Core UI Elements

**Navigation Sidebar:**
- Fixed left sidebar with sections: Dashboard, Search, Evidence Types, Reports, Settings
- Distressed/glitchy dividers between sections
- Icon + label navigation items
- Active state with border-l-4 accent indicator

**Command Header:**
- Full-width top bar with system title, total record count, connection status indicator
- Search input with monospace font
- User profile/session info in top-right
- Height: h-16, border-b with subtle glow effect

**Data Cards:**
- Bordered panels with hard edges (rounded-none or rounded-sm max)
- Header with title + metadata badge
- Body with dense information layout
- Footer with action buttons/status indicators
- Border glow on hover states

**Evidence Strength Indicators:**
- Horizontal bar charts showing confidence levels (0-100%)
- Segmented displays: Weak/Moderate/Strong/Conclusive
- Numeric readout alongside visual bar
- Small icons indicating evidence type

### Data Display Components

**Evidence Table:**
- Dense, zebra-striped rows with hover states
- Fixed header row with sort indicators
- Columns: ID, Type, Date, Status, Strength, Actions
- Sticky header (sticky top-0)
- Row height: h-12 to h-14

**Metrics Dashboard:**
- Grid of stat cards (4 columns on desktop)
- Large numeric values (text-4xl to text-6xl)
- Small labels above/below
- Icon or mini-chart accompaniment
- Border accents with data visualization

**Filter Panel:**
- Collapsible sections for different filter types
- Checkboxes, range sliders, date pickers
- Active filter tags displayed prominently
- Clear all filters button

**Detail View Panel:**
- Sliding panel from right (w-1/2 to w-2/3 of viewport)
- Sections: Evidence Details, Related Records, Timeline, Actions
- Scroll within panel, not full page
- Close button in top-right corner

### Forms & Inputs

**Search Bar:**
- Full-width input with icon prefix
- Monospace font for query input
- Autocomplete dropdown with matching records
- Advanced search toggle button

**Filter Controls:**
- Custom styled checkboxes and radio buttons with hard edges
- Range sliders with notched indicators
- Date range pickers with calendar dropdown
- Tag-style multi-select with removable chips

### Overlays & Modals

**Analysis Modal:**
- Centered overlay with backdrop blur
- AI-powered legal assessment display
- Structured sections: Summary, Key Evidence, Gaps, Recommendations
- Action buttons: Export, Flag, Close
- Max-width: max-w-4xl

**Confirmation Dialogs:**
- Small centered modals (max-w-md)
- Title, message, action buttons
- Destructive actions clearly marked

## Visual Treatment

**Borders & Dividers:**
- Use border widths of 1px to 2px
- Hard corners or minimal rounding (rounded-sm max)
- Glowing borders for active/focused states
- Dividers: border-t or border-b with subtle opacity

**Shadows & Depth:**
- Minimal use - data is flat
- Subtle shadow on floating panels: shadow-lg to shadow-xl
- Glow effects for interactive elements (using box-shadow)

**Iconography:**
- Use Heroicons (outline style) via CDN
- Icon sizes: w-4 h-4 to w-6 h-6 for inline, w-8 h-8 to w-12 h-12 for standalone
- Consistent stroke width

**Distress/Glitch Effects:**
- Subtle scan-line overlay on main container (CSS gradient pattern)
- Occasional letter-spacing variation in headers (tracking-wide to tracking-wider)
- Border irregularities on accent elements (use clip-path sparingly)

## Animations

**Minimal Motion:**
- Transitions: transition-all duration-200 for hover states
- Panel slides: duration-300 ease-in-out
- NO complex animations, loading spinners, or distracting effects
- Focus on instant feedback, not entertainment

## Images

This application does not require hero images or decorative photography. All visual communication is achieved through data visualization, typography, and interface design. The aesthetic comes from the execution, not imagery.

## Accessibility

- Maintain WCAG AA contrast ratios despite punk aesthetic
- Keyboard navigation for all interactive elements
- Screen reader labels on data visualizations
- Focus indicators visible on all focusable elements
- Semantic HTML structure throughout