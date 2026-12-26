import '@fontsource-variable/schibsted-grotesk';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Oops } from './ui/Oops';
import { start } from './lib/store';
import './styles.css';
createRoot(document.getElementById('root')!).render(<Oops><App /></Oops>);
void start();
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
