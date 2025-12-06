export interface StreamConfig {
  video: boolean;
  audio: boolean;
  screen: boolean;
}

export interface StreamStats {
  startTime: Date | null;
  chunksCount: number;
  isStreaming: boolean;
}

export interface WebSocketMessage {
  type: 'connected' | 'session_started' | 'chunk_received' | 'processing_started' | 'stream_ready' | 'error';
  sessionId?: string;
  chunkIndex?: number;
  message?: string;
  playlistUrl?: string;
}
