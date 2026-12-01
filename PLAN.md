# cmdb_work

## Set up the project {#setup}
tech: scaffolding
- [ ] First task {#setup-first}

## decisions
- Server data now follows `example/FinalDataBase.csv` headers. The old `Customer` field is dropped everywhere (types, importer, inventory, reports, DB insert/update); old numbered headers (`1_BusinessUnit`, `4_Product`…) are gone from code.
- Inventory column filters for OS and Annotation now work (the server ignored them before).
- Data Sync header mapping now lives in one table (`CSV_FIELD_HEADERS` in server.ts) used by both the preview mapping and the import parser.
- Inventory column dropdowns are fed by a server-side `/api/servers/facets` (all records, not the first 1000); the filter list also matches whole values containing commas.
- Topology Map 'Hosts' tab groups every record by its Host field on the server (`/api/topology/hosts`); each card pages its VMs 5 at a time. Other tabs page their lists 5 at a time too.
- Ownership Graph gained Server (type-to-search) and Manager focus filters, placed right of BU / Sub-BU; both filter server-side via the existing `vm` / `manager` query params.
