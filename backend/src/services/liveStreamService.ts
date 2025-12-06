import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import { config } from '../config/env.js';
import { r2Service } from './r2Service.js';

interface LiveSession {
  id: string;
  segmentIndex: number;
  isActive: boolean;
  playlistPath: string;
  outputDir: string;
  segments: string[];
  allChunks: string[];
  lastProcessedChunkCount: number;
  lastProcessTime: number;
  isProcessing: boolean;
  processInterval?: NodeJS.Timeout;
}

class LiveStreamService {
  private sessions: Map<string, LiveSession> = new Map();

  createLiveSession(sessionId: string): LiveSession {
    const outputDir = path.join(config.upload.outputDir, sessionId);

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const playlistPath = path.join(outputDir, 'playlist.m3u8');

    const session: LiveSession = {
      id: sessionId,
      segmentIndex: 0,
      isActive: true,
      playlistPath,
      outputDir,
      segments: [],
      allChunks: [],
      lastProcessedChunkCount: 0,
      lastProcessTime: Date.now(),
      isProcessing: false,
    };

    this.sessions.set(sessionId, session);

    // Create initial empty playlist
    this.createInitialPlaylist(session);

    // Start periodic processing every 10 seconds
    session.processInterval = setInterval(() => {
      this.processAccumulatedChunks(sessionId).catch(err => {
        console.error('Error in periodic processing:', err);
      });
    }, 10000); // Process every 10 seconds

    console.log(`🔴 Created live session: ${sessionId} (processing every 10s)`);
    return session;
  }

  private createInitialPlaylist(session: LiveSession): void {
    const playlist = `#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:4
#EXT-X-MEDIA-SEQUENCE:0
#EXT-X-PLAYLIST-TYPE:EVENT
`;

    fs.writeFileSync(session.playlistPath, playlist);
    console.log(`📝 Created initial playlist: ${session.playlistPath} (EVENT type for live DVR)`);
  }

  async processChunkLive(sessionId: string, chunkPath: string, chunkIndex: number): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    // Just accumulate chunks - processing happens on timer
    session.allChunks.push(chunkPath);
  }

  private async processAccumulatedChunks(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session || !session.isActive) {
      return;
    }

    // Skip if already processing or no new chunks
    if (session.isProcessing || session.allChunks.length === session.lastProcessedChunkCount) {
      return;
    }

    session.isProcessing = true;

    try {
      const totalChunks = session.allChunks.length;
      console.log(`🎬 Processing ${totalChunks} accumulated chunks (${totalChunks - session.lastProcessedChunkCount} new)`);

      // Concatenate ALL chunks into complete WebM file
      const fullVideoPath = path.join(session.outputDir, `stream_full.webm`);
      const writeStream = fs.createWriteStream(fullVideoPath);

      let totalBytes = 0;
      for (const chunk of session.allChunks) {
        const data = fs.readFileSync(chunk);
        totalBytes += data.length;
        writeStream.write(data);
      }
      writeStream.end();

      await new Promise<void>((resolve) => writeStream.on('finish', () => resolve()));

      console.log(`📝 Created full video file: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);

      // Verify the concatenated WebM file is valid
      const testVideoValidity = await new Promise<boolean>((resolve) => {
        ffmpeg.ffprobe(fullVideoPath, (err, metadata) => {
          if (err) {
            console.error('  ⚠️ Concatenated WebM file may be invalid:', err.message);
            resolve(false);
          } else {
            const hasVideo = metadata.streams?.some((s: any) => s.codec_type === 'video');
            const duration = metadata.format?.duration || 0;

            console.log(`  ✅ WebM file valid: ${hasVideo ? 'has video' : 'NO VIDEO'}, duration: ${duration}s`);

            if (!hasVideo || duration < 0.1) {
              console.error('  ❌ WebM file has no video content or zero duration!');
              resolve(false);
            } else {
              resolve(true);
            }
          }
        });
      });

      if (!testVideoValidity) {
        console.error('  ❌ Skipping processing - invalid WebM file');
        session.isProcessing = false;
        return;
      }

      // Convert full video to HLS segments
      const tempOutputDir = path.join(session.outputDir, 'temp_hls');
      if (!fs.existsSync(tempOutputDir)) {
        fs.mkdirSync(tempOutputDir, { recursive: true });
      }

      await this.convertToHLSSegments(fullVideoPath, tempOutputDir);

      // Find new segments (files that don't exist in our segments list yet)
      const allHLSFiles = fs.readdirSync(tempOutputDir).filter(f => f.endsWith('.ts')).sort();
      const newSegments = allHLSFiles.filter(seg => !session.segments.includes(seg));

      console.log(`📦 Found ${newSegments.length} new segments to upload`);

      // Upload new segments to R2
      for (const segmentName of newSegments) {
        const segmentPath = path.join(tempOutputDir, segmentName);
        const finalPath = path.join(session.outputDir, segmentName);

        // Copy to final location
        fs.copyFileSync(segmentPath, finalPath);

        // Upload to R2
        await this.uploadSegmentToR2(sessionId, finalPath, segmentName);

        session.segments.push(segmentName);
      }

      // Update playlist with all segments
      await this.updatePlaylist(session);
      await this.uploadPlaylistToR2(sessionId, session.playlistPath);

      session.lastProcessedChunkCount = totalChunks;
      session.lastProcessTime = Date.now();

      console.log(`✅ Live update complete - ${session.segments.length} total segments available`);
    } catch (error) {
      console.error(`❌ Error processing accumulated chunks:`, error);
    } finally {
      session.isProcessing = false;
    }
  }

  private convertToHLSSegments(inputPath: string, outputDir: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const playlistPath = path.join(outputDir, 'temp_playlist.m3u8');

      // First probe the input to see what we're working with
      ffmpeg.ffprobe(inputPath, (err, metadata) => {
        if (err) {
          console.error('  ⚠️ FFprobe error:', err.message);
        } else if (metadata.format && metadata.streams) {
          console.log('  📊 Input video info:', {
            duration: metadata.format.duration,
            size: metadata.format.size,
            bitrate: metadata.format.bit_rate,
            streams: metadata.streams.length,
            videoStream: metadata.streams.find((s: any) => s.codec_type === 'video')?.codec_name,
            hasVideo: metadata.streams.some((s: any) => s.codec_type === 'video'),
            hasAudio: metadata.streams.some((s: any) => s.codec_type === 'audio'),
          });

          if (!metadata.streams.some((s: any) => s.codec_type === 'video')) {
            console.error('  ❌ NO VIDEO STREAM FOUND in input file!');
          }

          if (metadata.format.duration && metadata.format.duration < 0.1) {
            console.error('  ❌ Video duration is nearly zero! Input may be invalid.');
          }
        }
      });

      ffmpeg(inputPath)
        .inputOptions([
          '-fflags', '+genpts',  // Generate presentation timestamps
          '-avoid_negative_ts', 'make_zero',  // Fix timestamp issues
        ])
        .outputOptions([
          // Re-encode video to fix any corruption from concatenation
          '-c:v', 'libx264',  // Use H.264 instead of copy
          '-preset', 'veryfast',  // Fast encoding
          '-crf', '23',  // Quality (lower = better, 18-28 is good range)
          '-maxrate', '3000k',  // Max bitrate
          '-bufsize', '6000k',  // Buffer size
          '-pix_fmt', 'yuv420p',  // Pixel format for compatibility
          '-g', '48',  // GOP size (keyframe every 48 frames)
          '-sc_threshold', '0',  // Disable scene change detection

          // Audio
          '-c:a', 'aac',
          '-b:a', '128k',
          '-ar', '44100',  // Audio sample rate

          // HLS specific
          '-f', 'hls',
          '-hls_time', '4',
          '-hls_list_size', '0',
          '-hls_flags', 'independent_segments',  // Better seeking
          '-hls_segment_type', 'mpegts',
          '-hls_segment_filename', path.join(outputDir, 'segment%05d.ts'),
        ])
        .output(playlistPath)
        .on('start', (cmd) => {
          console.log('  FFmpeg command:', cmd);
        })
        .on('progress', (progress) => {
          if (progress.timemark) {
            console.log(`  ⏱️  Processing: ${progress.timemark}`);
          }
        })
        .on('end', () => {
          console.log('  ✅ HLS conversion complete');
          resolve();
        })
        .on('error', (err) => {
          console.error('  ❌ FFmpeg error:', err.message);
          reject(err);
        })
        .run();
    });
  }

  private async updatePlaylist(session: LiveSession): Promise<void> {
    let playlist = `#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:4
#EXT-X-MEDIA-SEQUENCE:0
`;

    // For live streams with DVR, use EVENT type (playlist grows, segments never removed)
    if (session.isActive) {
      playlist += `#EXT-X-PLAYLIST-TYPE:EVENT\n`;

      // Tell players to start near the live edge (last 10 seconds)
      // This ensures new viewers see latest content but can rewind
      if (session.segments.length > 0) {
        const totalDuration = session.segments.length * 4; // Each segment is ~4 seconds
        const liveEdgeOffset = Math.max(-10, -totalDuration); // Start 10s from end or at beginning if shorter
        playlist += `#EXT-X-START:TIME-OFFSET=${liveEdgeOffset}\n`;
      }
    } else {
      // After stream ends, it becomes a VOD (Video On Demand)
      playlist += `#EXT-X-PLAYLIST-TYPE:VOD\n`;
    }

    // Add all segments
    for (const segment of session.segments) {
      playlist += `#EXTINF:4.0,\n${segment}\n`;
    }

    // If session is not active, mark as ended
    if (!session.isActive) {
      playlist += `#EXT-X-ENDLIST\n`;
    }

    fs.writeFileSync(session.playlistPath, playlist);

    if (session.isActive) {
      console.log(`  📋 Playlist updated: ${session.segments.length} segments, live DVR enabled`);
    } else {
      console.log(`  📋 Playlist finalized: ${session.segments.length} segments, VOD mode`);
    }
  }

  private async uploadSegmentToR2(sessionId: string, segmentPath: string, segmentName: string): Promise<void> {
    const r2Key = `streams/${sessionId}/${segmentName}`;
    await r2Service.uploadFile(segmentPath, r2Key);
    console.log(`  ⬆️  Uploaded ${segmentName} to R2`);
  }

  private async uploadPlaylistToR2(sessionId: string, playlistPath: string): Promise<void> {
    const r2Key = `streams/${sessionId}/playlist.m3u8`;
    await r2Service.uploadFile(playlistPath, r2Key);
    console.log(`  📋 Updated playlist on R2`);
  }

  async endLiveSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    session.isActive = false;

    // Stop periodic processing
    if (session.processInterval) {
      clearInterval(session.processInterval);
    }

    // Do final processing of any remaining chunks
    console.log('🎬 Final processing of remaining chunks...');
    await this.processAccumulatedChunks(sessionId);

    // Update playlist with end marker
    await this.updatePlaylist(session);

    // Upload final playlist
    await this.uploadPlaylistToR2(sessionId, session.playlistPath);

    console.log(`🛑 Live session ended: ${sessionId}, total segments: ${session.segments.length}`);
  }

  getSession(sessionId: string): LiveSession | undefined {
    return this.sessions.get(sessionId);
  }

  deleteSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session?.processInterval) {
      clearInterval(session.processInterval);
    }
    this.sessions.delete(sessionId);
    console.log(`🗑️  Deleted session: ${sessionId}`);
  }
}

export const liveStreamService = new LiveStreamService();
