export interface StreamSession {
  id: string;
  startTime: Date;
  chunks: number;
  isActive: boolean;
  ffmpegProcess?: any;
}

export interface ChunkData {
  sessionId: string;
  chunkIndex: number;
  data: ArrayBuffer;
  timestamp: number;
}

export interface WebSocketMessage {
  type: 'start' | 'chunk' | 'stop';
  sessionId?: string;
  chunkIndex?: number;
  data?: any;
  timestamp?: number;
}
