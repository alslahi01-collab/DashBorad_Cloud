# DRC | Protection & Mixed Migration Dashboard

Bilingual (Arabic / English) analytics dashboard. It has two pages:

- **Main dashboard**: the original Kobo-style dashboard, unchanged in behaviour.
- **لوحة معلومات أخرى / Another Dashboard**: independent dashboards built from your own Excel, CSV or JSON files, with no code. Each dashboard has its own ID, data source, charts, KPIs and layout, and its configuration can be exported to a JSON file and imported later.

## Run locally

Requirements: Node.js 22+.

```bash
npm ci
npm run dev        # development server with the proxy, http://localhost:3000
npm test           # unit tests
npm run lint       # typecheck
npm run build      # production build into dist/
npm start          # production server (static app + proxy)
```

## Deploy to GitHub

1. Create a GitHub repository and push this project to the `main` branch.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml`: tests, typecheck, build with `VITE_BASE=/<repo-name>/`, and deploy to `https://<user>.github.io/<repo-name>/`.

**Important limit of GitHub Pages:** Pages serves static files only. The Node proxy (`/api/proxy`) used for KoboToolbox and URL sources cannot run there. Local Excel/CSV/JSON files work on Pages. For remote sources, deploy the included `Dockerfile` to a Node host (Render, Railway, Fly.io, or a VPS) with `docker build -t drc-dashboard . && docker run -p 3000:3000 drc-dashboard`.

## Using "Another Dashboard"

1. Open **Another Dashboard** in the sidebar and click **New dashboard**.
2. Choose a data file (`.xlsx`, `.xls`, `.csv`, `.json`). For workbooks, pick the sheet.
3. Open **Fields and labels** to set Arabic and English labels (use **Suggest** for a cleaned version of the field name).
4. Set the date field and the date range if needed.
5. Add charts: *One field* groups rows by that field's values; *Group of Yes/No fields* counts "Yes" answers across several fields. The same field may be charted several times.
6. Add summary cards: Count, Unique count, Sum, Average, Minimum or Maximum, with an optional target. Achievement is shown only when the target is non-zero.
7. Click a bar or slice to filter the whole dashboard. Remove filters with the chips or "Clear all filters".
8. **Export configuration** saves a JSON file. **Import configuration** shows a preview first, then imports as a new dashboard or replaces the current one (a backup of the current one is saved first).

Configuration files never contain passwords, tokens or keys. The schema has no field for them, and any file containing such a field is refused on import. After importing, choose the same data file again to rebuild the charts. Data itself is never stored in the configuration or in the browser; it is read in the browser and never uploaded.

## Configuration schema (v1)

See `examples/dashboard-config.example.json`. Top-level fields: `schemaVersion` (must be `1`), `dashboardId`, `name`, `updatedAt`, `source` (`type`, `fileName`, `sheet`), `dateColumn`, `filters` (`dateFrom`, `dateTo`, `equals`), `fieldLabels`, `layout` (`columns`, `showValues`), `charts` (ordered; each has `chartId`, `kind`, `column` or `columns`, `title`, `chartType`, `visible`, `fullWidth`), `kpis`. Unknown fields are dropped on import. A new schema version must add a migration step in `src/custom/dashboardConfig.ts` before it can be read.

## Project layout

- `src/custom/dashboardConfig.ts`: configuration engine (schema, validation, secret rejection, serialization, storage, backups).
- `src/custom/tableEngine.ts`: data transformation layer (sheets, columns, type detection, binary and date normalization, aggregation, KPIs, filters).
- `src/custom/CustomDashboardPage.tsx`, `SimpleChart.tsx`, `useCountUp.ts`: the second dashboard's UI.
- `src/App.tsx`, `src/components/Sidebar.tsx`: navigation between the two pages.
- `tests/`: unit tests for the configuration engine and the table engine.
- `docs/REPORT.md`: inspection findings, architecture, test results and remaining limits.

## Known limits

- Second dashboard: local files only (no Kobo or URL sources), no drag-and-drop layout (use the up/down buttons), no frames that group several charts, no per-chart PNG export, no manual field-type override, and no parent/child table relationships.
- Browser storage (localStorage) holds configurations and backups only, so clearing site data removes them. Export files to keep them safe.
- Date text is read as day-first (DD/MM/YYYY) when ambiguous.
