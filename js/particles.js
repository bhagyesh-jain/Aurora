import { } from './utils.js';
export function initParticles(){ for(let i=0;i<16;i++){ const p=document.createElement('i');p.className='particle';p.textContent=['♡','·','✦'][i%3];p.style.left=`${Math.random()*100}%`;p.style.animationDelay=`-${Math.random()*8}s`;p.style.color=['#f7b0c4','#ffd86b','#b8dfd7'][i%3];document.querySelector('#particles').append(p); } }
