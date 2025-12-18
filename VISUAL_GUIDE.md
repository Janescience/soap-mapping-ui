# SOAP Mapping UI - Visual Guide

## Interface Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  SOAP Mapping UI                                    [Header]    │
└─────────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────────┐
│ [Product 1] [Product 2] [+ New Product]             [Tabs]     │
└─────────────────────────────────────────────────────────────────┘
┌──────────────────────────┬──────────────────────────────────────┐
│  Source Data             │  Destination (WSDL)                  │
│                          │                                      │
│  ┌────────────────────┐  │  ┌────────────────────────────────┐ │
│  │ Drag JSON here     │  │  │ WSDL URL: [___] [Sync]         │ │
│  └────────────────────┘  │  └────────────────────────────────┘ │
│                          │                                      │
│  Key: [___________]      │  ▼ ComplexType1                     │
│  Value: [________]       │    ┌──────────────────────┐         │
│  [+ Add Field]           │    │ field1 (String)      │ ← Drop  │
│                          │    │ ✓ Insured.Name       │ ← Here  │
│  ┌──────────────────┐    │    └──────────────────────┘         │
│  │ Insured.Name     │◄───┼─Drag                                │
│  │ "John Doe"       │    │    ┌──────────────────────┐         │
│  └──────────────────┘    │    │ field2 (Date)        │         │
│                          │    └──────────────────────┘         │
│  ┌──────────────────┐    │  ▼ ComplexType2                     │
│  │ Insured.Gender   │    │    ...                              │
│  │ "MALE"           │    │                                      │
│  └──────────────────┘    │                                      │
│                          │                                      │
│  (Scrollable)            │  (Scrollable Tree)                  │
└──────────────────────────┴──────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────────┐
│  3 mapping(s) configured          [Save & Export]    [Footer]  │
└─────────────────────────────────────────────────────────────────┘
```

## Color Scheme (Minimal Black & White)

- **Background**: White (#FFFFFF)
- **Text**: Black (#000000)
- **Borders**: Gray (#D1D5DB)
- **Hover**: Light Gray (#F3F4F6)
- **Active/Selected**: Dark Gray (#1F2937)
- **Mapped Fields**: Light Green (#DEF7EC) with Green border (#84CC16)
- **Drop Target**: Black border highlight

## Component States

### 1. Product Tabs
```
Inactive: ┌────────────┐
          │ Product 1  │
          └────────────┘

Active:   ┌────────────┐
          │ Product 1  │ (Bold, border-bottom-2)
          └────────────┘

Hover:    ┌────────────┐
          │ Product 1  │ (Light gray background)
          └────────────┘
```

### 2. Source Fields (Draggable)
```
Normal:    ┌──────────────────┐
           │ Insured.Gender   │
           │ "MALE"           │
           └──────────────────┘

Dragging:  ┌──────────────────┐
           │ Insured.Gender   │ (50% opacity)
           │ "MALE"           │
           └──────────────────┘

Hover:     ┌──────────────────┐
           │ Insured.Gender   │ (Gray background)
           │ "MALE"           │
           └──────────────────┘
```

### 3. Destination Fields (Drop Targets)
```
Not Mapped: ┌──────────────────────┐
            │ s2465.CLTSEX         │
            │ String               │
            └──────────────────────┘

Mapped:     ┌──────────────────────┐
            │ s2465.CLTSEX         │ (Green background)
            │ String               │
            │ ← Insured.Gender     │
            │ ƒ CONDITION:...      │
            │ [Edit] [Remove]      │
            └──────────────────────┘

Drop Hover: ┌══════════════════════┐
            ║ s2465.CLTSEX         ║ (Thick black border)
            ║ String               ║
            └══════════════════════┘
```

### 4. Function Editor Modal
```
┌─────────────────────────────────────────────────┐
│  Edit Function / Transformation            [X]  │
├─────────────────────────────────────────────────┤
│                                                 │
│  Mapping:                                       │
│  ┌───────────────────────────────────────────┐ │
│  │ Insured.Gender → s2465.CLTSEX             │ │
│  └───────────────────────────────────────────┘ │
│                                                 │
│  Function Type: [Condition: Value Mapping  ▼]  │
│  Map source value to different output          │
│                                                 │
│  Source Value: [MALE        ]                  │
│  If Match:     [M           ]                  │
│  If Not Match: [F           ]                  │
│                                                 │
│  Custom Function (Advanced)                    │
│  [________________________________]             │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │ Generated Function:                     │   │
│  │ CONDITION:source:MALE:M:F               │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│                           [Cancel]  [Save]     │
└─────────────────────────────────────────────────┘
```

## Icon Usage (Lucide Icons)

- **Plus** (`<Plus />`) - Add new product, add field
- **X** (`<X />`) - Delete product, close modal
- **Copy** (`<Copy />`) - Copy product
- **Upload** (`<Upload />`) - JSON file drop zone
- **RefreshCw** (`<RefreshCw />`) - Sync WSDL
- **Trash2** (`<Trash2 />`) - Delete field
- **Download** (`<Download />`) - Save & export
- **ChevronDown** / **ChevronRight** - Tree expand/collapse

## Interaction Flow

### Drag & Drop Animation
```
1. Pick up source field
   [Insured.Gender] → cursor follows with 50% opacity

2. Hover over destination
   Destination border → thick black

3. Drop
   ✓ Mapping created
   ✓ Green highlight appears
   ✓ Source path shown in destination
```

### Tree Expand/Collapse
```
Collapsed: ▶ ComplexType1

Expanded:  ▼ ComplexType1
             ├─ field1 (String)
             ├─ field2 (Date)
             └─ field3 (Number)
```

## Responsive Behavior

The interface is split 50/50 between source and destination:
- Left panel: 50% width
- Right panel: 50% width
- Both panels independently scrollable
- Header, tabs, and footer are fixed

## Typography (Kanit Font)

- **Heading (h1)**: text-xl font-semibold (20px, 600 weight)
- **Heading (h2)**: text-lg font-semibold (18px, 600 weight)
- **Body**: text-sm font-medium (14px, 500 weight)
- **Labels**: text-xs (12px)
- **Code**: font-mono text-xs

## Sample Screens

### Screen 1: Empty State
- No WSDL loaded
- No source data
- Empty panels with instructions

### Screen 2: Source Loaded
- JSON imported
- Fields displayed and draggable
- Destination still empty

### Screen 3: WSDL Loaded
- Tree structure visible
- Drop zones ready
- No mappings yet

### Screen 4: Mappings Created
- Green highlights on mapped fields
- Arrows showing connections
- Function badges visible

### Screen 5: Function Editor
- Modal overlay
- Form with inputs
- Live preview of function string

## Accessibility

- All interactive elements are keyboard accessible
- Drag and drop has keyboard alternatives (future enhancement)
- Clear visual feedback for all states
- High contrast black and white theme
- Clear labels on all inputs

## Mobile Considerations (Future)

Current layout is desktop-optimized. For mobile:
- Stack panels vertically
- Tabs become dropdown
- Touch-friendly drag and drop
- Collapsible panels
