import { ref, onUnmounted } from 'vue';
import { io, type Socket } from 'socket.io-client';

export function useSocket() {
  const socket = ref<Socket | null>(null);
  const isConnected = ref(false);
  const connectionError = ref<string | null>(null);
  const reconnectAttempts = ref(0);
  const maxReconnectAttempts = 5;

  const SOCKET_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000/realtime';

  function connect(token: string) {
    if (socket.value?.connected) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      socket.value = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 10000,
      });

      socket.value.on('connect', () => {
        isConnected.value = true;
        connectionError.value = null;
        reconnectAttempts.value = 0;
        console.log('WebSocket connected');
        resolve();
      });

      socket.value.on('disconnect', (reason) => {
        isConnected.value = false;
        console.log('WebSocket disconnected:', reason);
      });

      socket.value.on('connect_error', (err) => {
        connectionError.value = err.message;
        reconnectAttempts.value++;
        console.error('WebSocket connection error:', err.message);
        
        if (reconnectAttempts.value >= maxReconnectAttempts) {
          reject(new Error('Max reconnection attempts reached'));
        }
      });

      socket.value.on('reconnect_attempt', (attempt) => {
        reconnectAttempts.value = attempt;
        console.log(`Reconnection attempt ${attempt}`);
      });

      socket.value.on('reconnect', () => {
        console.log('WebSocket reconnected');
        reconnectAttempts.value = 0;
      });
    });
  }

  function disconnect() {
    if (socket.value) {
      socket.value.disconnect();
      socket.value = null;
      isConnected.value = false;
    }
  }

  function on<T = any>(event: string, callback: (data: T) => void) {
    socket.value?.on(event, (data: T) => {
      console.log('[Socket] <-', event, data);
      callback(data);
    });
  }

  function off(event: string, callback?: (data: any) => void) {
    socket.value?.off(event, callback);
  }

  function emit(event: string, data: any) {
    console.log('[Socket] ->', event, data);
    socket.value?.emit(event, data);
  }

  function joinLine(lineId: string) {
    emit('join-line', { lineId });
  }

  function leaveLine(lineId: string) {
    emit('leave-line', { lineId });
  }

  function joinVehicle(vehicleId: string) {
    emit('join-vehicle', { vehicleId });
  }

  function leaveVehicle(vehicleId: string) {
    emit('leave-vehicle', { vehicleId });
  }

  function joinSession(sessionId: string) {
    emit('join-session', { sessionId });
  }

  function leaveSession(sessionId: string) {
    emit('leave-session', { sessionId });
  }

  // Cleanup on unmount
  onUnmounted(() => {
    disconnect();
  });

  return {
    socket,
    isConnected,
    connectionError,
    reconnectAttempts,
    connect,
    disconnect,
    on,
    off,
    emit,
    joinLine,
    leaveLine,
    joinVehicle,
    leaveVehicle,
    joinSession,
    leaveSession,
  };
}