import { App } from './app/App';

const container = document.getElementById('app') ?? document.body;

window.addEventListener('DOMContentLoaded', () => {
  const app = new App(container);
  app.boot();
});
