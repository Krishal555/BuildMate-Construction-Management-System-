# BuildMate AI Agent Instructions

BuildMate is a full-stack construction project management platform designed for Nepal's construction ecosystem. This guide helps AI agents understand the architecture, conventions, and workflows.

## Architecture Overview

**Stack**: MERN (MongoDB, Express, React, Node.js) with real-time Socket.IO communication
- **Frontend**: React 19 + Vite + TailwindCSS (`/client`)
- **Backend**: Express server with MongoDB + Mongoose (`/server`)
- **Build**: Monorepo orchestrated from root `package.json` using `concurrently`

### Key Architectural Decisions

1. **Embedded Project Materials Schema**: Material data is denormalized into the Project model to preserve historical pricing even when global material prices change later.
2. **Role-Based Access Control**: Projects filter by user role (admin, project_manager, engineer, client, contractor, supplier) with ProjectInvitation records enforcing team membership.
3. **Context-Based State Management**: React Context (Auth, Socket, Toast, UserProfile, Accessibility) replaces Redux for global state.
4. **Real-Time Socket.IO**: Connects authenticated users by userId; used for notifications, messaging, and live updates across dashboards.

## Frontend Patterns (React)

### Service Layer (`src/services/`)
**Universal CRUD Helper** - All API calls use `crudFetch()` from `dashboardService.js`:
```javascript
// Pattern: const crudFetch = async (endpoint, token, method = "GET", body = null)
export const getProjects = (token) => crudFetch("projects", token);
export const createProject = (token, projectData) => crudFetch("projects", token, "POST", projectData);
```
**Key**: Services throw on error; components must catch and handle.

### Context Usage (`src/context/`)
- **AuthContext**: `{ user, loading, login(), logout() }` — checks localStorage tokens on mount
- **SocketContext**: Returns raw socket instance; use `useSocket()` hook to emit/listen
- **ToastContext**: Toast notification system (check before adding new notification pattern)
- **AccessibilityContext**: Dark mode and accessibility settings

**Pattern**:
```jsx
const { user, loading } = useContext(AuthContext);
const { addToast } = useContext(ToastContext);
const socket = useSocket();
```

### Page Structure
Pages live in `src/pages/<Feature>/` and typically:
1. Fetch data on mount with `useEffect` + token from AuthContext
2. Show loading state while fetching
3. Use Recharts (not Chart.js) for dashboards
4. Emit socket events for real-time updates (if applicable)

## Backend Patterns (Express/Mongoose)

### Models (`src/models/`)
- **Schemas use embedded sub-docs** (e.g., `projectMaterialSchema` inside `projectSchema`)
- **Timestamps**: `{ timestamps: true }` auto-adds `createdAt`, `updatedAt`
- **References**: Use `.populate()` to resolve ObjectIds on retrieval
- **Enum fields**: Status fields often use enum arrays for validation

### Controllers (`src/controller/`)
**Pattern**: Each controller handles a feature domain (projects, materials, labour, etc.)
```javascript
// Access control: check role and ownership
if (role === "admin") { /* all access */ } 
else if (!project.clients.includes(userId)) { return res.status(403).json(...); }

// Audit logging: every mutation should log
logActivity(userId, "PROJECT_CREATED", { projectId, title });

// Notifications: alert affected users
notifyUsers(teamIds, "Project updated");
```

### Routes (`src/routes/`)
Mounted at `/api/<feature>`. Example: `projectsRoutes.js` → `/api/projects`
**Key Routes Pattern**:
- `GET /api/<feature>` — list (with filters)
- `GET /api/<feature>/:id` — fetch single
- `POST /api/<feature>` — create
- `PUT /api/<feature>/:id` — update
- `DELETE /api/<feature>/:id` — delete

### Role-Based Filtering
**Critical**: Controllers query by role. Example from `projectController.js`:
```javascript
// Admin sees all projects; others see only projects where they're an accepted stakeholder
if (role === "admin") {
  query = {};
} else {
  const accepted = await ProjectInvitation.find({ email: req.user.email, status: "Accepted" });
  query = { _id: { $in: acceptedIds } };
}
```

## Development Workflows

### Run Development Environment
```bash
# From root: start both client & server
npm run start

# Or separately:
npm run server  # Node server on :5000 with nodemon
npm run client  # Vite dev server on :5173 with HMR
```

### Build & Deploy
```bash
cd client && npm run build   # Creates dist/ with Vite
cd server && npm start       # Production server (no nodemon)
```

### Key Environment Variables (`.env` in server/)
```
MONGO_URI=mongodb+srv://...
JWT_SECRET=your_secret_key
BACKEND_URL=http://localhost:5000
```

### Frontend Proxy Setup
`vite.config.js` proxies `/api` and `/uploads` to `:5000` in dev mode.

## Critical Conventions & Gotchas

### 1. OTP Type Normalization
Functions like `sendOtp()` accept `type: "register"` or `"forgotPassword"`. Must normalize server-side to prevent backend rejections.

### 2. Material Pricing History
Materials are **embedded** in projects (not just referenced) to preserve the exact price and supplier at time of purchase. Never mutate global Material prices retroactively.

### 3. Project Visibility
Always filter projects by:
- User role (admin sees all; others see only accepted invitations)
- Accepted ProjectInvitations (not pending/rejected)
- Stakeholder arrays (clients, engineers, contractors)

### 4. Linting
```bash
cd client && npm run lint  # ESLint + React hooks rules
```

## Advanced Module Integration Points

### Nepal Construction Lifecycle Modules
Located in **routes** and **models**:
- **Gantt** (`ganttRoutes.js`, `Task.js`): Project task scheduling
- **Labour** (`labourRoutes.js`, `Labour.js`): Worker management
- **Verification** (`verificationRoutes.js`): Admin verification workflows
- **Risk** (`riskRoutes.js`, `Risk.js`): Project risk tracking
- **Cost** (`costRoutes.js`, `CostEstimate.js`): Budget estimation
- **BOQ** (`boqRoutes.js`, `BOQEstimate.js`): Bill of Quantities
- **Survey/Design/Legal/Inspection** (`surveyRoutes.js`, etc.): Lifecycle stages

**Key**: Most advanced modules are nested under project routes:
```javascript
app.use("/api/projects/:projectId/tasks", ganttRoutes);     // Gantt tasks
app.use("/api/projects/:projectId/risks", riskRoutes);      // Risks per project
app.use("/api/projects/:projectId/costs", costRoutes);      // Costs per project
```

### Real-Time Communication
- **Notifications**: Logged in users receive updates via socket.emit("notification", {...})
- **Chat**: Messages model exists; integrate SocketContext for live messaging
- **Audit Logs**: Every mutation logged to AuditLogs collection

## File Reference Guide

| Path | Purpose |
|------|---------|
| `client/src/context/` | Global state (Auth, Socket, Toast, Accessibility) |
| `client/src/services/` | API call helpers (all use `crudFetch`) |
| `server/src/controller/` | Business logic grouped by domain |
| `server/src/models/` | Mongoose schemas (embedded sub-docs for historical data) |
| `server/src/routes/` | API endpoint definitions |
| `server/src/config/` | MongoDB connection, environment setup |

## When Adding New Features

1. **Create Mongoose Model** (`server/src/models/Feature.js`) with timestamps
2. **Add Controller** (`server/src/controller/featureController.js`) with role checks + logging
3. **Add Routes** (`server/src/routes/featureRoutes.js`) and mount in `server.js`
4. **Add Service** (`client/src/services/featureService.js`) using `crudFetch` pattern
5. **Add Context/State** if global state needed (prefer page-level useState first)
6. **Add Pages/Components** in `client/src/pages/<Feature>/` using hooks + context
7. **Add Socket Listeners** if real-time updates needed
8. **Log Activity** in controller: `logActivity(userId, "FEATURE_ACTION", {...})`

## Testing & Debugging Tips

- **API Testing**: Use Postman with Bearer token; endpoints require `Authorization: Bearer <token>`
- **Socket Debugging**: Browser DevTools → check SocketContext.jsx connection; server logs "Socket connected: <id>"
- **Material Prices**: Remember embedded schema — prices are frozen per project
- **Role Access**: Check ProjectInvitation status in DB; pending invites don't grant access
- **Timezone**: Nepal UTC+5:45 — handle date formatting with `date-fns`

