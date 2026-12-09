import { startStreakTimer } from './streak-timer.js';

document.querySelector('#blocked-url').textContent = window.location.hash.slice(1);
startStreakTimer(document.querySelector('#streak-timer')).catch(console.error);
