import '../modules/ui/ux.js';
import '../modules/ui/file-preview.js';
import { passGate } from '../modules/admin-gate.js';
import '../modules/styles/admin-dashboard.css';
import { mountPage } from './page-shell.js';
import { renderAdminDashboard, initAdminDashboard } from '../modules/admin-dashboard.js';

mountPage({ title: 'Admin', html: renderAdminDashboard(), onMounted: async () => { if (await passGate()) await initAdminDashboard(); } });
