import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Punto de entrada (≈ `void main() => runApp(const MyApp())` en Flutter).
const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('No se encontró el elemento #root en index.html')
}

// StrictMode en desarrollo ejecuta efectos dos veces a propósito para detectar fugas de recursos.
createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
