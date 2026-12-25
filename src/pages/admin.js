import { mountPage } from './page-shell.js';
import { renderAdminDashboard, initAdminDashboard } from '../modules/admin-dashboard.js';

mountPage({ title: 'Admin', html: renderAdminDashboard(), onMounted: initAdminDashboard });
