import { $$ } from './utils.js';
export function showScene(name) { $$('[data-scene]').forEach(scene => { const active = scene.dataset.scene === name; scene.classList.toggle('scene--active', active); scene.setAttribute('aria-hidden', String(!active)); }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
