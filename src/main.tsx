import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Admin} from './pages/Admin';
import {Home} from './pages/Home';
import {Projects} from './pages/Projects';
import {NotFound} from './pages/NotFound';
import './styles.css';

function App(){
 const path=window.location.pathname.replace(/\/$/,'')||'/';
 if(path==='/admin')return <Admin/>;
 if(path==='/projects')return <Projects/>;
 if(path==='/')return <Home/>;
 return <NotFound/>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
