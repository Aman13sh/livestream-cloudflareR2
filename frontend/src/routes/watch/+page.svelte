<script lang="ts">
  import { page } from '$app/stores';
  import VideoPlayer from '$lib/components/VideoPlayer.svelte';

  $: sessionId = $page.url.searchParams.get('session');
  $: playlistUrl = sessionId ? `/stream/${sessionId}/playlist.m3u8` : '';
</script>

<div class="container">
  <h1>Watch Live Stream</h1>

  {#if playlistUrl}
    <VideoPlayer {playlistUrl} />
  {:else}
    <div class="no-stream">
      <p>No stream selected. Please provide a session ID in the URL.</p>
      <p class="example">Example: /watch?session=your-session-id</p>
      <a href="/" class="btn-back">Go Back to Recorder</a>
    </div>
  {/if}
</div>

<style>
  .container {
    min-height: 100vh;
    padding: 2rem;
  }

  h1 {
    text-align: center;
    color: #333;
    margin-bottom: 2rem;
  }

  .no-stream {
    max-width: 600px;
    margin: 4rem auto;
    padding: 2rem;
    background: #f5f5f5;
    border-radius: 8px;
    text-align: center;
  }

  .no-stream p {
    margin-bottom: 1rem;
    color: #666;
  }

  .example {
    font-family: monospace;
    background: #e0e0e0;
    padding: 0.5rem;
    border-radius: 4px;
  }

  .btn-back {
    display: inline-block;
    margin-top: 1rem;
    padding: 0.75rem 1.5rem;
    background: #2196f3;
    color: white;
    text-decoration: none;
    border-radius: 4px;
    font-weight: bold;
    transition: background 0.3s;
  }

  .btn-back:hover {
    background: #1976d2;
  }
</style>
