# Quick Start Guide

## Prerequisites Check

Before starting, verify you have these installed:

```bash
# Check Node.js version (should be v18+)
node --version

# Check npm version
npm --version

# Check FFmpeg installation (REQUIRED!)
ffmpeg -version
```

If FFmpeg is not installed, install it first:
- **macOS**: `brew install ffmpeg`
- **Linux**: `sudo apt install ffmpeg`
- **Windows**: Download from [ffmpeg.org](https://ffmpeg.org/download.html)

## 5-Minute Setup

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Cloudflare R2

You need a Cloudflare account with R2 enabled:

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/) → R2
2. Create a bucket (e.g., `livestream-videos`)
3. Create API token with R2 Edit permissions
4. Copy the credentials (Account ID, Access Key, Secret Key)

### 3. Set Environment Variables

```bash
cd backend
cp .env.example .env
# Edit .env with your R2 credentials
```

**Minimum required variables:**
```env
R2_ACCOUNT_ID=your_account_id
R2_ACCESS_KEY_ID=your_access_key
R2_SECRET_ACCESS_KEY=your_secret_key
R2_BUCKET_NAME=livestream-videos
```

### 4. Start the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### 5. Test It Out

1. Open browser to `http://localhost:5173`
2. Allow camera/microphone permissions when prompted
3. Click "Start Streaming"
4. Record for a few seconds
5. Click "Stop Streaming"
6. Wait for processing (~10-30 seconds)
7. Click "Watch Stream" to view your recording

## Troubleshooting

### "FFmpeg not found"
```bash
# Install FFmpeg first!
brew install ffmpeg  # macOS
sudo apt install ffmpeg  # Linux
```

### "WebSocket connection failed"
- Check backend is running on port 3001
- Check console for errors
- Restart both servers

### "R2 upload failed"
- Verify R2 credentials in `.env`
- Check bucket exists
- Verify API token permissions

### "Camera/Screen permissions denied"
- Check browser settings for camera/microphone access
- Try HTTPS or localhost (required for getUserMedia)
- Restart browser if needed

## What Happens Behind the Scenes

1. **Capture**: MediaRecorder captures screen/camera in WebM format
2. **Stream**: Chunks sent via WebSocket to backend every 1 second
3. **Process**: FFmpeg converts WebM → HLS (m3u8 + ts segments)
4. **Upload**: All HLS files uploaded to Cloudflare R2
5. **Playback**: HLS.js plays the stream from R2

## Next Steps

- Read the full [README.md](./README.md) for detailed documentation
- Explore the API endpoints
- Customize video quality settings
- Set up production deployment

## Need Help?

- Check the [README.md](./README.md) troubleshooting section
- Review browser console for errors
- Check backend logs for issues
- Verify all environment variables are set correctly
