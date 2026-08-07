import { useEffect, useState } from 'react'
import MandatExplorer from './MandatExplorer'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL

function App() {
  const [status, setStatus] = useState('loading...')

  useEffect(() => {
    fetch(`${API_URL}/ping`)
      .then((res) => res.json())
      .then((data) => setStatus(data.message))
      .catch(() => setStatus('backend unreachable'))
  }, [])

  return (
    <>
      <h1>Societe des Demains</h1>
      {/* <p>Backend says: {status}</p> */}
      <MandatExplorer />
    </>
  )
}

export default App
