import React from 'react'
import ReactDOM from 'react-dom/client'
// HashRouter (not BrowserRouter) so deep links work on GitHub Pages,
// which serves static files only and has no SPA rewrite rule.
import { HashRouter } from 'react-router-dom'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>
)
