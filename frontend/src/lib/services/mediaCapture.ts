import type { StreamConfig } from '../types';

export class MediaCaptureService {
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private onChunkCallback: ((chunk: Blob, index: number) => void) | null = null;
  private chunkIndex = 0;

  async startCapture(config: StreamConfig): Promise<MediaStream> {
    try {
      let stream: MediaStream;

      if (config.screen) {
        // Capture screen with audio
        console.log('🎥 Requesting screen capture...');
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 30 },
          },
          audio: config.audio,
        } as any);

        // Validate video track
        const videoTrack = screenStream.getVideoTracks()[0];
        if (!videoTrack) {
          throw new Error('No video track found in screen capture');
        }

        console.log('✅ Screen capture started:', {
          label: videoTrack.label,
          enabled: videoTrack.enabled,
          muted: videoTrack.muted,
          readyState: videoTrack.readyState,
          settings: videoTrack.getSettings(),
        });

        // If we need additional audio from microphone
        if (config.audio) {
          try {
            const audioStream = await navigator.mediaDevices.getUserMedia({
              audio: true,
            });

            // Combine screen video with microphone audio
            const videoTrack = screenStream.getVideoTracks()[0];
            const audioTracks = [
              ...screenStream.getAudioTracks(),
              ...audioStream.getAudioTracks(),
            ];

            stream = new MediaStream([videoTrack, ...audioTracks]);
          } catch (error) {
            console.warn('Could not access microphone, using screen audio only:', error);
            stream = screenStream;
          }
        } else {
          stream = screenStream;
        }
      } else {
        // Capture webcam and/or microphone
        stream = await navigator.mediaDevices.getUserMedia({
          video: config.video
            ? {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                frameRate: { ideal: 30 },
              }
            : false,
          audio: config.audio,
        });
      }

      this.mediaStream = stream;
      return stream;
    } catch (error) {
      console.error('Error capturing media:', error);
      throw error;
    }
  }

  startRecording(onChunk: (chunk: Blob, index: number) => void): void {
    if (!this.mediaStream) {
      throw new Error('No media stream available. Call startCapture first.');
    }

    this.onChunkCallback = onChunk;
    this.chunkIndex = 0;
    this.chunks = [];

    // Create MediaRecorder with WebM format
    const options = {
      mimeType: 'video/webm;codecs=vp8,opus',
      videoBitsPerSecond: 2500000, // 2.5 Mbps
    };

    // Fallback MIME types
    if (!MediaRecorder.isTypeSupported(options.mimeType)) {
      if (MediaRecorder.isTypeSupported('video/webm')) {
        options.mimeType = 'video/webm';
      } else if (MediaRecorder.isTypeSupported('video/mp4')) {
        options.mimeType = 'video/mp4';
      }
    }

    this.mediaRecorder = new MediaRecorder(this.mediaStream, options);

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.chunks.push(event.data);
        if (this.onChunkCallback) {
          this.onChunkCallback(event.data, this.chunkIndex++);
        }
      }
    };

    this.mediaRecorder.onerror = (event) => {
      console.error('MediaRecorder error:', event);
    };

    // Record in chunks every 1 second
    this.mediaRecorder.start(1000);
  }

  stopRecording(): Blob {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }

    // Return complete recording
    const blob = new Blob(this.chunks, { type: 'video/webm' });
    this.chunks = [];
    return blob;
  }

  stopCapture(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    this.chunks = [];
    this.chunkIndex = 0;
  }

  getMediaStream(): MediaStream | null {
    return this.mediaStream;
  }

  isRecording(): boolean {
    return this.mediaRecorder?.state === 'recording';
  }
}

export const mediaCaptureService = new MediaCaptureService();
