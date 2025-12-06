import fs from 'fs';
import path from 'path';
import { config } from '../config/env.js';
import { StreamSession } from '../types/index.js';

class StreamManager {
  private sessions: Map<string, StreamSession> = new Map();

  createSession(sessionId: string): StreamSession {
    const session: StreamSession = {
      id: sessionId,
      startTime: new Date(),
      chunks: 0,
      isActive: true,
    };

    this.sessions.set(sessionId, session);

    // Create session directory
    const sessionDir = path.join(config.upload.chunkDir, sessionId);
    if (!fs.existsSync(sessionDir)) {
      fs.mkdirSync(sessionDir, { recursive: true });
    }

    console.log(`Created stream session: ${sessionId}`);
    return session;
  }

  getSession(sessionId: string): StreamSession | undefined {
    return this.sessions.get(sessionId);
  }

  async saveChunk(sessionId: string, chunkIndex: number, data: any): Promise<string> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    const chunkDir = path.join(config.upload.chunkDir, sessionId);
    const chunkPath = path.join(chunkDir, `chunk_${String(chunkIndex).padStart(6, '0')}.webm`);

    // Convert data to Buffer
    let buffer: Buffer;

    if (data instanceof ArrayBuffer) {
      // Direct ArrayBuffer
      buffer = Buffer.from(data);
    } else if (ArrayBuffer.isView(data)) {
      // TypedArray or DataView
      buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    } else if (typeof data === 'object' && data !== null) {
      // Serialized ArrayBuffer (comes as object with numeric keys)
      const values = Object.values(data) as number[];
      buffer = Buffer.from(values);
    } else if (typeof data === 'string') {
      // Base64 string
      buffer = Buffer.from(data, 'base64');
    } else {
      throw new Error('Invalid data format for chunk');
    }

    // Save chunk to disk
    fs.writeFileSync(chunkPath, buffer);

    session.chunks++;
    console.log(`Saved chunk ${chunkIndex} for session ${sessionId} (${buffer.length} bytes)`);

    return chunkPath;
  }

  async endSession(sessionId: string): Promise<string[]> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    session.isActive = false;

    // Get all chunk files
    const chunkDir = path.join(config.upload.chunkDir, sessionId);
    const files = fs.readdirSync(chunkDir)
      .filter(f => f.endsWith('.webm'))
      .sort()
      .map(f => path.join(chunkDir, f));

    console.log(`Ended stream session: ${sessionId}, total chunks: ${session.chunks}`);

    return files;
  }

  deleteSession(sessionId: string): void {
    this.sessions.delete(sessionId);
    console.log(`Deleted session: ${sessionId}`);
  }

  getAllSessions(): StreamSession[] {
    return Array.from(this.sessions.values());
  }

  getActiveSessionsCount(): number {
    return Array.from(this.sessions.values()).filter(s => s.isActive).length;
  }
}

export const streamManager = new StreamManager();
