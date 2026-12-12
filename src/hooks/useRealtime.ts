import { useEffect, useRef, useState } from 'react';

export interface RealtimeEvent {
  type: string;
  payload?: unknown;
  timestamp?: string;
}

export function useRealtime(onEvent: (event: RealtimeEvent) => void): { connected: boolean } {
  const [connected, setConnected] = useState(false);
  const handlerRef = useRef(onEvent);
  handlerRef.current = onEvent;

  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let disposed = false;
    let retryMs = 1500;

    const connect = () => {
      if (disposed) return;
      try {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        ws = new WebSocket(`${proto}//${window.location.host}/ws`);
        ws.onopen = () => {
          setConnected(true);
          retryMs = 1500;
        };
        ws.onmessage = (msg) => {
          try {
            const parsed = JSON.parse(String(msg.data)) as RealtimeEvent;
            handlerRef.current(parsed);
          } catch {
            // ignore non-JSON frames
          }
        };
        ws.onclose = () => {
          setConnected(false);
          if (!disposed) {
            reconnectTimer = window.setTimeout(connect, retryMs);
            retryMs = Math.min(12000, retryMs * 1.5);
          }
        };
        ws.onerror = () => {
          ws?.close();
        };
      } catch {
        setConnected(false);
      }
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, []);

  return { connected };
}
