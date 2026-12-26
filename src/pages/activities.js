import { mountPage } from './page-shell.js';
import { renderShowcase } from '../modules/showcase.js';
mountPage({ title: 'Activities', html: renderShowcase('activity') });
