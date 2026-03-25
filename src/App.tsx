import { useState } from 'react'
import './App.css'
import MapComponent from './MapComponent'
import TractorComponent from './TractorComponent'

function App() {
  const [tractorLat, setTractorLat] = useState<number | undefined>(undefined)
  const [tractorLon, setTractorLon] = useState<number | undefined>(undefined)

  const handleLocationUpdate = (lat: number, lon: number) => {
    setTractorLat(lat)
    setTractorLon(lon)
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Tractor Control System</h1>
      </header>

      <div className="app-layout">
        <div className="control-panel">
          <h2>Control</h2>
          <TractorComponent onLocationUpdate={handleLocationUpdate} />
        </div>

        <div className="map-panel">
          <h2>Live Location</h2>
          <MapComponent externalLatitude={tractorLat} externalLongitude={tractorLon} />
        </div>
      </div>
    </div>
  )
}

export default App
