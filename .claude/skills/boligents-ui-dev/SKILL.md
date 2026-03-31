---
name: boligents-ui-dev
description: How to create pages, components, and features in the Boligents React frontend - routing, state, API calls, styling patterns
---

# Boligents UI Development Guide

## Adding a New Page

### Step 1: Create API Module
Location: `ui/src/api/reports.ts`

```typescript
import { api } from "./client";

export const reportsApi = {
  list: (companyId: string) => api.get<Report[]>(`/companies/${companyId}/reports`),
  get: (id: string) => api.get<Report>(`/reports/${id}`),
  create: (companyId: string, data: CreateReportInput) =>
    api.post<Report>(`/companies/${companyId}/reports`, data),
  update: (id: string, data: Partial<Report>) =>
    api.patch<Report>(`/reports/${id}`, data),
  delete: (id: string) => api.delete(`/reports/${id}`),
};
```

### Step 2: Add Query Keys
Location: `ui/src/lib/queryKeys.ts`

```typescript
reports: {
  list: (companyId: string) => ["reports", companyId],
  detail: (id: string) => ["reports", "detail", id],
},
```

### Step 3: Create Page Component
Location: `ui/src/pages/Reports.tsx`

```typescript
import { useQuery } from "@tanstack/react-query";
import { useCompany } from "../context/CompanyContext";
import { useBreadcrumbs } from "../context/BreadcrumbContext";
import { queryKeys } from "../lib/queryKeys";
import { reportsApi } from "../api/reports";
import { useEffect } from "react";

export function Reports() {
  const { selectedCompanyId } = useCompany();
  const { setBreadcrumbs } = useBreadcrumbs();

  useEffect(() => {
    setBreadcrumbs([{ label: "Reports" }]);
  }, [setBreadcrumbs]);

  const { data: reports, isLoading } = useQuery({
    queryKey: queryKeys.reports.list(selectedCompanyId!),
    queryFn: () => reportsApi.list(selectedCompanyId!),
    enabled: !!selectedCompanyId,
  });

  if (isLoading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reports</h1>
      {/* content */}
    </div>
  );
}
```

### Step 4: Add Route
Location: `ui/src/App.tsx` in `boardRoutes()`

```typescript
<Route path="reports" element={<Reports />} />
```

### Step 5: Add Sidebar Nav Item
Location: `ui/src/components/Sidebar.tsx`

```typescript
<SidebarNavItem to="/reports" label="Reports" icon={FileText} />
```

## API Client
Location: `ui/src/api/client.ts`

```typescript
const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) => request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  postForm: <T>(path: string, body: FormData) => request<T>(path, { method: "POST", body }),
};
// All requests include credentials: "include"
```

## State Management

### Context Providers (stacked in main.tsx)
1. ThemeProvider - light/dark mode
2. CompanyProvider - selected company (localStorage persisted)
3. ToastProvider - notifications
4. LiveUpdatesProvider - WebSocket real-time
5. BreadcrumbProvider - breadcrumb trail
6. SidebarProvider - sidebar state
7. PanelProvider - properties panel
8. DialogProvider - modals (NewIssue, NewAgent, etc.)

### React Query Config
```typescript
staleTime: 30_000       // 30 seconds
refetchOnWindowFocus: true
```

### Mutation Pattern
```typescript
const updateIssue = useMutation({
  mutationFn: (data) => issuesApi.update(id, data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.issues.list(companyId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.issues.detail(id) });
  },
});
```

## Component Patterns

### UI Primitives (shadcn/ui)
Location: `ui/src/components/ui/`
- Button, Badge, Card, Dialog, DropdownMenu, Input, Select, Tabs, Tooltip
- All use CVA (class-variance-authority) for variants
- All accept `className` prop and forward refs

### Styling with cn()
```typescript
import { cn } from "@/lib/utils";

className={cn(
  "flex items-center gap-2 rounded-md px-3 py-2",
  isActive && "bg-accent text-accent-foreground",
  disabled && "opacity-50 cursor-not-allowed",
)}
```

## Layout Structure
```
<Layout>
  ├── <CompanyRail />        (company switcher, top-left)
  ├── <Sidebar />            (left nav, 240px)
  │   ├── Company name + search
  │   ├── "New Issue" button
  │   └── Nav sections (Work, Admin)
  ├── <BreadcrumbBar />      (top of main area)
  ├── <Outlet />             (page content)
  └── <PropertiesPanel />    (right slide-out, 320px)
```

## Routing
- React Router v6 with company-prefix wrapper
- All routes scoped under `/:companyPrefix/`
- Custom Link/NavLink/useNavigate auto-apply company prefix
- Import from `@/lib/router` NOT `react-router-dom`

## Theme Colors (CSS Variables in oklch)
Location: `ui/src/index.css`
```css
--background       /* page background */
--foreground       /* primary text */
--card             /* card background */
--primary          /* buttons, links */
--secondary        /* secondary elements */
--accent           /* hover states */
--destructive      /* delete, error */
--muted-foreground /* secondary text */
--border           /* borders */
--chart-1..5       /* chart colors */
```
Dark mode: `.dark` class on root toggles all variables.
