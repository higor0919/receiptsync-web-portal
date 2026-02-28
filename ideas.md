# ReceiptSync Admin Dashboard — Design Ideas

<response>
<idea>
**Design Movement:** Corporate Brutalism meets SaaS Precision
**Core Principles:**
- Deep navy sidebar as the structural anchor, with sharp contrast against a warm off-white content area
- Data density without visual noise — every pixel earns its place
- Purple (#7B5EA7) as the single accent color, echoing the existing mobile app brand
- Tables and charts feel like instruments, not decorations

**Color Philosophy:**
- Sidebar: #1E1B3A (deep navy-purple)
- Background: #F5F4F8 (warm lavender-tinted white)
- Surface: #FFFFFF
- Accent: #7B5EA7 (brand purple)
- Success: #22C55E, Warning: #F59E0B, Danger: #EF4444

**Layout Paradigm:**
- Fixed 240px left sidebar, full-height, dark
- Content area with 24px padding, no max-width constraint
- Top header bar with breadcrumbs and action buttons
- Cards use 16px border-radius, 0 2px 8px rgba(0,0,0,0.08) shadow

**Signature Elements:**
- Gradient org banner card (purple to dark purple) at top of dashboard
- Colored avatar circles with initials (no photos needed)
- Inline status badges as colored pills

**Interaction Philosophy:**
- Hover states on table rows (subtle gray background)
- Slide-out detail panel on member click (no modal, stays in context)
- Smooth sidebar active indicator slide

**Animation:**
- Framer Motion: fade-in + slide-up on page load (0.2s, ease-out)
- Table row hover: 150ms background transition
- Sidebar active indicator: 200ms slide

**Typography System:**
- Display: Space Grotesk (headings, KPI numbers)
- Body: DM Sans (table data, labels, body text)
- Monospace: JetBrains Mono (amounts, codes)
</idea>
<probability>0.08</probability>
</response>
