import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import { config } from '../config/env.js';
import { r2Service } from './r2Service.js';

class FFmpegService {
  private activeSessions: Map<string, any> = new Map();

  async processChunk(sessionId: string, chunkPath: string, chunkIndex: number): Promise<void> {
    try {
      console.log(`Processing chunk ${chunkIndex} for session ${sessionId}`);
      // Chunks are accumulated and processed when stream ends
    } catch (error) {
      console.error('Error processing chunk:', error);
      throw error;
    }
  }

  async createHLSStream(sessionId: string, inputFiles: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        const outputDir = path.join(config.upload.outputDir, sessionId);

        if (!fs.existsSync(outputDir)) {
          fs.mkdirSync(outputDir, { recursive: true });
        }

        const outputPath = path.join(outputDir, 'playlist.m3u8');
        const concatListPath = path.join(outputDir, 'concat_list.txt');

        // Create concat file for FFmpeg
        const concatContent = inputFiles.map(f => `file '${f}'`).join('\n');
        fs.writeFileSync(concatListPath, concatContent);

        console.log(`Creating HLS stream for session ${sessionId}`);

        const command = ffmpeg()
          .input(concatListPath)
          .inputOptions(['-f', 'concat', '-safe', '0'])
          .outputOptions([
            '-c:v', 'libx264',
            '-c:a', 'aac',
            '-b:v', '2000k',
            '-b:a', '128k',
            '-f', 'hls',
            '-hls_time', config.ffmpeg.hlsTime.toString(),
            '-hls_list_size', config.ffmpeg.hlsListSize.toString(),
            '-hls_flags', 'delete_segments+append_list',
            '-hls_segment_filename', path.join(outputDir, 'segment%03d.ts'),
          ])
          .output(outputPath);

        command
          .on('start', (commandLine) => {
            console.log('FFmpeg process started:', commandLine);
          })
          .on('progress', (progress) => {
            console.log(`Processing: ${progress.percent}% done`);
          })
          .on('end', async () => {
            console.log('HLS conversion finished');

            // Upload to R2
            try {
              await this.uploadHLSToR2(sessionId, outputDir);
              resolve(outputPath);
            } catch (error) {
              reject(error);
            }
          })
          .on('error', (err) => {
            console.error('FFmpeg error:', err);
            reject(err);
          })
          .run();

        this.activeSessions.set(sessionId, command);
      } catch (error) {
        reject(error);
      }
    });
  }

  async convertToHLS(sessionId: string, inputPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        const outputDir = path.join(config.upload.outputDir, sessionId);

        if (!fs.existsSync(outputDir)) {
          fs.mkdirSync(outputDir, { recursive: true });
        }

        const outputPath = path.join(outputDir, 'playlist.m3u8');

        console.log(`Converting to HLS for session ${sessionId}`);

        const command = ffmpeg(inputPath)
          .outputOptions([
            '-c:v', 'copy', // Copy video codec to avoid re-encoding
            '-c:a', 'aac',
            '-b:a', '128k',
            '-f', 'hls',
            '-hls_time', config.ffmpeg.hlsTime.toString(),
            '-hls_list_size', '0', // Keep all segments
            '-hls_segment_filename', path.join(outputDir, 'segment%03d.ts'),
          ])
          .output(outputPath);

        command
          .on('start', (commandLine) => {
            console.log('FFmpeg process started:', commandLine);
          })
          .on('progress', (progress) => {
            if (progress.percent) {
              console.log(`Processing: ${progress.percent.toFixed(2)}% done`);
            }
          })
          .on('end', async () => {
            console.log('HLS conversion finished');

            // Upload to R2 if configured
            if (config.r2.accessKeyId && config.r2.secretAccessKey) {
              try {
                console.log('📤 Uploading to Cloudflare R2...');
                await this.uploadHLSToR2(sessionId, outputDir);
                console.log('✅ Upload to R2 completed successfully');
              } catch (error) {
                console.error('❌ R2 upload failed:', error);
                // Don't reject - files are still available locally
              }
            } else {
              console.log('⚠️  R2 not configured - files available locally only');
            }
            resolve(outputPath);
          })
          .on('error', (err) => {
            console.error('FFmpeg error:', err);
            reject(err);
          })
          .run();

        this.activeSessions.set(sessionId, command);
      } catch (error) {
        reject(error);
      }
    });
  }

  private async uploadHLSToR2(sessionId: string, outputDir: string): Promise<void> {
    try {
      const files = fs.readdirSync(outputDir);
      const hlsFiles = files.filter(f => f.endsWith('.m3u8') || f.endsWith('.ts'));

      console.log(`📦 Found ${hlsFiles.length} files to upload to R2`);

      for (const file of hlsFiles) {
        const filePath = path.join(outputDir, file);
        const r2Key = `streams/${sessionId}/${file}`;

        console.log(`  ⬆️  Uploading ${file}...`);
        const url = await r2Service.uploadFile(filePath, r2Key);
        console.log(`  ✅ ${file} uploaded to ${url}`);
      }

      console.log(`🎉 All ${hlsFiles.length} HLS files uploaded to R2 successfully`);
    } catch (error) {
      console.error('❌ Error uploading HLS to R2:', error);
      throw error;
    }
  }

  stopSession(sessionId: string): void {
    const command = this.activeSessions.get(sessionId);
    if (command) {
      command.kill();
      this.activeSessions.delete(sessionId);
      console.log(`Stopped FFmpeg session ${sessionId}`);
    }
  }

  getActiveSessionsCount(): number {
    return this.activeSessions.size;
  }
}

export const ffmpegService = new FFmpegService();
