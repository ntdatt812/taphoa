# UI Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade POSTapHoa frontend to Clean Professional design — new font, CSS tokens, collapsible grouped sidebar, polished dashboard and all pages.

**Architecture:** Design Token First — change CSS variables and font globally, then rewrite sidebar, then polish all components and pages. Business logic untouched.

**Tech Stack:** Next.js 16 + React 19 + Tailwind CSS + shadcn/ui + Be Vietnam Pro font + Radix Tooltip

**Spec:** `docs/superpowers/specs/2026-03-25-ui-upgrade-design.md`

---

## Task 1: Design Tokens — CSS Variables + Font Swap

**Files:**
- Modify: `frontend/src/app/globals.css` (lines 7-26 light, 29-48 dark)
- Modify: `frontend/src/app/layout.tsx` (lines 2, 6, 30)

- [ ] **Step 1: Update `globals.css` light mode**

In `:root`, change:
```css
--background: 210 40% 96.1%;   /* was: 0 0% 100% — now slate-100 */
--radius: 0.625rem;             /* was: 0.5rem — now 10px */
```

Add new sidebar variables inside `:root`:
```css
--sidebar-bg: 0 0% 100%;
--sidebar-border: 214.3 31.8% 91.4%;
--sidebar-active-bg: 214 100% 97%;
--sidebar-active-border: 214 100% 92%;
--sidebar-active-text: 221.2 83.2% 45%;
--sidebar-group-label: 215 20.2% 65.1%;
```

- [ ] **Step 2: Update `globals.css` dark mode**

In `.dark`, change:
```css
--card: 217.2 32.6% 10%;       /* was: 222.2 84% 4.9% — slightly lighter than bg */
```

Add sidebar dark overrides inside `.dark`:
```css
--sidebar-bg: 222.2 47.4% 11.2%;
--sidebar-border: 217.2 32.6% 17.5%;
--sidebar-active-bg: 221.2 83.2% 15%;
--sidebar-active-border: 221.2 83.2% 25%;
--sidebar-active-text: 217.2 91.2% 65%;
--sidebar-group-label: 215 20.2% 45%;
```

- [ ] **Step 3: Swap font in `layout.tsx`**

Replace:
```typescript
import { Inter } from 'next/font/google';
const inter = Inter({ subsets: ['latin'] });
```

With:
```typescript
import { Be_Vietnam_Pro } from 'next/font/google';
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});
```

Replace `<body className={inter.className}>` → `<body className={beVietnamPro.className}>`

- [ ] **Step 4: Verify**

Run: `cd frontend && npx tsc --noEmit`
Expected: Clean, no errors.

Run: `cd frontend && npx next build`
Expected: Build passes.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/globals.css frontend/src/app/layout.tsx
git commit -m "feat(ui): design tokens — background, radius, sidebar vars, Be Vietnam Pro font"
```

---

## Task 2: Sidebar — Collapsible Grouped Rewrite

**Files:**
- Modify: `frontend/src/components/layout/sidebar.tsx` (full rewrite of render, keep navGroups data)
- Modify: `frontend/src/app/(dashboard)/layout.tsx` (sidebar width dynamic)

- [ ] **Step 1: Add collapse state to sidebar**

In `sidebar.tsx`, add to `SidebarContent` component:
```typescript
const [collapsed, setCollapsed] = React.useState(false);

React.useEffect(() => {
  const saved = localStorage.getItem('sidebar-collapsed');
  if (saved) setCollapsed(JSON.parse(saved));
}, []);

React.useEffect(() => {
  localStorage.setItem('sidebar-collapsed', JSON.stringify(collapsed));
}, [collapsed]);
```

Update `SidebarContent` props interface:
```typescript
interface SidebarContentProps {
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}
```

- [ ] **Step 2: Rewrite sidebar render — expanded state**

Keep the existing `navGroups` array unchanged (lines 48-123).

Replace the render JSX with grouped layout:
- White background: `bg-[hsl(var(--sidebar-bg))]`
- Logo area with collapse toggle button (`ChevronLeft` icon from lucide-react)
- Group titles: `text-[9px] font-semibold uppercase tracking-wider text-[hsl(var(--sidebar-group-label))]`
- Active item: card style with `bg-[hsl(var(--sidebar-active-bg))] border border-[hsl(var(--sidebar-active-border))] text-[hsl(var(--sidebar-active-text))] rounded-[7px]`
- Inactive: `hover:bg-slate-50 rounded-[6px]`
- User info at bottom: avatar gradient circle + name + role text
- Preserve all `ownerOnly` logic as-is

- [ ] **Step 3: Add collapsed state render**

When `collapsed === true`:
- Width: `w-14` (56px)
- Show icon only, no labels, no group titles
- Active icon: `bg-[hsl(var(--sidebar-active-bg))] rounded-[6px]`
- Toggle button: `ChevronRight`
- Logo: icon only (no text)
- Wrap each icon in `<Tooltip>` from `@radix-ui/react-tooltip`:

```tsx
import * as TooltipPrimitive from '@radix-ui/react-tooltip';

// Wrap nav items:
<TooltipPrimitive.Provider delayDuration={0}>
  <TooltipPrimitive.Root>
    <TooltipPrimitive.Trigger asChild>
      <Link ...>{icon}</Link>
    </TooltipPrimitive.Trigger>
    <TooltipPrimitive.Content side="right" className="bg-foreground text-background text-xs px-2 py-1 rounded">
      {item.label}
    </TooltipPrimitive.Content>
  </TooltipPrimitive.Root>
</TooltipPrimitive.Provider>
```

- [ ] **Step 4: Add transition animation**

On sidebar root `<nav>`:
```tsx
className={cn(
  'flex flex-col h-full bg-[hsl(var(--sidebar-bg))] border-r border-[hsl(var(--sidebar-border))] transition-all duration-[250ms] ease-in-out',
  collapsed ? 'w-14' : 'w-56',
)}
```

- [ ] **Step 5: Update dashboard layout.tsx**

Lift collapse state to `layout.tsx` so sidebar width and main area adjust together:

```tsx
const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

useEffect(() => {
  const saved = localStorage.getItem('sidebar-collapsed');
  if (saved) setSidebarCollapsed(JSON.parse(saved));
}, []);
```

Desktop sidebar:
```tsx
<aside className={cn(
  'hidden md:flex flex-col border-r border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-bg))] flex-shrink-0 transition-all duration-[250ms] ease-in-out',
  sidebarCollapsed ? 'w-14' : 'w-56',
)}>
  <SidebarContent
    collapsed={sidebarCollapsed}
    onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
  />
</aside>
```

Mobile Sheet: keep `w-60`, always expanded, no collapse button.

- [ ] **Step 6: Verify**

Run: `npx tsc --noEmit` — clean.
Manual: open app → sidebar shows grouped items → click collapse → animates to icon-only → reload → state persists → hover shows tooltips.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/components/layout/sidebar.tsx frontend/src/app/\(dashboard\)/layout.tsx
git commit -m "feat(ui): collapsible grouped sidebar with tooltip + localStorage persistence"
```

---

## Task 3: Header Polish

**Files:**
- Modify: `frontend/src/components/layout/header.tsx`

- [ ] **Step 1: Read current header.tsx and polish styles**

Update classes:
- Container: `bg-card border-b border-border` (replace `bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700`)
- Page title: `text-base font-bold text-foreground`
- Remove any hardcoded gray colors → use token classes (`text-muted-foreground`, `border-border`)

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit` — clean.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/layout/header.tsx
git commit -m "feat(ui): header polish — use design tokens"
```

---

## Task 4: Dashboard Page — Stat Cards Polish

**Files:**
- Modify: `frontend/src/app/(dashboard)/page.tsx`

- [ ] **Step 1: Update KpiCard component**

Change the card structure from `<Card><CardContent className="p-5">` to use new design:

```tsx
function KpiCard({ title, value, icon: Icon, description, loading, iconColor, iconBg, trend }: KpiCardProps) {
  return (
    <div className="bg-card rounded-[10px] border border-border p-4 shadow-sm">
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground">{title}</span>
        <div className={`w-8 h-8 rounded-[7px] ${iconBg} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-4 h-4 ${iconColor}`} />
        </div>
      </div>
      {loading ? (
        <Skeleton className="h-7 w-28" />
      ) : (
        <p className="text-2xl font-extrabold text-foreground truncate">{value}</p>
      )}
      <div className="flex items-center gap-2 mt-1">
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
        {trend !== null && trend !== undefined && !loading && (
          <span className={`text-xs font-medium flex items-center gap-0.5 ${trend >= 0 ? 'text-green-600' : 'text-red-500'}`}>
            {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(trend).toFixed(0)}% so hôm qua
          </span>
        )}
      </div>
    </div>
  );
}
```

Update `iconBg` defaults from `bg-blue-50` → `bg-blue-100` (slightly more visible).

- [ ] **Step 2: Update remaining dashboard card containers**

Replace hardcoded colors in debt summary section:
- `bg-red-50` → keep (already good)
- `bg-gray-50` → `bg-muted`
- `text-gray-700` → `text-foreground`
- `border` on net debt card → `border border-border`

Replace `<Card>` wrappers with consistent: `<div className="bg-card rounded-[10px] border border-border shadow-sm overflow-hidden">` for the chart and table sections, or keep `<Card>` since shadcn Card picks up `--radius` automatically.

- [ ] **Step 3: Update recharts colors**

Replace `stroke="#f0f0f0"` in CartesianGrid:
```tsx
<CartesianGrid strokeDasharray="3 3" className="stroke-border" />
```

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit` — clean.
Manual: dashboard loads → stat cards show colored icons → chart uses token colors.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/\(dashboard\)/page.tsx
git commit -m "feat(ui): dashboard stat cards + chart polish"
```

---

## Task 5: Shared Component Polish

**Files:**
- Modify: `frontend/src/components/ui/button.tsx` (font-weight)
- Modify: `frontend/src/components/ui/badge.tsx` (if needed)

- [ ] **Step 1: Update button.tsx**

In the default variant, add `font-semibold`:
```typescript
default: 'bg-primary text-primary-foreground hover:bg-primary/90 font-semibold',
```

`--radius` change (0.5rem → 0.625rem) automatically applies to all shadcn components — no manual change needed.

- [ ] **Step 2: Verify badge.tsx**

Read `badge.tsx`. Confirm it uses `rounded-full` or `rounded-md`. If using `rounded-md`, that's fine — `--radius` applies via `rounded-md`. No change needed unless using hardcoded pixels.

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit` — clean.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/ui/button.tsx
git commit -m "feat(ui): button font-weight semibold"
```

---

## Task 6: Component Sweep — POS Components + Data Table + Activity Feed

**Files:**
- Modify: `frontend/src/components/pos/cart-panel.tsx`
- Modify: `frontend/src/components/pos/product-search.tsx`
- Modify: `frontend/src/components/pos/vietqr-dialog.tsx`
- Modify: `frontend/src/components/pos/receipt-preview.tsx`
- Modify: `frontend/src/components/pos/unit-selector.tsx`
- Modify: `frontend/src/components/tables/data-table.tsx`
- Modify: `frontend/src/components/layout/activity-feed.tsx`

- [ ] **Step 1: Replace hardcoded grays with tokens**

For each file, replace:
- `bg-white` → `bg-card`
- `bg-gray-50` → `bg-muted`
- `text-gray-400` / `text-gray-500` → `text-muted-foreground`
- `text-gray-600` / `text-gray-700` / `text-gray-800` / `text-gray-900` → `text-foreground`
- `border-gray-200` / `border-gray-300` → `border-border`
- Remove `dark:bg-gray-*` / `dark:text-gray-*` / `dark:border-gray-*` variants (handled by tokens)

For `data-table.tsx` specifically, apply spec styles:
- Container: `bg-card rounded-[10px] border border-border overflow-hidden shadow-sm`
- Header: `bg-slate-50 text-xs font-semibold uppercase tracking-wide text-muted-foreground`
- Row hover: `hover:bg-slate-50`

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit` — clean.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/pos/ frontend/src/components/tables/ frontend/src/components/layout/activity-feed.tsx
git commit -m "feat(ui): component sweep — POS, data-table, activity-feed use design tokens"
```

---

## Task 7: Dashboard Layout — Hardcoded Colors Cleanup

**Files:**
- Modify: `frontend/src/app/(dashboard)/layout.tsx`

- [ ] **Step 1: Replace hardcoded gray classes**

Replace in layout.tsx:
- `bg-gray-50 dark:bg-gray-950` → `bg-background`
- `border-gray-200 dark:border-gray-700` → `border-border`
- `bg-white dark:bg-gray-900` → `bg-card`

The main layout div:
```tsx
<div className="flex h-screen overflow-hidden bg-background">
```

Main area:
```tsx
<main className="flex-1 overflow-y-auto p-4 md:p-6 bg-background">{children}</main>
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit` — clean.
Manual: background is now slate-100, cards still white.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/\(dashboard\)/layout.tsx
git commit -m "feat(ui): layout use design tokens instead of hardcoded grays"
```

---

## Task 8: Pages Sweep — Batch 1 (High-traffic pages)

**Files:**
- Modify: `frontend/src/app/(dashboard)/pos/page.tsx`
- Modify: `frontend/src/app/(dashboard)/products/page.tsx`
- Modify: `frontend/src/app/(dashboard)/sales/page.tsx`
- Modify: `frontend/src/app/(dashboard)/customers/page.tsx`
- Modify: `frontend/src/app/(dashboard)/debts/page.tsx`
- Modify: `frontend/src/app/(dashboard)/inventory/page.tsx`
- Modify: `frontend/src/app/(dashboard)/inventory/[productId]/page.tsx`

- [ ] **Step 1: Search and replace hardcoded colors**

For each file, replace:
- `bg-white` → `bg-card`
- `bg-gray-50` → `bg-muted`
- `dark:bg-gray-900` / `dark:bg-gray-950` → remove (handled by tokens)
- `border-gray-200` / `border-gray-300` → `border-border`
- `text-gray-500` / `text-gray-400` → `text-muted-foreground`
- `text-gray-700` / `text-gray-800` / `text-gray-900` → `text-foreground`
- `dark:text-gray-*` → remove

POS page (`pos/page.tsx`): has its own `bg-white` full-screen layout — change to `bg-card`. Keep structure as-is.

- [ ] **Step 2: Add shadow-sm to card containers**

Where pages use `<Card>` or `<div className="bg-card border ...">`, ensure `shadow-sm` is present.

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit` — clean.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/app/\(dashboard\)/pos/page.tsx \
       frontend/src/app/\(dashboard\)/products/page.tsx \
       frontend/src/app/\(dashboard\)/sales/page.tsx \
       frontend/src/app/\(dashboard\)/customers/page.tsx \
       frontend/src/app/\(dashboard\)/debts/page.tsx \
       frontend/src/app/\(dashboard\)/inventory/page.tsx
git commit -m "feat(ui): pages batch 1 — use design tokens (POS, products, sales, customers, debts, inventory)"
```

---

## Task 9: Pages Sweep — Batch 2 (Purchase, suppliers, reports)

**Files:**
- Modify: `frontend/src/app/(dashboard)/purchase-orders/page.tsx`
- Modify: `frontend/src/app/(dashboard)/purchase-orders/new/page.tsx`
- Modify: `frontend/src/app/(dashboard)/purchase-orders/[id]/page.tsx`
- Modify: `frontend/src/app/(dashboard)/suppliers/page.tsx`
- Modify: `frontend/src/app/(dashboard)/suppliers/[id]/page.tsx`
- Modify: `frontend/src/app/(dashboard)/reports/revenue/page.tsx`
- Modify: `frontend/src/app/(dashboard)/reports/profit/page.tsx`
- Modify: `frontend/src/app/(dashboard)/reports/inventory-value/page.tsx`
- Modify: `frontend/src/app/(dashboard)/reports/debt-summary/page.tsx`
- Modify: `frontend/src/app/(dashboard)/reports/employee/page.tsx`
- Modify: `frontend/src/app/(dashboard)/reports/returns/page.tsx`
- Modify: `frontend/src/app/(dashboard)/reports/tax/page.tsx`

- [ ] **Step 1: Apply same token replacements as Task 7**

Same pattern: `bg-white` → `bg-card`, grays → tokens, add `shadow-sm`.

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit` — clean.

- [ ] **Step 3: Commit**

```bash
git commit -am "feat(ui): pages batch 2 — purchase orders, suppliers, reports"
```

---

## Task 10: Pages Sweep — Batch 3 (Remaining pages)

**Files:**
- Modify: `frontend/src/app/(dashboard)/categories/page.tsx`
- Modify: `frontend/src/app/(dashboard)/payments/new/page.tsx`
- Modify: `frontend/src/app/(dashboard)/settings/page.tsx`
- Modify: `frontend/src/app/(dashboard)/users/page.tsx`
- Modify: `frontend/src/app/(dashboard)/shifts/page.tsx`
- Modify: `frontend/src/app/(dashboard)/promotions/page.tsx`
- Modify: `frontend/src/app/(dashboard)/price-lists/page.tsx`
- Modify: `frontend/src/app/(dashboard)/loyalty/page.tsx`
- Modify: `frontend/src/app/(dashboard)/accounting/page.tsx`
- Modify: `frontend/src/app/(dashboard)/audit-log/page.tsx`
- Modify: `frontend/src/app/(dashboard)/reminders/page.tsx`
- Modify: `frontend/src/app/(dashboard)/reorder/page.tsx`
- Modify: `frontend/src/app/(dashboard)/expiry/page.tsx`
- Modify: `frontend/src/app/(dashboard)/products/[id]/edit/page.tsx`
- Modify: `frontend/src/app/(dashboard)/products/new/page.tsx`
- Modify: `frontend/src/app/(dashboard)/products/import/page.tsx`
- Modify: `frontend/src/app/(dashboard)/customers/[id]/page.tsx`
- Modify: `frontend/src/app/(dashboard)/sales/[id]/page.tsx`
- Modify: `frontend/src/app/(auth)/login/page.tsx`

- [ ] **Step 1: Apply same token replacements**

Same pattern as batches 1-2. Login page: replace any hardcoded grays with tokens.

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit` — clean.

- [ ] **Step 3: Commit**

```bash
git commit -am "feat(ui): pages batch 3 — all remaining pages use design tokens"
```

---

## Task 11: Final Verification

- [ ] **Step 1: Full TypeScript check**

Run: `cd frontend && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 2: Build check**

Run: `cd frontend && npx next build`
Expected: Build succeeds with no errors.

- [ ] **Step 3: Visual checklist**

Manual verification in browser:
1. Font: Be Vietnam Pro renders Vietnamese diacritics correctly
2. Background: all pages have slate-100 bg, cards are white
3. Sidebar expanded: grouped labels visible, active item highlighted
4. Sidebar collapsed: icons only, tooltips on hover, state persists on reload
5. Dashboard: stat cards with colored icons, chart uses primary color
6. Dark mode: toggle → no layout breaks, card slightly lighter than bg
7. POS page: full-screen layout works, font applied
8. Mobile: hamburger → Sheet sidebar opens at w-56 (not collapsed)

- [ ] **Step 4: Commit final**

Only if there were fixups needed from the visual check:
```bash
git commit -am "fix(ui): visual review fixups"
```
