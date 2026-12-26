import './style.css';
import { renderStartScreen } from './start-screen';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Немає елемента #app');

renderStartScreen(root);
