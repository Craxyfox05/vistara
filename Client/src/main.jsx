import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import 'bootstrap/dist/css/bootstrap.min.css'; // Bootstrap Layout Core Engine
import './index.css';

if (window.location.pathname === '/login' || window.location.pathname === '/login/') {
  window.history.replaceState(null, '', `/${window.location.search}${window.location.hash}`);
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);