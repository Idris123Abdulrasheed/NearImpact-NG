import { mountPage } from './page-shell.js';
import { renderShowcase } from '../modules/showcase.js';
mountPage({ title: 'Team', html: renderShowcase('team') });
