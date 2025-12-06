# Live Stream Application

A real-time live streaming application that allows users to share their screen or webcam with audio. The application captures media, streams it to a backend server via WebSocket, processes it with FFmpeg, stores it on Cloudflare R2, and serves it back as an HLS stream.

## Architecture

### Frontend (SvelteKit)
- Captures screen/webcam with audio using MediaRecorder API
- Sends video chunks via WebSocket to backend
- Displays live preview during recording
- Plays processed HLS streams using HLS.js

### Backend (Elysia.js)
- Receives video chunks via WebSocket
- Processes chunks with FFmpeg to create HLS segments
- Uploads processed video to Cloudflare R2
- Serves HLS manifest and segments for playback

## Features

- Screen sharing with audio
- Webcam recording with audio
- Real-time streaming via WebSocket
- Automatic HLS conversion with FFmpeg
- Cloud storage with Cloudflare R2
- Adaptive bitrate streaming
- Session management

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **FFmpeg** (must be installed and available in PATH)
- **Cloudflare R2 account** (for cloud storage)

### Installing FFmpeg

#### macOS
```bash
brew install ffmpeg
```

#### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install ffmpeg
```

#### Windows
Download from [ffmpeg.org](https://ffmpeg.org/download.html) and add to PATH

Verify installation:
```bash
ffmpeg -version
```

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Cloudflare R2

1. Log in to your [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Go to R2 Object Storage
3. Create a new bucket (e.g., `livestream-videos`)
4. Generate API credentials:
   - Go to "Manage R2 API Tokens"
   - Create a new API token with read/write permissions
   - Note down the Access Key ID and Secret Access Key
5. (Optional) Set up a public domain for your bucket

### 3. Configure Environment Variables

#### Backend Configuration

Create a `.env` file in the `backend` directory:

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your Cloudflare R2 credentials:

```env
# Server Configuration
PORT=3001

# Cloudflare R2 Configuration
R2_ACCOUNT_ID=your_account_id_here
R2_ACCESS_KEY_ID=your_access_key_id_here
R2_SECRET_ACCESS_KEY=your_secret_access_key_here
R2_BUCKET_NAME=livestream-videos
R2_PUBLIC_URL=https://your-bucket-url.r2.dev

# FFmpeg Configuration (optional)
FFMPEG_PATH=ffmpeg

# CORS Configuration
CORS_ORIGIN=http://localhost:5173
```

**Important:** Replace the placeholder values with your actual Cloudflare R2 credentials.

#### Frontend Configuration

The frontend uses hardcoded URLs for development. For production, create a `.env` file:

```bash
cd frontend
cp .env.example .env
```

## Running the Application

### 1. Start the Backend Server

```bash
cd backend
npm run dev
```

The backend will start on `http://localhost:3001`

### 2. Start the Frontend

In a new terminal:

```bash
cd frontend
npm run dev
```

The frontend will start on `http://localhost:5173`

### 3. Open the Application

Open your browser and navigate to `http://localhost:5173`

## Usage

### Recording a Stream

1. Configure your stream settings:
   - **Screen Capture**: Share your entire screen or a specific window
   - **Video (Webcam)**: Use your webcam
   - **Audio**: Include audio from microphone/system

2. Click **"Start Streaming"** to begin recording

3. The preview will show your capture in real-time

4. Click **"Stop Streaming"** when done

5. Wait for processing (FFmpeg converts to HLS format)

6. Once ready, click the "Watch Stream" link to view your recording

### Watching a Stream

- Streams are accessed via `/watch?session=SESSION_ID`
- The video player uses HLS.js for adaptive streaming
- Videos are served from Cloudflare R2 for optimal performance

## Project Structure

```
livestream/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── env.ts           # Environment configuration
│   │   ├── services/
│   │   │   ├── ffmpegService.ts # FFmpeg processing
│   │   │   └── r2Service.ts     # Cloudflare R2 integration
│   │   ├── types/
│   │   │   └── index.ts         # TypeScript types
│   │   ├── utils/
│   │   │   └── streamManager.ts # Stream session management
│   │   └── index.ts             # Main server file
│   ├── uploads/                 # Temporary upload storage
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── lib/
│   │   │   ├── components/
│   │   │   │   ├── StreamRecorder.svelte # Recording UI
│   │   │   │   └── VideoPlayer.svelte    # HLS player
│   │   │   ├── services/
│   │   │   │   ├── mediaCapture.ts       # Media capture API
│   │   │   │   └── streamingService.ts   # WebSocket client
│   │   │   └── types/
│   │   │       └── index.ts              # TypeScript types
│   │   ├── routes/
│   │   │   ├── +layout.svelte            # Layout
│   │   │   ├── +page.svelte              # Home/recorder page
│   │   │   └── watch/
│   │   │       └── +page.svelte          # Video player page
│   │   └── app.css                       # Global styles
│   └── package.json
│
└── README.md
```

## API Endpoints

### REST Endpoints

- `GET /` - Server status
- `GET /health` - Health check with active sessions count
- `GET /sessions` - List all active sessions
- `GET /stream/:sessionId/playlist.m3u8` - HLS playlist
- `GET /stream/:sessionId/:segment` - HLS segment

### WebSocket Endpoint

- `WS /ws/stream` - Streaming WebSocket

#### WebSocket Messages

**Client → Server:**

```typescript
// Start session
{
  type: 'start',
  sessionId: string,
  timestamp: number
}

// Send chunk
{
  type: 'chunk',
  sessionId: string,
  chunkIndex: number,
  data: ArrayBuffer,
  timestamp: number
}

// Stop session
{
  type: 'stop',
  sessionId: string,
  timestamp: number
}
```

**Server → Client:**

```typescript
// Session started
{
  type: 'session_started',
  sessionId: string,
  message: string
}

// Chunk received
{
  type: 'chunk_received',
  sessionId: string,
  chunkIndex: number
}

// Processing started
{
  type: 'processing_started',
  sessionId: string,
  message: string
}

// Stream ready
{
  type: 'stream_ready',
  sessionId: string,
  playlistUrl: string,
  message: string
}

// Error
{
  type: 'error',
  message: string
}
```

## Troubleshooting

### FFmpeg not found
- Ensure FFmpeg is installed and in your system PATH
- Try running `ffmpeg -version` in terminal
- Set `FFMPEG_PATH` in `.env` to absolute path if needed

### WebSocket connection failed
- Check that backend is running on port 3001
- Verify CORS settings in backend `.env`
- Check browser console for errors

### R2 upload failed
- Verify R2 credentials in `.env`
- Check bucket name is correct
- Ensure API token has read/write permissions
- Check Cloudflare R2 dashboard for any issues

### Video won't play
- Check that HLS files were uploaded to R2
- Verify `R2_PUBLIC_URL` is correctly configured
- Try accessing playlist URL directly
- Check browser console for HLS.js errors

### Browser permissions denied
- Grant camera/microphone permissions when prompted
- For screen sharing, select the correct window/screen
- Check browser settings for media permissions

## Production Deployment

### Backend

1. Build the TypeScript code:
```bash
cd backend
npm run build
```

2. Set production environment variables

3. Start the server:
```bash
npm start
```

### Frontend

1. Build for production:
```bash
cd frontend
npm run build
```

2. Deploy the `build` directory to your hosting provider (Vercel, Netlify, etc.)

3. Update the WebSocket URL to your production backend URL

## Technologies Used

### Frontend
- **SvelteKit** - Web framework
- **TypeScript** - Type safety
- **HLS.js** - HLS video playback
- **MediaRecorder API** - Media capture

### Backend
- **Elysia.js** - Fast web framework
- **TypeScript** - Type safety
- **FFmpeg** - Video processing
- **Cloudflare R2** - Object storage (S3-compatible)
- **AWS SDK** - R2 client

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
