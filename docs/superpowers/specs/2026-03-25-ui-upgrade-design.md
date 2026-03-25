# UI Upgrade Design Spec — POSTapHoa v2

**Date:** 2026-03-25
**Status:** Approved
**Scope:** Full frontend visual redesign (38 dashboard pages + 1 login page)

---

## 1. Overview

Nâng cấp toàn bộ giao diện POSTapHoa theo hướng **Clean Professional** — đổi font, cập nhật CSS variables, làm lại sidebar (grouped + collapsible), polish header, dashboard và tất cả pages. Business logic, routing, API calls không thay đổi.

**Approach:** Design Token First — cập nhật `globals.css` + `tailwind.config.ts` + font trước, sau đó update components từ global → local.

**Explicit new feature in scope:** Collapsible sidebar (không có trước đây — đây là tính năng mới nằm trong chiến dịch này, không mâu thuẫn với "no business logic change").

---

## 2. Design Tokens

### CSS Variables (HSL format — giữ nguyên format hiện tại)

Tất cả CSS variables dùng HSL components không có `hsl()` wrapper, consumed bởi Tailwind via `hsl(var(--token))`. Không được đổi sang hex.

**Light mode (`:root`) — thay đổi:**

| Variable | Hiện tại | Mới | Ghi chú |
|----------|----------|-----|---------|
| `--background` | `0 0% 100%` | `210 40% 96.1%` | App bg → slate-100 (#f1f5f9) |
| `--card` | `0 0% 100%` | `0 0% 100%` | Giữ nguyên — cards vẫn trắng |
| `--radius` | `0.5rem` | `0.625rem` | 8px → 10px |

**Light mode — giữ nguyên:**
- `--primary: 221.2 83.2% 53.3%` (#2563eb)
- `--border: 214.3 31.8% 91.4%`
- `--foreground: 222.2 84% 4.9%`
- `--muted-foreground: 215.4 16.3% 46.9%`
- `--destructive: 0 84.2% 60.2%`

**Dark mode (`.dark`) — thay đổi:**

| Variable | Hiện tại | Mới |
|----------|----------|-----|
| `--background` | `222.2 84% 4.9%` | `222.2 84% 4.9%` | Giữ nguyên |
| `--card` | `222.2 84% 4.9%` | `217.2 32.6% 10%` | Card tối hơn bg một chút |

**New variables (thêm vào `:root`):**

```css
--sidebar-bg: 0 0% 100%;            /* sidebar background */
--sidebar-border: 214.3 31.8% 91.4%; /* sidebar right border */
--sidebar-active-bg: 214 100% 97%;   /* active item bg (#eff6ff) */
--sidebar-active-border: 214 100% 92%; /* active item border (#dbeafe) */
--sidebar-active-text: 221.2 83.2% 45%; /* active text (#1d4ed8) */
--sidebar-group-label: 215 20.2% 65.1%; /* group title color */
```

```css
/* Dark mode overrides */
.dark {
  --sidebar-bg: 222.2 47.4% 11.2%;
  --sidebar-border: 217.2 32.6% 17.5%;
  --sidebar-active-bg: 221.2 83.2% 15%;
  --sidebar-active-border: 221.2 83.2% 25%;
  --sidebar-active-text: 217.2 91.2% 65%;
  --sidebar-group-label: 215 20.2% 45%;
}
```

### Typography

**Font swap:** `Inter` → `Be Vietnam Pro`

**next/font/google configuration (`layout.tsx`):**
```typescript
import { Be_Vietnam_Pro } from 'next/font/google';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-sans',
});
```

Apply: `<body className={beVietnamPro.className}>` (replace `inter.className`)

**Scale (unchanged từ current, no new Tailwind config needed):**
- Headings: existing `text-2xl font-bold`, `text-xl font-semibold`, etc.
- Body: `text-sm` (14px) — giữ nguyên
- Small: `text-xs` (12px) — giữ nguyên

### Spacing & Shape

| Property | Value | Notes |
|----------|-------|-------|
| `--radius` | `0.625rem` | 10px (global shadcn radius) |
| Card padding | `p-4` (16px) hoặc `p-5` (20px) | Tùy context |
| Page padding | `p-5` hoặc `p-6` | Tùy page |
| Gap giữa cards | `gap-3` hoặc `gap-4` | |
| Card shadow | `shadow-sm` | `0 1px 3px rgba(0,0,0,.08)` |
| Sidebar expanded width | `w-56` (224px) | Tailwind class |
| Sidebar collapsed width | `w-14` (56px) | Tailwind class |

---

## 3. Layout

### Sidebar — Full Rewrite

**File:** `frontend/src/components/layout/sidebar.tsx`

**Nav groups — giữ nguyên 10 groups hiện tại, không reorganize:**

| Group title | Items |
|-------------|-------|
| *(no title)* | Tổng quan |
| Bán hàng | POS, Hoá đơn |
| Hàng hoá | Sản phẩm, Danh mục, Tồn kho, Hạn sử dụng |
| Mua hàng | Đơn nhập hàng |
| Đối tác | Khách hàng, Nhà cung cấp |
| Tài chính | Công nợ, Nhắc nợ, Thu/Chi |
| Báo cáo | Doanh thu, Lợi nhuận, Tồn kho, Công nợ |
| Vận hành | Ca làm việc, Nhật ký (ownerOnly) |
| Marketing | Khuyến mãi, Bảng giá, Tích điểm |
| Hệ thống (ownerOnly) | Nhân viên, Cài đặt |

**ownerOnly logic giữ nguyên** — không thay đổi điều kiện hiển thị.

**Expanded state (w-56 / 224px):**
- Background: `hsl(var(--sidebar-bg))` — trắng
- Border right: `1px solid hsl(var(--sidebar-border))`
- Logo area: gradient blue icon + "POSTapHoa" text + collapse button (toggle)
- Group title: 9px, uppercase, letter-spacing, `hsl(var(--sidebar-group-label))`
- Active item: `bg-[hsl(var(--sidebar-active-bg))] border border-[hsl(var(--sidebar-active-border))] text-[hsl(var(--sidebar-active-text))] rounded-[7px]`
- Inactive item: hover `bg-slate-50 rounded-[6px]`
- User info at bottom (avatar gradient + name + role)

**Collapsed state (w-14 / 56px):**
- Icons only, no labels
- Active icon: blue background `rounded-[6px]`
- Tooltip on hover: item label (dùng `@radix-ui/react-tooltip` đã có trong deps)
- Group titles ẩn
- Logo thu gọn còn icon

**Collapse behaviour:**
- State: `const [collapsed, setCollapsed] = React.useState(false)`
- Persist: `localStorage.setItem('sidebar-collapsed', JSON.stringify(collapsed))`
- Read on mount: `useEffect(() => { const v = localStorage.getItem('sidebar-collapsed'); if (v) setCollapsed(JSON.parse(v)); }, [])`
- Animation: `transition-all duration-250 ease-in-out` trên width
- Toggle button: mũi tên `ChevronLeft`/`ChevronRight` ở góc logo area

**Dashboard layout update (`layout.tsx`):**
- Sidebar width thay đổi dynamic dựa trên collapsed state
- Cần truyền collapsed state lên qua callback hoặc context đơn giản
- Mobile Sheet (hamburger) giữ nguyên w-56

### Header — Polish Only

**File:** `frontend/src/components/layout/header.tsx`

Không thêm search bar (chưa có backend search, out of scope). Chỉ polish:
- Background: `bg-[hsl(var(--card))]` + `border-b`
- Page title: `text-base font-bold text-foreground`
- Subtitle/breadcrumb: `text-xs text-muted-foreground`
- Giữ nguyên: NotificationCenter, ThemeToggle, user dropdown

### Page Background

Tất cả dashboard pages: `bg-background` (sẽ tự áp dụng từ token `--background` = slate-100)

---

## 4. Component Polish

### Stat Cards (Dashboard)

```tsx
<div className="bg-card rounded-[10px] border border-border p-4 shadow-sm">
  <div className="flex items-start justify-between mb-2">
    <span className="text-xs font-medium text-muted-foreground">Label</span>
    <div className="w-8 h-8 rounded-[7px] bg-blue-100 flex items-center justify-center">
      <Icon className="w-4 h-4 text-blue-600" />
    </div>
  </div>
  <div className="text-2xl font-extrabold text-foreground">3.2M</div>
  <div className="text-xs text-green-600 mt-1">↑ +12% so hôm qua</div>
</div>
```

Icon background colors per type:
- Doanh thu: `bg-blue-100 text-blue-600`
- Đơn hàng: `bg-green-100 text-green-600`
- Công nợ: `bg-yellow-100 text-yellow-600`
- Cảnh báo: `bg-red-100 text-red-600`

### Buttons

shadcn `button.tsx` hiện tại dùng `h-10` default — **giữ nguyên h-10**. Chỉ cập nhật:
- Border radius: `rounded-[7px]` (từ `--radius` mới = 0.625rem ≈ 10px, button có thể dùng `rounded-lg` cũng OK)
- Font weight: `font-semibold` (thêm vào variant default)

### Data Tables

- Container: `bg-card rounded-[10px] border border-border overflow-hidden shadow-sm`
- Header: `bg-slate-50 text-xs font-semibold uppercase tracking-wide text-muted-foreground`
- Row hover: `hover:bg-slate-50`

### Badges

- Giữ logic hiện tại, chỉ đảm bảo `rounded-full` và font `text-[10px] font-semibold`

### POS Page

**File:** `frontend/src/app/(dashboard)/pos/page.tsx` — có layout riêng (full-screen, không dùng sidebar header). Thay đổi:
- Áp dụng font Be Vietnam Pro (tự động qua `body` tag)
- Cập nhật màu sắc theo token mới (dùng Tailwind class `bg-card`, `border-border`, etc.)
- Giữ nguyên toàn bộ structure (2-panel layout, cart, product search)

### Toast (Sonner)

Giữ style hiện tại — Be Vietnam Pro sẽ tự áp dụng. Nếu cần, thêm `fontFamily: 'Be Vietnam Pro'` vào Toaster props.

---

## 5. Implementation Order

1. **Design tokens** — `globals.css` (3 changes + new sidebar vars) + `tailwind.config.ts` (radius) + font swap in `layout.tsx`
2. **Sidebar rewrite** — grouped visual style + collapsible feature (w/ localStorage, tooltip, animation)
3. **Dashboard layout** — `layout.tsx` dynamic sidebar width, `header.tsx` polish
4. **Dashboard page** — `page.tsx` stat cards redesign
5. **Shared component polish** — `button.tsx` font-weight, table wrapper styles, badge styles
6. **Remaining pages** — apply `bg-card`, `rounded-[10px]`, `shadow-sm` to page containers; ensure consistent padding

---

## 6. Out of Scope

- Business logic, routing, API calls
- New features (except collapsible sidebar)
- Global search bar in header
- Mobile responsive redesign (desktop-first maintained)
- Dark mode full redesign (tokens updated, structure unchanged)
- Activity feed, notification center redesign

---

## 7. Success Criteria

- [ ] Be Vietnam Pro loads với đầy đủ dấu tiếng Việt, không bị lỗi font
- [ ] Sidebar collapse/expand hoạt động smooth (250ms), state persist qua reload
- [ ] `hsl(var(--background))` render đúng slate-100 ở tất cả pages
- [ ] Tất cả shadcn/ui components (button, card, badge, input, table) render đúng với radius mới
- [ ] TypeScript compiles clean (`npx tsc --noEmit`)
- [ ] ownerOnly items vẫn ẩn với non-owner users
- [ ] POS page hoạt động bình thường sau font swap
- [ ] Dark mode không bị vỡ layout
