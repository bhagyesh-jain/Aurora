import { $ } from './utils.js'; import { showScene } from './sceneManager.js'; import { burst } from './effects.js';
export function initGiftBox(){ $('#gift-box').addEventListener('click', e => { e.currentTarget.classList.add('open'); burst(); setTimeout(()=>showScene('forest'),700); },{once:true}); }
