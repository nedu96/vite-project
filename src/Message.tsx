import React, { useState, useEffect } from 'react';

const Message: React.FC = () => {
  const [counter, setCounter] = useState(0);
  const [sampleData, setSampleData] = useState(null);

  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8765/ws');
    ws.onopen = () => {
      console.log('WebSocket connected');
    };
    ws.onmessage = (event) => {
      console.log('Received:', event.data);
      const data = JSON.parse(event.data);
      setCounter(data.counter);
    };
    ws.onclose = () => {
      console.log('WebSocket disconnected');
    };
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
    return () => ws.close();
  }, []);


  const fetchSampleData = async () => {
    try {
      const response = await fetch('http://localhost:8765/api/data');
      const data = await response.json();
      setSampleData(data);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const [sendResponse, setSendResponse] = useState(null);
  const sendDataToBackend = async () => {
    try {
      const response = await fetch('http://localhost:8765/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Hello from frontend', time: new Date().toISOString() })
      });
      const data = await response.json();
      setSendResponse(data);
    } catch (error) {
      console.error('Error sending data:', error);
    }
  };

  return (
    <div style={{ textAlign: 'center', fontSize: '24px', margin: '20px' }}>
      <div>WebSocket Counter: {counter}</div>
      <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', gap: '10px' }}>
        <button onClick={fetchSampleData} style={{ padding: '10px 20px', fontSize: '16px' }}>
          Fetch Sample Data
        </button>
        <button onClick={sendDataToBackend} style={{ padding: '10px 20px', fontSize: '16px' }}>
          Send Data to Backend
        </button>
      </div>
      {sampleData && (
        <div style={{ marginTop: '20px' }}>
          <h3>Sample Data:</h3>
          <pre>{JSON.stringify(sampleData, null, 2)}</pre>
        </div>
      )}
      {sendResponse && (
        <div style={{ marginTop: '20px' }}>
          <h3>Send Response:</h3>
          <pre>{JSON.stringify(sendResponse, null, 2)}</pre>
        </div>
      )}
    </div>
  );
};

export default Message;
