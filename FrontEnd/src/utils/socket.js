// FrontEnd/src/utils/socket.js
//
// One shared Socket.IO connection for the whole site.  Needs:  npm install socket.io-client
// The server only pushes "something changed" messages; pages then ask the normal API for details.
// If the socket is down the pages still work (they check for news every so often instead).

import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { API_URL } from '../config';

let socket = null;
let tokenInUse = null;

export function closeSocket() {
  if (socket) socket.disconnect();
  socket = null;
  tokenInUse = null;
}

// The connection for the logged-in person (opened the first time it is needed).
// Returns null when nobody is logged in. A new login gets a new connection.
export function getSocket() {
  const token = localStorage.getItem('token');
  if (!token) {
    closeSocket();
    return null;
  }
  if (socket && tokenInUse === token) return socket;

  closeSocket();
  tokenInUse = token;
  socket = io(API_URL, { auth: { token } });
  return socket;
}

// useSocketEvents({ 'message:new': (data) => ... })
// Calls your function whenever the server pushes that event. Stops when the page closes.
export function useSocketEvents(handlers) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers; // always call the newest version of each function
  });

  useEffect(() => {
    const s = getSocket();
    if (!s) return undefined;

    const subscriptions = Object.keys(latest.current).map((name) => {
      const listener = (...args) => latest.current[name]?.(...args);
      s.on(name, listener);
      return [name, listener];
    });
    return () => subscriptions.forEach(([name, listener]) => s.off(name, listener));
  }, []);
}

// true while the socket is connected, so a page knows whether it has to look for news itself
export function useSocketConnected() {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const s = getSocket();
    if (!s) return undefined;

    const up = () => setConnected(true);
    const down = () => setConnected(false);
    s.on('connect', up);
    s.on('disconnect', down);
    s.on('connect_error', down);
    setConnected(Boolean(s.connected));

    return () => {
      s.off('connect', up);
      s.off('disconnect', down);
      s.off('connect_error', down);
    };
  }, []);

  return connected;
}