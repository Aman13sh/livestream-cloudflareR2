export const config = {
  port: process.env.PORT || 3001,

  // Cloudflare R2 Configuration
  r2: {
    accountId: process.env.R2_ACCOUNT_ID || '',
    accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
    bucketName: process.env.R2_BUCKET_NAME || 'livestream-videos',
    publicUrl: process.env.R2_PUBLIC_URL || '',
  },

  // FFmpeg Configuration
  ffmpeg: {
    path: process.env.FFMPEG_PATH || 'ffmpeg',
    hlsTime: 4, // seconds per segment
    hlsListSize: 5, // number of segments in playlist
  },

  // Upload Configuration
  upload: {
    chunkDir: './uploads/chunks',
    outputDir: './uploads/output',
  },

  // CORS Configuration
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  },
};
