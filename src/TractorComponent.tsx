import React, { useState, useEffect, useRef } from 'react';
import './TractorComponent.css';

interface TelemetryData {
  timestamp: string;
  gps_position: {
    latitude: number;
    longitude: number;
  };
  speed: number;
  heading: number;
  flags: string[];
  driving: boolean;
}

const TractorComponent: React.FC<{ onLocationUpdate: (lat: number, lon: number) => void }> = ({ onLocationUpdate }) => {
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const lastDataTimeRef = useRef<number>(0);
  const disconnectTimeoutRef = useRef<number | null>(null);

  const addDebugLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = `[${timestamp}] ${message}`;
    console.log(logEntry);
    setDebugLogs(prev => [...prev.slice(-9), logEntry]); // Keep last 10 logs
  };

  const markDataReceived = (source: string) => {
    const now = Date.now();
    lastDataTimeRef.current = now;
    addDebugLog(`Data received from ${source}`);
    
    setIsConnected(true);
    setIsConnecting(false);
    setConnectionError(null);

    // Cancel any pending disconnect timeout
    if (disconnectTimeoutRef.current !== null) {
      clearTimeout(disconnectTimeoutRef.current);
      disconnectTimeoutRef.current = null;
    }
  };

  const markDisconnected = () => {
    addDebugLog(`No data received for 5 seconds - marking as disconnected`);
    setIsConnected(false);
    setConnectionError('No data received');
  };

  const scheduleDisconnect = () => {
    // Cancel existing timeout
    if (disconnectTimeoutRef.current !== null) {
      clearTimeout(disconnectTimeoutRef.current);
    }

    // Schedule disconnect in 5 seconds if no new data arrives
    disconnectTimeoutRef.current = setTimeout(() => {
      markDisconnected();
    }, 5000) as unknown as number;
  };

  const connectWebSocket = () => {
    addDebugLog(`Attempting WS connection to ws://localhost:8765/websocket/tractor`);
    setIsConnecting(true);
    
    try {
      const ws = new WebSocket('ws://localhost:8765/websocket/tractor');
      wsRef.current = ws;

      ws.onopen = () => {
        addDebugLog(`WebSocket opened successfully`);
        setIsConnecting(false);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as TelemetryData;
          addDebugLog(`WS received: Speed=${data.speed.toFixed(1)}km/h, Lat=${data.gps_position.latitude.toFixed(4)}`);
          setTelemetry(data);
          onLocationUpdate(data.gps_position.latitude, data.gps_position.longitude);
          markDataReceived('WebSocket');
        } catch (error) {
          addDebugLog(`Parse error: ${error}`);
        }
      };

      ws.onerror = (error) => {
        addDebugLog(`WebSocket error: ${error}`);
        setIsConnecting(false);
        scheduleDisconnect();
      };

      ws.onclose = () => {
        addDebugLog(`WebSocket closed - will reconnect in 3s`);
        setIsConnecting(false);
        scheduleDisconnect();
        
        // Attempt to reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connectWebSocket();
        }, 3000) as unknown as number;
      };
    } catch (error) {
      addDebugLog(`Failed to create WebSocket: ${error}`);
      setIsConnecting(false);
      scheduleDisconnect();
    }
  };
  useEffect(() => {
    connectWebSocket();

    const polling = setInterval(async () => {
      try {
        const res = await fetch('http://localhost:8765/api/tractor/telemetry');
        if (res.status === 200) {
          const data = await res.json();
          if (data && data.telemetry) {
            const t = data.telemetry as TelemetryData;
            addDebugLog(`HTTP: Speed=${t.speed.toFixed(1)}km/h, Lat=${t.gps_position.latitude.toFixed(4)}`);
            setTelemetry(t);
            onLocationUpdate(t.gps_position.latitude, t.gps_position.longitude);
            markDataReceived('HTTP Polling');
          }
        } else {
          addDebugLog(`HTTP returned status ${res.status}`);
          scheduleDisconnect();
        }
      } catch (e) {
        addDebugLog(`HTTP poll failed: ${(e as Error).message}`);
        scheduleDisconnect();
      }
    }, 1000);

    return () => {
      clearInterval(polling);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (disconnectTimeoutRef.current) {
        clearTimeout(disconnectTimeoutRef.current);
      }
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
    };
  }, [onLocationUpdate]);

  const sendCommand = (command: string) => {
    if (!wsRef.current) {
      addDebugLog(`WebSocket not initialized`);
      setConnectionError('WebSocket not initialized');
      return;
    }

    if (wsRef.current.readyState !== WebSocket.OPEN) {
      const stateNames = ['Connecting', 'Open', 'Closing', 'Closed'];
      const stateName = stateNames[wsRef.current.readyState] || 'Unknown';
      addDebugLog(`WebSocket not ready. State: ${stateName}`);
      setConnectionError(`WebSocket not ready (${stateName})`);
      return;
    }

    try {
      const commandJson = JSON.stringify({ command });
      addDebugLog(`Sending command: ${command}`);
      wsRef.current.send(commandJson);
      
      if (command === 'start') {
        setIsRunning(true);
      } else if (command === 'stop') {
        setIsRunning(false);
      }
      setConnectionError(null);
    } catch (error) {
      addDebugLog(`Error sending command: ${error}`);
      setConnectionError(`Error: ${error}`);
    }
  };

  const getHeadingDirection = (heading: number): string => {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round(heading / 22.5) % 16;
    return directions[index];
  };

  return (
    <div className="tractor-container">
      <div className="status-section">
        <div className="status-item">
          <span className="status-label">Connection:</span>
          <span className={`status-value ${isConnected ? 'connected' : isConnecting ? 'connecting' : 'disconnected'}`}>
            {isConnected ? 'Connected' : isConnecting ? 'Connecting...' : 'Offline'}
          </span>
        </div>
        <div className="status-item">
          <span className="status-label">Status:</span>
          <span className={`status-value ${isRunning ? 'running' : 'stopped'}`}>
            {isRunning ? 'Running' : 'Stopped'}
          </span>
        </div>
        {connectionError && !isConnected && (
          <div className="error-message">
            {connectionError}
          </div>
        )}
        {!telemetry && isConnected && (
          <div className="info-message">
            Connected. Waiting for telemetry...
          </div>
        )}
      </div>

      <div className="control-buttons">
        <button
          onClick={() => sendCommand('start')}
          className="btn btn-start"
          disabled={!isConnected}
          title={!isConnected ? 'Not connected to tractor' : 'Start tractor'}
        >
          Start
        </button>
        <button
          onClick={() => sendCommand('stop')}
          className="btn btn-stop"
          disabled={!isConnected}
          title={!isConnected ? 'Not connected to tractor' : 'Stop tractor'}
        >
          Stop
        </button>
      </div>

      {telemetry && (
        <div className="telemetry-section">
          <h3>Live Data</h3>
          <div className="telemetry-grid">
            <div className="telemetry-item">
              <div className="telemetry-label">Speed</div>
              <div className="telemetry-value">{telemetry.speed.toFixed(1)} km/h</div>
            </div>
            <div className="telemetry-item">
              <div className="telemetry-label">Heading</div>
              <div className="telemetry-value">{telemetry.heading}° {getHeadingDirection(telemetry.heading)}</div>
            </div>
            <div className="telemetry-item">
              <div className="telemetry-label">Driving Status</div>
              <div className={`telemetry-value ${telemetry.driving ? 'status-active' : 'status-idle'}`}>
                {telemetry.driving ? 'Moving' : 'Idle'}
              </div>
            </div>
            <div className="telemetry-item">
              <div className="telemetry-label">Flags</div>
              <div className="telemetry-value">{telemetry.flags.length > 0 ? telemetry.flags.join(', ') : 'None'}</div>
            </div>
            <div className="telemetry-item">
              <div className="telemetry-label">Latitude</div>
              <div className="telemetry-value">{telemetry.gps_position.latitude.toFixed(6)}</div>
            </div>
            <div className="telemetry-item">
              <div className="telemetry-label">Longitude</div>
              <div className="telemetry-value">{telemetry.gps_position.longitude.toFixed(6)}</div>
            </div>
            <div className="telemetry-item">
              <div className="telemetry-label">Time</div>
              <div className="telemetry-value">{new Date(telemetry.timestamp).toLocaleTimeString()}</div>
            </div>
          </div>
        </div>
      )}

      {/* Debug Panel */}
      <div className="debug-panel">
        <div className="debug-title">Debug Logs (Last 10)</div>
        <div className="debug-logs">
          {debugLogs.length === 0 ? (
            <div className="debug-log-entry">Waiting for logs...</div>
          ) : (
            debugLogs.map((log, idx) => (
              <div key={idx} className="debug-log-entry">{log}</div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default TractorComponent;
