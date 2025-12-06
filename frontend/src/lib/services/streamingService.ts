import type { WebSocketMessage } from '../types';

export class StreamingService {
  private ws: WebSocket | null = null;
  private sessionId: string | null = null;
  private messageHandlers: Map<string, (message: WebSocketMessage) => void> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(url);

        this.ws.onopen = () => {
          console.log('WebSocket connected');
          this.reconnectAttempts = 0;
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message: WebSocketMessage = JSON.parse(event.data);
            console.log('Received message:', message);

            // Call all registered handlers
            this.messageHandlers.forEach((handler) => handler(message));
          } catch (error) {
            console.error('Error parsing message:', error);
          }
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          reject(error);
        };

        this.ws.onclose = () => {
          console.log('WebSocket closed');
          this.attemptReconnect(url);
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  private attemptReconnect(url: string): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

      setTimeout(() => {
        this.connect(url).catch((error) => {
          console.error('Reconnection failed:', error);
        });
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  onMessage(id: string, handler: (message: WebSocketMessage) => void): void {
    this.messageHandlers.set(id, handler);
  }

  offMessage(id: string): void {
    this.messageHandlers.delete(id);
  }

  async startSession(): Promise<string> {
    return new Promise((resolve, reject) => {
      this.sessionId = this.generateSessionId();

      const handler = (message: WebSocketMessage) => {
        if (message.type === 'session_started' && message.sessionId === this.sessionId) {
          this.offMessage('session_start');
          resolve(this.sessionId!);
        } else if (message.type === 'error') {
          this.offMessage('session_start');
          reject(new Error(message.message || 'Failed to start session'));
        }
      };

      this.onMessage('session_start', handler);

      this.send({
        type: 'start',
        sessionId: this.sessionId,
        timestamp: Date.now(),
      });

      // Timeout after 5 seconds
      setTimeout(() => {
        this.offMessage('session_start');
        reject(new Error('Session start timeout'));
      }, 5000);
    });
  }

  async sendChunk(chunk: Blob, chunkIndex: number): Promise<void> {
    if (!this.sessionId) {
      throw new Error('No active session');
    }

    try {
      // Convert Blob to ArrayBuffer, then to base64 for JSON transmission
      const arrayBuffer = await chunk.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);

      // Convert to base64 string
      let binary = '';
      const len = uint8Array.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(uint8Array[i]);
      }
      const base64Data = btoa(binary);

      this.send({
        type: 'chunk',
        sessionId: this.sessionId,
        chunkIndex,
        data: base64Data,
        timestamp: Date.now(),
      });
    } catch (error) {
      console.error('Error sending chunk:', error);
      throw error;
    }
  }

  async stopSession(): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.sessionId) {
        reject(new Error('No active session'));
        return;
      }

      const handler = (message: WebSocketMessage) => {
        if (message.type === 'stream_ready' && message.sessionId === this.sessionId) {
          this.offMessage('session_stop');
          resolve(message.playlistUrl || '');
        } else if (message.type === 'error') {
          this.offMessage('session_stop');
          reject(new Error(message.message || 'Failed to stop session'));
        }
      };

      this.onMessage('session_stop', handler);

      this.send({
        type: 'stop',
        sessionId: this.sessionId,
        timestamp: Date.now(),
      });

      // Timeout after 30 seconds (processing takes time)
      setTimeout(() => {
        this.offMessage('session_stop');
        reject(new Error('Session stop timeout'));
      }, 30000);
    });
  }

  private send(data: any): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket is not connected');
    }

    this.ws.send(JSON.stringify(data));
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.sessionId = null;
    this.messageHandlers.clear();
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  getSessionId(): string | null {
    return this.sessionId;
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}

export const streamingService = new StreamingService();
