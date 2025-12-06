import { Elysia, t } from 'elysia';
import { cors } from '@elysiajs/cors';
import { config } from './config/env.js';
import { streamManager } from './utils/streamManager.js';
import { liveStreamService } from './services/liveStreamService.js';
import { WebSocketMessage } from './types/index.js';
import fs from 'fs';
import path from 'path';

// Create upload directories
if (!fs.existsSync(config.upload.chunkDir)) {
  fs.mkdirSync(config.upload.chunkDir, { recursive: true });
}
if (!fs.existsSync(config.upload.outputDir)) {
  fs.mkdirSync(config.upload.outputDir, { recursive: true });
}

const app = new Elysia()
  .use(cors({
    origin: config.cors.origin,
    credentials: true,
  }))
  .get('/', () => ({
    message: 'Live Streaming Server',
    activeSessions: streamManager.getActiveSessionsCount(),
    timestamp: new Date().toISOString(),
  }))
  .get('/health', () => ({
    status: 'ok',
    activeSessions: streamManager.getActiveSessionsCount(),
    activeFFmpegSessions: ffmpegService.getActiveSessionsCount(),
  }))
  .get('/sessions', () => ({
    sessions: streamManager.getAllSessions(),
  }))
  .get('/stream/:sessionId/playlist.m3u8', async ({ params: { sessionId } }) => {
    try {
      // Try R2 first if configured
      if (config.r2.publicUrl) {
        const playlistKey = `streams/${sessionId}/playlist.m3u8`;
        const publicUrl = `${config.r2.publicUrl}/${playlistKey}`;

        console.log(`Serving playlist from R2: ${publicUrl}`);
        return Response.redirect(publicUrl, 302);
      }

      // Fallback to local filesystem
      const localPlaylistPath = path.join(config.upload.outputDir, sessionId, 'playlist.m3u8');

      if (fs.existsSync(localPlaylistPath)) {
        console.log(`Serving playlist from local filesystem: ${localPlaylistPath}`);
        const content = fs.readFileSync(localPlaylistPath, 'utf-8');
        return new Response(content, {
          headers: {
            'Content-Type': 'application/vnd.apple.mpegurl',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      return new Response('Stream not found', { status: 404 });
    } catch (error) {
      console.error('Error fetching playlist:', error);
      return new Response('Error fetching stream', { status: 500 });
    }
  })
  .get('/stream/:sessionId/:segment', async ({ params: { sessionId, segment } }) => {
    try {
      // Try R2 first if configured
      if (config.r2.publicUrl) {
        const segmentKey = `streams/${sessionId}/${segment}`;
        const publicUrl = `${config.r2.publicUrl}/${segmentKey}`;

        console.log(`Serving segment from R2: ${publicUrl}`);
        return Response.redirect(publicUrl, 302);
      }

      // Fallback to local filesystem
      const localSegmentPath = path.join(config.upload.outputDir, sessionId, segment);

      if (fs.existsSync(localSegmentPath)) {
        console.log(`Serving segment from local filesystem: ${localSegmentPath}`);
        const content = fs.readFileSync(localSegmentPath);
        return new Response(content, {
          headers: {
            'Content-Type': 'video/mp2t',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      return new Response('Segment not found', { status: 404 });
    } catch (error) {
      console.error('Error fetching segment:', error);
      return new Response('Error fetching segment', { status: 500 });
    }
  })
  .ws('/ws/stream', {
    open(ws) {
      console.log('WebSocket connection opened');
      ws.send(JSON.stringify({
        type: 'connected',
        message: 'Connected to streaming server',
      }));
    },

    async message(ws, message) {
      try {
        // Parse JSON message
        const msg = typeof message === 'string' ? JSON.parse(message) : message;

        switch (msg.type) {
          case 'start':
            if (!msg.sessionId) {
              ws.send(JSON.stringify({
                type: 'error',
                message: 'Session ID is required',
              }));
              return;
            }

            // Create both regular session (for chunks) and live session (for HLS)
            streamManager.createSession(msg.sessionId);
            liveStreamService.createLiveSession(msg.sessionId);

            ws.send(JSON.stringify({
              type: 'session_started',
              sessionId: msg.sessionId,
              message: '🔴 Live stream started - viewers can watch in real-time!',
              playlistUrl: `/stream/${msg.sessionId}/playlist.m3u8`,
            }));
            break;

          case 'chunk':
            if (!msg.sessionId || msg.chunkIndex === undefined || !msg.data) {
              ws.send(JSON.stringify({
                type: 'error',
                message: 'Invalid chunk data',
              }));
              return;
            }

            try {
              // Ensure session exists (handle race condition)
              if (!streamManager.getSession(msg.sessionId)) {
                console.log(`⚠️  Session ${msg.sessionId} not found, creating it now...`);
                streamManager.createSession(msg.sessionId);
                liveStreamService.createLiveSession(msg.sessionId);
              }

              // Save chunk to disk
              const chunkPath = await streamManager.saveChunk(
                msg.sessionId,
                msg.chunkIndex,
                msg.data
              );

              // Process chunk LIVE - convert to HLS segment and upload to R2 immediately
              await liveStreamService.processChunkLive(msg.sessionId, chunkPath, msg.chunkIndex);

              ws.send(JSON.stringify({
                type: 'chunk_received',
                sessionId: msg.sessionId,
                chunkIndex: msg.chunkIndex,
              }));
            } catch (error) {
              console.error('Error processing live chunk:', error);
              // Don't fail the whole stream for one chunk error
            }
            break;

          case 'stop':
            if (!msg.sessionId) {
              ws.send(JSON.stringify({
                type: 'error',
                message: 'Session ID is required',
              }));
              return;
            }

            try {
              // End live session - marks playlist as complete with EXT-X-ENDLIST
              await liveStreamService.endLiveSession(msg.sessionId);

              // Clean up regular session
              await streamManager.endSession(msg.sessionId);
              streamManager.deleteSession(msg.sessionId);
              liveStreamService.deleteSession(msg.sessionId);

              ws.send(JSON.stringify({
                type: 'stream_ready',
                sessionId: msg.sessionId,
                playlistUrl: `/stream/${msg.sessionId}/playlist.m3u8`,
                message: '✅ Live stream ended - Recording available for replay!',
              }));

              console.log(`🛑 Stream ended: ${msg.sessionId}`);
            } catch (error) {
              console.error('Error ending stream:', error);
              ws.send(JSON.stringify({
                type: 'error',
                message: 'Error ending stream',
              }));
            }
            break;

          default:
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Unknown message type',
            }));
        }
      } catch (error) {
        console.error('WebSocket error:', error);
        ws.send(JSON.stringify({
          type: 'error',
          message: error instanceof Error ? error.message : 'Unknown error occurred',
        }));
      }
    },

    close() {
      console.log('WebSocket connection closed');
    },
  })
  .listen(config.port);

console.log(
  `🦊 Live Streaming Server is running at ${app.server?.hostname}:${app.server?.port}`
);
console.log(`📁 Chunks directory: ${config.upload.chunkDir}`);
console.log(`📹 Output directory: ${config.upload.outputDir}`);
console.log(`🌐 CORS origin: ${config.cors.origin}`);
