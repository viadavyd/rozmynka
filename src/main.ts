import './style.css';
import { startApp } from './app';
import { kinds } from './tasks';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Немає елемента #app');

startApp(root, kinds, Math.random);
