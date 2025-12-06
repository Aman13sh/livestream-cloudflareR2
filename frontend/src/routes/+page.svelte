<script lang="ts">
  import StreamRecorder from '$lib/components/StreamRecorder.svelte';
</script>

<div class="container">
  <h1>Live Stream Application</h1>
  <p class="subtitle">Capture and stream your screen or webcam in real-time</p>

  <StreamRecorder />
</div>

<style>
  .container {
    min-height: 100vh;
    padding: 2rem;
  }

  h1 {
    text-align: center;
    color: #333;
    margin-bottom: 0.5rem;
  }

  .subtitle {
    text-align: center;
    color: #666;
    margin-bottom: 2rem;
  }
</style>
