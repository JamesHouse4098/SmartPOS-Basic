/* SmartPOS – Basic | Flat Minimalist Design System (NO GRADIENTS) */
:root {
  --primary-color: #2563eb;
  --primary-hover: #1d4ed8;
  --primary-soft: #eff6ff;
  --primary-text: #ffffff;

  --bg-app: #f8fafc;
  --bg-surface: #ffffff;
  --bg-subtle: #f1f5f9;
  --bg-sidebar: #0f172a;
  --bg-sidebar-hover: #1e293b;

  --border-color: #e2e8f0;
  --border-strong: #cbd5e1;

  --text-main: #0f172a;
  --text-secondary: #475569;
  --text-muted: #64748b;
  --text-sidebar: #cbd5e1;
  --text-sidebar-active: #ffffff;

  --success-bg: #ecfdf5;
  --success-text: #047857;
  --success-border: #a7f3d0;

  --warning-bg: #fffbeb;
  --warning-text: #b45309;
  --warning-border: #fde68a;

  --danger-bg: #fef2f2;
  --danger-text: #b91c1c;
  --danger-border: #fecaca;
  --danger-solid: #dc2626;
  --danger-solid-hover: #b91c1c;

  --info-bg: #eff6ff;
  --info-text: #1d4ed8;
  --info-border: #bfdbfe;

  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;

  --sidebar-width: 248px;
  --header-height: 64px;
  --transition: 0.18s ease;
}

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  height: 100%;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  color: var(--text-main);
  background-color: var(--bg-app);
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

button, input, select, textarea {
  font-family: inherit;
  font-size: inherit;
  color: inherit;
}

button {
  cursor: pointer;
  border: none;
  background: none;
}

a {
  color: var(--primary-color);
  text-decoration: none;
}

/* Utility Classes */
.hidden { display: none !important; }
.flex { display: flex; }
.flex-col { flex-direction: column; }
.items-center { align-items: center; }
.items-start { align-items: flex-start; }
.justify-between { justify-content: space-between; }
.justify-center { justify-content: center; }
.justify-end { justify-content: flex-end; }
.flex-wrap { flex-wrap: wrap; }
.flex-1 { flex: 1; min-width: 0; }
.gap-1 { gap: 4px; }
.gap-2 { gap: 8px; }
.gap-3 { gap: 12px; }
.gap-4 { gap: 16px; }
.gap-5 { gap: 20px; }
.gap-6 { gap: 24px; }
.w-full { width: 100%; }
.text-right { text-align: right; }
.text-center { text-align: center; }
.text-muted { color: var(--text-muted); }
.text-secondary { color: var(--text-secondary); }
.text-sm { font-size: 12.5px; }
.text-xs { font-size: 11.5px; }
.font-medium { font-weight: 500; }
.font-semibold { font-weight: 600; }
.font-bold { font-weight: 700; }
.mt-1 { margin-top: 4px; }
.mt-2 { margin-top: 8px; }
.mt-3 { margin-top: 12px; }
.mt-4 { margin-top: 16px; }
.mb-2 { margin-bottom: 8px; }
.mb-3 { margin-bottom: 12px; }
.mb-4 { margin-bottom: 16px; }
.truncate {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Icons */
[data-lucide], .icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  vertical-align: middle;
}
.icon-sm { width: 15px; height: 15px; }
.icon-lg { width: 22px; height: 22px; }

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 15px;
  border-radius: var(--radius-md);
  font-weight: 500;
  font-size: 13.5px;
  line-height: 1.2;
  border: 1px solid transparent;
  transition: background-color var(--transition), border-color var(--transition), color var(--transition), transform 0.1s ease;
  white-space: nowrap;
}
.btn:active { transform: scale(0.98); }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }

.btn-primary {
  background-color: var(--primary-color);
  color: var(--primary-text);
}
.btn-primary:hover:not(:disabled) {
  background-color: var(--primary-hover);
}

.btn-secondary {
  background-color: var(--bg-surface);
  border-color: var(--border-strong);
  color: var(--text-main);
}
.btn-secondary:hover:not(:disabled) {
  background-color: var(--bg-subtle);
}

.btn-subtle {
  background-color: var(--bg-subtle);
  color: var(--text-main);
}
.btn-subtle:hover:not(:disabled) {
  background-color: var(--border-color);
}

.btn-danger {
  background-color: var(--danger-solid);
  color: #ffffff;
}
.btn-danger:hover:not(:disabled) {
  background-color: var(--danger-solid-hover);
}

.btn-ghost {
  background-color: transparent;
  color: var(--text-secondary);
  padding: 7px 10px;
}
.btn-ghost:hover:not(:disabled) {
  background-color: var(--bg-subtle);
  color: var(--text-main);
}

.btn-icon {
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: var(--radius-md);
  background-color: transparent;
  color: var(--text-secondary);
  border: 1px solid transparent;
}
.btn-icon:hover {
  background-color: var(--bg-subtle);
  color: var(--text-main);
}
.btn-icon.bordered {
  border-color: var(--border-color);
  background-color: var(--bg-surface);
}
.btn-sm { padding: 6px 11px; font-size: 12.5px; }
.btn-lg { padding: 12px 20px; font-size: 14.5px; }

/* Inputs & Form Groups */
.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
}
.form-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-secondary);
}
.form-control {
  width: 100%;
  padding: 9px 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-strong);
  background-color: var(--bg-surface);
  color: var(--text-main);
  transition: border-color var(--transition), box-shadow var(--transition);
  outline: none;
}
.form-control:focus {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-soft);
}
textarea.form-control {
  resize: vertical;
  min-height: 76px;
}
.form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.form-row-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

/* Badges & Alerts */
.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}
.badge-primary { background-color: var(--primary-soft); color: var(--primary-color); }
.badge-success { background-color: var(--success-bg); color: var(--success-text); }
.badge-warning { background-color: var(--warning-bg); color: var(--warning-text); }
.badge-danger { background-color: var(--danger-bg); color: var(--danger-text); }
.badge-neutral { background-color: var(--bg-subtle); color: var(--text-secondary); }

.alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  font-size: 13px;
  line-height: 1.45;
}
.alert-warning {
  background-color: var(--warning-bg);
  color: var(--warning-text);
  border-color: var(--warning-border);
}
.alert-info {
  background-color: var(--info-bg);
  color: var(--info-text);
  border-color: var(--info-border);
}
.alert-success {
  background-color: var(--success-bg);
  color: var(--success-text);
  border-color: var(--success-border);
}
.alert-danger {
  background-color: var(--danger-bg);
  color: var(--danger-text);
  border-color: var(--danger-border);
}

/* Cards */
.card {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 20px;
}
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}
.card-title {
  font-size: 15.5px;
  font-weight: 600;
  color: var(--text-main);
}

/* Tables */
.table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
}
table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  min-width: 600px;
}
thead th {
  background-color: var(--bg-subtle);
  color: var(--text-secondary);
  font-weight: 600;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  padding: 11px 14px;
  border-bottom: 1px solid var(--border-color);
  white-space: nowrap;
}
tbody td {
  padding: 12px 14px;
  border-bottom: 1px solid var(--border-color);
  vertical-align: middle;
}
tbody tr:last-child td { border-bottom: none; }
tbody tr:hover { background-color: #f8fafc; }

/* View Transitions */
@keyframes fadeInView {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
.view-animate {
  animation: fadeInView 0.2s ease forwards;
}

/* ========================
   1. ONBOARDING WIZARD
   ======================== */
.onboarding-shell {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background-color: var(--bg-app);
}
.onboarding-card {
  width: 100%;
  max-width: 720px;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  overflow: hidden;
}
.onboarding-header {
  padding: 24px 28px;
  border-bottom: 1px solid var(--border-color);
  background-color: var(--bg-surface);
}
.stepper {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 16px;
}
.step-item {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-muted);
  font-weight: 500;
  font-size: 13px;
}
.step-item.active {
  color: var(--primary-color);
  font-weight: 600;
}
.step-item.done {
  color: var(--success-text);
}
.step-circle {
  width: 26px;
  height: 26px;
  border-radius: 999px;
  border: 1.5px solid var(--border-strong);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  background-color: var(--bg-surface);
}
.step-item.active .step-circle {
  background-color: var(--primary-color);
  border-color: var(--primary-color);
  color: #ffffff;
}
.step-item.done .step-circle {
  background-color: var(--success-bg);
  border-color: var(--success-text);
  color: var(--success-text);
}
.step-divider {
  height: 1px;
  flex: 1;
  background-color: var(--border-color);
}
.onboarding-body {
  padding: 24px 28px;
}
.onboarding-footer {
  padding: 16px 28px;
  border-top: 1px solid var(--border-color);
  background-color: var(--bg-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.storage-option-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}
.storage-option {
  border: 1.5px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 16px 14px;
  text-align: left;
  background-color: var(--bg-surface);
  transition: border-color var(--transition), background-color var(--transition);
}
.storage-option:hover {
  border-color: var(--border-strong);
  background-color: var(--bg-app);
}
.storage-option.selected {
  border-color: var(--primary-color);
  background-color: var(--primary-soft);
}
.storage-option .opt-title {
  font-weight: 600;
  margin-top: 10px;
  color: var(--text-main);
}
.storage-option .opt-desc {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 4px;
}
.palette-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}
.swatch {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-sm);
  border: 2px solid transparent;
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease;
}
.swatch:hover { transform: scale(1.08); }
.swatch.active {
  border-color: var(--text-main);
  outline: 2px solid var(--bg-surface);
  outline-offset: -4px;
}
.color-picker-input {
  width: 38px;
  height: 30px;
  padding: 0;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: none;
  cursor: pointer;
}

/* ========================
   2. LOGIN PAGE (SPLIT SCREEN)
   ======================== */
.login-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  background-color: var(--bg-surface);
}
.login-left {
  background-color: var(--bg-sidebar);
  color: #f8fafc;
  padding: 48px 56px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.login-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.brand-mark {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  background-color: var(--primary-color);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.login-hero h1 {
  font-size: 32px;
  line-height: 1.2;
  font-weight: 700;
  letter-spacing: -0.025em;
  margin-bottom: 14px;
  max-width: 440px;
}
.login-hero p {
  color: #94a3b8;
  font-size: 15px;
  max-width: 440px;
  margin-bottom: 28px;
}
.login-features {
  display: grid;
  gap: 12px;
  max-width: 440px;
}
.login-feature-item {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #e2e8f0;
  font-size: 13.5px;
}
.login-feature-icon {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  background-color: #1e293b;
  color: #f8fafc;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.login-right {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 32px;
  background-color: var(--bg-app);
}
.login-form-box {
  width: 100%;
  max-width: 390px;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 32px;
}
.demo-cred-box {
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  margin-top: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

/* ========================
   3. APP SHELL (SIDEBAR + HEADER)
   ======================== */
.app-shell {
  display: flex;
  min-height: 100vh;
}
.sidebar {
  width: var(--sidebar-width);
  background-color: var(--bg-sidebar);
  color: var(--text-sidebar);
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: 40;
  transition: transform 0.22s ease;
}
.sidebar-header {
  height: var(--header-height);
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #1e293b;
}
.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #ffffff;
  font-weight: 700;
  font-size: 16px;
  min-width: 0;
}
.sidebar-nav {
  flex: 1;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
}
.nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 13px;
  border-radius: var(--radius-md);
  color: var(--text-sidebar);
  font-size: 13.5px;
  font-weight: 500;
  text-align: left;
  transition: background-color var(--transition), color var(--transition);
}
.nav-item:hover {
  background-color: var(--bg-sidebar-hover);
  color: #ffffff;
}
.nav-item.active {
  background-color: var(--primary-color);
  color: var(--text-sidebar-active);
}
.sidebar-footer {
  padding: 14px 16px;
  border-top: 1px solid #1e293b;
  font-size: 12px;
  color: #94a3b8;
}
.sidebar-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.45);
  z-index: 35;
}

.main-area {
  flex: 1;
  margin-left: var(--sidebar-width);
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.top-header {
  height: var(--header-height);
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--border-color);
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  position: sticky;
  top: 0;
  z-index: 30;
}
.header-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-main);
  letter-spacing: -0.015em;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.mobile-menu-btn {
  display: none;
}

.page-content {
  flex: 1;
  padding: 20px 24px;
  max-width: 1480px;
  width: 100%;
  margin: 0 auto;
}

/* ========================
   4. POS MODULE
   ======================== */
.pos-layout {
  display: grid;
  grid-template-columns: 1fr 410px;
  gap: 20px;
  align-items: start;
}
.pos-catalog {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 16px;
}
.pos-search-bar {
  display: grid;
  grid-template-columns: 1fr 220px;
  gap: 10px;
  margin-bottom: 14px;
}
.input-with-icon {
  position: relative;
}
.input-with-icon .input-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}
.input-with-icon .form-control {
  padding-left: 36px;
}
.cat-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}
.cat-pill {
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 500;
  border: 1px solid var(--border-color);
  background-color: var(--bg-surface);
  color: var(--text-secondary);
  transition: background-color var(--transition), color var(--transition), border-color var(--transition);
}
.cat-pill:hover { background-color: var(--bg-subtle); }
.cat-pill.active {
  background-color: var(--primary-color);
  border-color: var(--primary-color);
  color: #ffffff;
}
.pos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  gap: 12px;
  max-height: calc(100vh - 250px);
  overflow-y: auto;
  padding-right: 2px;
}
.pos-product-card {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 13px;
  background-color: var(--bg-surface);
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color var(--transition), background-color var(--transition), transform 0.12s ease;
}
.pos-product-card:hover {
  border-color: var(--primary-color);
  background-color: var(--primary-soft);
  transform: translateY(-1px);
}
.pos-product-id {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  background-color: var(--bg-subtle);
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-block;
  width: fit-content;
}
.pos-product-name {
  font-weight: 600;
  font-size: 13.5px;
  color: var(--text-main);
  line-height: 1.35;
}
.pos-product-price {
  font-weight: 700;
  color: var(--primary-color);
  font-size: 14px;
}
.pos-product-units {
  font-size: 11.5px;
  color: var(--text-muted);
}

.pos-cart {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  display: flex;
  flex-direction: column;
  position: sticky;
  top: calc(var(--header-height) + 16px);
  max-height: calc(100vh - var(--header-height) - 36px);
}
.pos-cart-header {
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.pos-cart-items {
  flex: 1;
  overflow-y: auto;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 150px;
}
.cart-item {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  background-color: var(--bg-app);
}
.cart-qty-ctrl {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background-color: var(--bg-surface);
  overflow: hidden;
}
.cart-qty-ctrl button {
  width: 26px;
  height: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-main);
}
.cart-qty-ctrl button:hover { background-color: var(--bg-subtle); }
.cart-qty-ctrl span {
  min-width: 28px;
  text-align: center;
  font-weight: 600;
  font-size: 13px;
}
.pos-cart-controls {
  padding: 12px 14px;
  border-top: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.pos-summary {
  padding: 12px 16px;
  border-top: 1px solid var(--border-color);
  background-color: var(--bg-subtle);
  border-bottom-left-radius: var(--radius-lg);
  border-bottom-right-radius: var(--radius-lg);
}
.summary-row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 5px;
}
.summary-row.total {
  font-size: 16.5px;
  font-weight: 700;
  color: var(--text-main);
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border-strong);
  margin-bottom: 12px;
}
.pay-method-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 10px;
}
.pay-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-strong);
  background-color: var(--bg-surface);
  font-weight: 500;
  font-size: 12.5px;
}
.pay-tab.active {
  border-color: var(--primary-color);
  background-color: var(--primary-soft);
  color: var(--primary-color);
  font-weight: 600;
}

/* ========================
   5. TOOLBAR & KPI CARDS
   ======================== */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.toolbar-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}
.kpi-card {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 18px 20px;
}
.kpi-label {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-muted);
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.kpi-value {
  font-size: 23px;
  font-weight: 700;
  color: var(--text-main);
  letter-spacing: -0.02em;
}
.kpi-sub {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}
.chart-box {
  position: relative;
  height: 270px;
  width: 100%;
}

/* Discount Grid */
.discount-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 16px;
}
.discount-card {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* Unit rows inside product modal */
.unit-price-row {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

/* Settings layout & Template Editor */
.settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}
.template-editor-wrap {
  display: grid;
  grid-template-columns: 1fr 250px;
  gap: 16px;
  margin-top: 12px;
}
.editor-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 8px;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-strong);
  border-bottom: none;
  border-top-left-radius: var(--radius-md);
  border-top-right-radius: var(--radius-md);
}
.editor-toolbar button {
  padding: 5px 8px;
  border-radius: 5px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-secondary);
}
.editor-toolbar button:hover {
  background-color: var(--border-color);
  color: var(--text-main);
}
.editor-inline-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background-color: var(--bg-app);
  border: 1px solid var(--border-strong);
  border-bottom: none;
  font-size: 12.5px;
}
.font-stepper {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background-color: var(--bg-surface);
  overflow: hidden;
}
.font-stepper button {
  padding: 4px 8px;
  font-weight: 700;
  color: var(--text-main);
}
.font-stepper button:hover {
  background-color: var(--bg-subtle);
}
.font-stepper input {
  width: 44px;
  text-align: center;
  border: none;
  border-left: 1px solid var(--border-color);
  border-right: 1px solid var(--border-color);
  padding: 4px 2px;
  font-weight: 600;
  outline: none;
}
.editor-canvas {
  min-height: 290px;
  padding: 14px 12px;
  border: 1px solid var(--border-strong);
  border-bottom-left-radius: var(--radius-md);
  border-bottom-right-radius: var(--radius-md);
  background-color: #ffffff;
  outline: none;
  overflow-y: auto;
  font-size: var(--receipt-font-size, 15px);
  line-height: 1.4;
}
.editor-canvas:focus {
  border-color: var(--primary-color);
}
.placeholder-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.placeholder-chip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-color);
  background-color: var(--bg-app);
  font-size: 12px;
  text-align: left;
  transition: border-color var(--transition), background-color var(--transition);
}
.placeholder-chip:hover {
  border-color: var(--primary-color);
  background-color: var(--primary-soft);
}
.placeholder-chip code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 700;
  color: var(--primary-color);
}

/* ========================
   6. PRINT PREVIEW (HIDDEN FROM SIDEBAR)
   ======================== */
.print-preview-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 18px;
}
.receipt-stage {
  background-color: #e2e8f0;
  padding: 28px 16px;
  border-radius: var(--radius-lg);
  display: flex;
  justify-content: center;
}
.receipt-paper {
  width: var(--receipt-width, 80mm);
  max-width: 100%;
  background-color: #ffffff;
  border: 1px solid #cbd5e1;
  padding: 14px 10px;
  color: #0f172a;
  font-size: var(--receipt-font-size, 15px);
  line-height: 1.38;
  word-break: break-word;
  transition: width 0.18s ease, font-size 0.15s ease;
}
.receipt-paper table {
  min-width: 0;
  width: 100%;
  border-collapse: collapse;
  margin: 8px 0;
  font-size: 0.92em;
  table-layout: auto;
}
.receipt-paper table th,
.receipt-paper table td {
  border-bottom: 1px dashed #cbd5e1;
  padding: 5px 3px;
  text-align: left;
  vertical-align: top;
}
.receipt-paper table th.col-num,
.receipt-paper table td.col-num {
  white-space: nowrap;
  padding-left: 5px;
}
.receipt-paper table th {
  background: transparent;
  font-size: 0.88em;
  color: #334155;
  text-transform: none;
  letter-spacing: 0;
  white-space: nowrap;
}
.receipt-paper hr {
  border: none;
  border-top: 1px dashed #94a3b8;
  margin: 10px 0;
}

/* ========================
   7. MODALS & TOASTS
   ======================== */
.modal-overlay {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.5);
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  animation: fadeInView 0.16s ease;
}
.modal-box {
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  background-color: var(--bg-surface);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.modal-box.modal-lg { max-width: 720px; }
.modal-box.modal-sm { max-width: 420px; }
.modal-header {
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.modal-title {
  font-size: 16px;
  font-weight: 700;
}
.modal-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
}
.modal-footer {
  padding: 14px 20px;
  border-top: 1px solid var(--border-color);
  background-color: var(--bg-subtle);
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.toast-container {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 90;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 360px;
  pointer-events: none;
}
.toast {
  pointer-events: auto;
  background-color: #0f172a;
  color: #ffffff;
  padding: 11px 14px;
  border-radius: var(--radius-md);
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 9px;
  border: 1px solid #334155;
  animation: fadeInView 0.18s ease;
}
.toast.toast-success { background-color: #065f46; border-color: #047857; }
.toast.toast-danger { background-color: #991b1b; border-color: #b91c1c; }
.toast.toast-warning { background-color: #92400e; border-color: #b45309; }

.empty-state {
  text-align: center;
  padding: 36px 16px;
  color: var(--text-muted);
}
.empty-state p { margin-top: 8px; font-size: 13.5px; }

/* Responsive */
@media (max-width: 1100px) {
  .pos-layout { grid-template-columns: 1fr; }
  .pos-cart { position: static; max-height: none; }
  .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .charts-grid { grid-template-columns: 1fr; }
  .settings-grid { grid-template-columns: 1fr; }
  .template-editor-wrap { grid-template-columns: 1fr; }
}

@media (max-width: 900px) {
  .login-shell { grid-template-columns: 1fr; }
  .login-left { padding: 32px 24px; }
  .storage-option-grid { grid-template-columns: 1fr; }
  .sidebar { transform: translateX(-100%); }
  .sidebar.open { transform: translateX(0); }
  .main-area { margin-left: 0; }
  .mobile-menu-btn { display: inline-flex; }
}

@media (max-width: 640px) {
  .form-row, .form-row-3 { grid-template-columns: 1fr; }
  .pos-search-bar { grid-template-columns: 1fr; }
  .kpi-grid { grid-template-columns: 1fr; }
  .page-content { padding: 14px; }
  .top-header { padding: 0 14px; }
}

/* Print Media Query */
@media print {
  body { background-color: #ffffff !important; }
  .sidebar, .top-header, .print-preview-bar, .no-print, .toast-container, .modal-overlay {
    display: none !important;
  }
  .main-area { margin-left: 0 !important; }
  .page-content { padding: 0 !important; max-width: none !important; }
  .receipt-stage { background: #ffffff !important; padding: 0 !important; }
  .receipt-paper {
    border: none !important;
    width: var(--receipt-width, 80mm) !important;
    max-width: var(--receipt-width, 80mm) !important;
    margin: 0 auto !important;
    padding: 4px 2px !important;
  }
}
