import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import { readLocation, type PageLocation } from './routing';
import './styles.css';

const root = document.getElementById('root')!;
const data = document.getElementById('page-data');
const initial: PageLocation = data ? JSON.parse(data.textContent!) : readLocation();
const app = <App initialRoute={initial.route} initialLang={initial.lang} />;
if (data && root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
