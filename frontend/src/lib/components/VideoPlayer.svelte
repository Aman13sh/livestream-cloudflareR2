<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import Hls from 'hls.js';

  export let playlistUrl: string;

  const SERVER_URL = 'http://localhost:3000';

  let videoElement: HTMLVideoElement;
  let hls: Hls | null = null;
  let isPlaying = false;
  let error = '';

  onMount(() => {
    if (playlistUrl) {
      loadStream();
    }
  });

  function loadStream() {
    if (!videoElement) {
      error = 'Video element not ready';
      return;
    }

    const fullUrl = playlistUrl.startsWith('http')
      ? playlistUrl
      : `${SERVER_URL}${playlistUrl}`;

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false, // Disable for DVR, we want full buffering
        backBufferLength: 90, // Keep 90s of back buffer for seeking
        maxBufferLength: 600, // Buffer up to 10 minutes
        maxMaxBufferLength: 600,
        liveSyncDuration: 3, // Stay 3 segments behind live edge
        liveMaxLatencyDuration: 10, // Max 10s behind live
        liveDurationInfinity: true, // Allow infinite duration for live streams
        manifestLoadingTimeOut: 10000,
        manifestLoadingMaxRetry: 5,
        manifestLoadingRetryDelay: 1000,
      });

      hls.loadSource(fullUrl);
      hls.attachMedia(videoElement);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        console.log('Manifest parsed, ready to play');
        error = '';
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        console.error('HLS error:', data);
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              error = 'Network error occurred';
              hls?.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              error = 'Media error occurred';
              hls?.recoverMediaError();
              break;
            default:
              error = 'Fatal error occurred';
              hls?.destroy();
              break;
          }
        }
      });
    } else if (videoElement.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS support (Safari)
      videoElement.src = fullUrl;
    } else {
      error = 'HLS is not supported in this browser';
    }
  }

  function togglePlay() {
    if (videoElement) {
      if (isPlaying) {
        videoElement.pause();
      } else {
        videoElement.play();
      }
    }
  }

  function handlePlayStateChange() {
    isPlaying = !videoElement.paused;
  }

  onDestroy(() => {
    if (hls) {
      hls.destroy();
    }
  });
</script>

<div class="player">
  <div class="video-container">
    <video
      bind:this={videoElement}
      controls
      on:play={handlePlayStateChange}
      on:pause={handlePlayStateChange}
    ></video>
  </div>

  {#if error}
    <div class="error">
      <p>{error}</p>
      <button on:click={loadStream}>Retry</button>
    </div>
  {/if}

  <div class="info">
    <p><strong>Stream URL:</strong> {playlistUrl}</p>
  </div>
</div>

<style>
  .player {
    max-width: 1200px;
    margin: 0 auto;
    padding: 2rem;
  }

  .video-container {
    background: #000;
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 1rem;
  }

  video {
    width: 100%;
    height: auto;
    display: block;
  }

  .error {
    padding: 1rem;
    background: #ffebee;
    border: 1px solid #f44336;
    border-radius: 8px;
    margin-bottom: 1rem;
    text-align: center;
  }

  .error p {
    color: #c62828;
    margin: 0 0 1rem 0;
  }

  .error button {
    padding: 0.5rem 1rem;
    background: #f44336;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }

  .error button:hover {
    background: #da190b;
  }

  .info {
    padding: 1rem;
    background: #f5f5f5;
    border-radius: 8px;
    font-size: 0.9rem;
  }

  .info p {
    margin: 0;
    word-break: break-all;
  }
</style>
