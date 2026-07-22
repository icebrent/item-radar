import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { AppDataProvider } from './hooks/useAppData'
import './styles.css'

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><AppDataProvider><App /></AppDataProvider></React.StrictMode>)
