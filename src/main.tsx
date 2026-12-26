import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { start } from './lib/store';
import './styles.css';
createRoot(document.getElementById('root')!).render(<App />);
void start();
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
