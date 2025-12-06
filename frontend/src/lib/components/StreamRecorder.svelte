<script lang="ts">
  import { onDestroy } from 'svelte';
  import { mediaCaptureService } from '../services/mediaCapture';
  import { streamingService } from '../services/streamingService';
  import type { StreamConfig, StreamStats } from '../types';

  const WS_URL = 'ws://localhost:3000/ws/stream';

  let previewVideo: HTMLVideoElement;
  let isConnected = false;
  let previewWarning = '';
  let stats: StreamStats = {
    startTime: null,
    chunksCount: 0,
    isStreaming: false,
  };

  let config: StreamConfig = {
    video: true,
    audio: true,
    screen: false,
  };

  let statusMessage = '';
  let playlistUrl = '';
  let sessionId = '';

  // Cloudflare R2 public URL
  const R2_PUBLIC_URL = 'https://pub-9ac4700fd458465db28d30669ce28e18.r2.dev';

  $: r2PlaylistUrl = sessionId ? `${R2_PUBLIC_URL}/streams/${sessionId}/playlist.m3u8` : '';

  async function connectWebSocket() {
    try {
      statusMessage = 'Connecting to server...';
      await streamingService.connect(WS_URL);
      isConnected = true;
      statusMessage = 'Connected to server';

      streamingService.onMessage('ui', (message) => {
        if (message.type === 'session_started') {
          // Show live stream URL immediately when session starts!
          playlistUrl = message.playlistUrl || '';
          statusMessage = message.message || '🔴 LIVE - Streaming now!';
        } else if (message.type === 'chunk_received') {
          stats.chunksCount++;
        } else if (message.type === 'processing_started') {
          statusMessage = 'Processing video...';
        } else if (message.type === 'stream_ready') {
          statusMessage = message.message || 'Stream ready!';
        } else if (message.type === 'error') {
          statusMessage = `Error: ${message.message}`;
        }
      });
    } catch (error) {
      statusMessage = `Connection failed: ${error}`;
      console.error('Failed to connect:', error);
    }
  }

  async function startStreaming() {
    try {
      if (!isConnected) {
        await connectWebSocket();
      }

      previewWarning = '';
      statusMessage = 'Starting capture...';
      const stream = await mediaCaptureService.startCapture(config);

      if (previewVideo) {
        previewVideo.srcObject = stream;

        // Log video track info
        const videoTracks = stream.getVideoTracks();
        if (videoTracks.length > 0) {
          const track = videoTracks[0];
          const settings = track.getSettings();
          console.log('📹 Video Track Info:', {
            label: track.label,
            enabled: track.enabled,
            muted: track.muted,
            readyState: track.readyState,
            settings: settings
          });

          // Check if we're getting actual video
          if (settings.width && settings.height) {
            console.log(`✅ Video resolution: ${settings.width}x${settings.height}`);
          } else {
            console.warn('⚠️ No video resolution detected - might be black screen!');
            previewWarning = '⚠️ WARNING: No video resolution detected! You may have selected a blank window.';
          }
        }

        // Check after a moment if preview is showing content
        setTimeout(() => {
          if (config.screen && previewVideo && stats.isStreaming) {
            previewWarning = '⚠️ Check the preview above! If you see a BLACK SCREEN, stop and restart, then select the correct window/screen.';
          }
        }, 2000);
      }

      statusMessage = 'Starting session...';
      sessionId = await streamingService.startSession();
      console.log('Session started:', sessionId);

      statusMessage = 'Recording started';
      stats.startTime = new Date();
      stats.chunksCount = 0;
      stats.isStreaming = true;

      mediaCaptureService.startRecording(async (chunk, index) => {
        try {
          // Log chunk info to verify we're getting data
          console.log(`📦 Chunk ${index}: ${(chunk.size / 1024).toFixed(2)} KB`);

          if (chunk.size === 0) {
            console.error('⚠️ Empty chunk received! Screen capture may not be working.');
            previewWarning = '⚠️ CRITICAL: Empty video chunks! Your screen is not being captured. Stop and select the correct window!';
          } else if (chunk.size < 1000) {
            console.warn(`⚠️ Very small chunk ${index}: ${chunk.size} bytes - possible black screen`);
          }

          await streamingService.sendChunk(chunk, index);
        } catch (error) {
          console.error('Failed to send chunk:', error);
          statusMessage = `Error sending chunk: ${error}`;
        }
      });
    } catch (error) {
      statusMessage = `Failed to start: ${error}`;
      console.error('Failed to start streaming:', error);
    }
  }

  async function stopStreaming() {
    try {
      statusMessage = 'Stopping recording...';
      previewWarning = '';
      mediaCaptureService.stopRecording();
      mediaCaptureService.stopCapture();

      stats.isStreaming = false;

      statusMessage = 'Finalizing stream...';
      const url = await streamingService.stopSession();
      playlistUrl = url;
      statusMessage = 'Stream processing complete!';

      if (previewVideo) {
        previewVideo.srcObject = null;
      }
    } catch (error) {
      statusMessage = `Failed to stop: ${error}`;
      console.error('Failed to stop streaming:', error);
    }
  }

  onDestroy(() => {
    if (stats.isStreaming) {
      mediaCaptureService.stopCapture();
    }
    streamingService.disconnect();
  });
</script>

<div class="recorder">
  <h2>Live Stream Recorder</h2>

  {#if config.screen}
    <div class="instructions">
      <h3>📺 Screen Sharing Instructions</h3>
      <ul>
        <li><strong>Step 1:</strong> When prompted, select "Entire Screen" or a specific window</li>
        <li><strong>Step 2:</strong> Make sure the window/screen is NOT minimized</li>
        <li><strong>Step 3:</strong> Check the preview below - it should show your screen content</li>
        <li><strong>If preview is BLACK:</strong> Stop and restart, then select the correct window</li>
      </ul>
    </div>
  {/if}

  <div class="config">
    <h3>Stream Configuration</h3>
    <label>
      <input type="checkbox" bind:checked={config.screen} disabled={stats.isStreaming} />
      Screen Capture
    </label>
    <label>
      <input type="checkbox" bind:checked={config.video} disabled={stats.isStreaming || config.screen} />
      Video (Webcam)
    </label>
    <label>
      <input type="checkbox" bind:checked={config.audio} disabled={stats.isStreaming} />
      Audio
    </label>
  </div>

  <div class="preview">
    <video bind:this={previewVideo} autoplay muted playsinline></video>
    {#if previewWarning}
      <div class="preview-warning">
        {previewWarning}
      </div>
    {/if}
  </div>

  <div class="controls">
    {#if !stats.isStreaming}
      <button on:click={startStreaming} class="btn-start">Start Streaming</button>
    {:else}
      <button on:click={stopStreaming} class="btn-stop">Stop Streaming</button>
    {/if}
  </div>

  <div class="stats">
    <p><strong>Status:</strong> {statusMessage}</p>
    {#if sessionId}
      <p><strong>Session ID:</strong> {sessionId}</p>
    {/if}
    {#if stats.isStreaming}
      <p><strong>🔴 LIVE:</strong> Streaming in progress</p>
      <p><strong>Chunks sent:</strong> {stats.chunksCount}</p>
      {#if stats.startTime}
        <p><strong>Started:</strong> {stats.startTime.toLocaleTimeString()}</p>
      {/if}
    {/if}
    {#if playlistUrl && stats.isStreaming}
      <div class="live-url">
        <p><strong>🎥 VIEWERS CAN WATCH NOW:</strong></p>
        <a href="/watch?session={sessionId}" target="_blank" class="watch-live-btn">
          Watch Live Stream (Local)
        </a>
        <p class="share-text">Share this link with viewers!</p>

        <div class="r2-url-section">
          <p><strong>🌐 Direct Cloudflare R2 URL (No CORS Issues):</strong></p>
          <input
            type="text"
            readonly
            value={r2PlaylistUrl}
            class="r2-url-input"
            on:click={(e) => (e.target as HTMLInputElement)?.select()}
          />
          <button
            class="copy-btn"
            on:click={() => {
              navigator.clipboard.writeText(r2PlaylistUrl);
              statusMessage = '✅ R2 URL copied to clipboard!';
            }}
          >
            Copy R2 URL
          </button>
        </div>
      </div>
    {/if}
    {#if playlistUrl && !stats.isStreaming}
      <div class="recording-url">
        <p class="playlist-url">
          <strong>📹 Recording Available:</strong>
          <a href="/watch?session={sessionId}" target="_blank">Watch Recording (Local)</a>
        </p>

        <div class="r2-url-section">
          <p><strong>🌐 Direct Cloudflare R2 URL:</strong></p>
          <input
            type="text"
            readonly
            value={r2PlaylistUrl}
            class="r2-url-input"
            on:click={(e) => (e.target as HTMLInputElement)?.select()}
          />
          <button
            class="copy-btn"
            on:click={() => {
              navigator.clipboard.writeText(r2PlaylistUrl);
              statusMessage = '✅ R2 URL copied to clipboard!';
            }}
          >
            Copy R2 URL
          </button>
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .recorder {
    max-width: 900px;
    margin: 0 auto;
    padding: 2rem;
  }

  h2 {
    margin-bottom: 1.5rem;
    color: #333;
  }

  .instructions {
    margin-bottom: 1.5rem;
    padding: 1.5rem;
    background: #fff3cd;
    border: 2px solid #ffc107;
    border-radius: 8px;
  }

  .instructions h3 {
    margin-top: 0;
    margin-bottom: 1rem;
    color: #856404;
    font-size: 1.1rem;
  }

  .instructions ul {
    margin: 0;
    padding-left: 1.5rem;
    color: #856404;
  }

  .instructions li {
    margin-bottom: 0.5rem;
    line-height: 1.5;
  }

  .config {
    margin-bottom: 1.5rem;
    padding: 1rem;
    background: #f5f5f5;
    border-radius: 8px;
  }

  .config h3 {
    margin-top: 0;
    margin-bottom: 1rem;
    font-size: 1rem;
    color: #666;
  }

  .config label {
    display: block;
    margin-bottom: 0.5rem;
    cursor: pointer;
  }

  .config input[type='checkbox'] {
    margin-right: 0.5rem;
  }

  .preview {
    margin-bottom: 1.5rem;
    background: #000;
    border-radius: 8px;
    overflow: hidden;
    position: relative;
  }

  .preview video {
    width: 100%;
    height: auto;
    display: block;
  }

  .preview-warning {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 1rem;
    background: rgba(255, 193, 7, 0.95);
    color: #856404;
    font-weight: bold;
    text-align: center;
    border-top: 2px solid #ffc107;
  }

  .controls {
    margin-bottom: 1.5rem;
    text-align: center;
  }

  button {
    padding: 1rem 2rem;
    font-size: 1rem;
    font-weight: bold;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s;
  }

  .btn-start {
    background: #4caf50;
    color: white;
  }

  .btn-start:hover {
    background: #45a049;
  }

  .btn-stop {
    background: #f44336;
    color: white;
  }

  .btn-stop:hover {
    background: #da190b;
  }

  .stats {
    padding: 1rem;
    background: #f9f9f9;
    border-radius: 8px;
    border: 1px solid #e0e0e0;
  }

  .stats p {
    margin: 0.5rem 0;
    font-size: 0.9rem;
  }

  .playlist-url {
    margin-top: 1rem;
    padding-top: 1rem;
    border-top: 1px solid #e0e0e0;
  }

  .playlist-url a {
    color: #2196f3;
    text-decoration: none;
    font-weight: bold;
  }

  .playlist-url a:hover {
    text-decoration: underline;
  }

  .live-url {
    margin-top: 1rem;
    padding: 1.5rem;
    background: #e3f2fd;
    border: 2px solid #2196f3;
    border-radius: 8px;
    text-align: center;
  }

  .live-url p {
    margin: 0.5rem 0;
    color: #1976d2;
    font-weight: bold;
  }

  .watch-live-btn {
    display: inline-block;
    margin: 1rem 0;
    padding: 1rem 2rem;
    background: #f44336;
    color: white;
    text-decoration: none;
    border-radius: 4px;
    font-weight: bold;
    font-size: 1.1rem;
    transition: background 0.3s;
  }

  .watch-live-btn:hover {
    background: #d32f2f;
  }

  .share-text {
    font-size: 0.85rem;
    color: #666;
    font-weight: normal;
  }

  .r2-url-section {
    margin-top: 1rem;
    padding: 1rem;
    background: #fff;
    border-radius: 4px;
  }

  .r2-url-section p {
    margin-bottom: 0.5rem;
    font-size: 0.9rem;
    color: #333;
  }

  .r2-url-input {
    width: 100%;
    padding: 0.75rem;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-family: monospace;
    font-size: 0.85rem;
    background: #f9f9f9;
    margin-bottom: 0.5rem;
    cursor: pointer;
  }

  .r2-url-input:focus {
    outline: none;
    border-color: #2196f3;
    background: #fff;
  }

  .copy-btn {
    width: 100%;
    padding: 0.75rem;
    background: #2196f3;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-weight: bold;
    transition: background 0.3s;
  }

  .copy-btn:hover {
    background: #1976d2;
  }

  .recording-url {
    margin-top: 1rem;
    padding: 1rem;
    background: #f5f5f5;
    border-radius: 8px;
  }
</style>
