# Complete Setup Instructions

## Step 1: Install Bun (Required!)

Elysia.js requires **Bun runtime** instead of Node.js for the backend.

### Install Bun:

**macOS / Linux:**
```bash
curl -fsSL https://bun.sh/install | bash
```

**Windows:**
```powershell
powershell -c "irm bun.sh/install.ps1|iex"
```

**Verify installation:**
```bash
bun --version
```

## Step 2: Install FFmpeg (Required!)

**macOS:**
```bash
brew install ffmpeg
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install ffmpeg
```

**Windows:**
Download from [ffmpeg.org](https://ffmpeg.org/download.html)

**Verify installation:**
```bash
ffmpeg -version
```

## Step 3: Install Dependencies

```bash
# Frontend dependencies (uses npm)
cd frontend
npm install

# Backend dependencies (uses Bun)
cd ../backend
bun install
```

## Step 4: Configure Cloudflare R2

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/) → R2
2. Create a bucket (e.g., `livestream-videos`)
3. Create API token with R2 Edit permissions
4. Note down: Account ID, Access Key ID, Secret Access Key

## Step 5: Set Environment Variables

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your credentials:
```env
R2_ACCOUNT_ID=your_account_id
R2_ACCESS_KEY_ID=your_access_key_id
R2_SECRET_ACCESS_KEY=your_secret_access_key
R2_BUCKET_NAME=livestream-videos
R2_PUBLIC_URL=https://your-bucket.r2.dev
```

## Step 6: Run the Application

**Option 1: Run both together (from root directory):**
```bash
npm run dev
```

**Option 2: Run separately:**

Terminal 1 - Backend (with Bun):
```bash
cd backend
bun run dev
```

Terminal 2 - Frontend (with npm):
```bash
cd frontend
npm run dev
```

## Step 7: Test It!

1. Open `http://localhost:5173` in your browser
2. Allow camera/microphone permissions
3. Click "Start Streaming"
4. Record for a few seconds
5. Click "Stop Streaming"
6. Wait for processing
7. Click "Watch Stream"

## Troubleshooting

### "bun: command not found"
- Install Bun first (see Step 1)
- Restart your terminal after installation
- Make sure Bun is in your PATH

### "FFmpeg not found"
- Install FFmpeg (see Step 2)
- Verify with `ffmpeg -version`

### WebSocket errors
- Make sure you're using Bun, not Node.js
- Backend must run on port 3001
- Check backend console for errors

### R2 upload errors
- Verify credentials in `.env`
- Check bucket name is correct
- Ensure API token has proper permissions

## Why Bun Instead of Node.js?

Elysia.js is built for Bun because:
- **3x faster** than Node.js
- **Built-in WebSocket** support (critical for this app)
- **Native TypeScript** execution
- **Faster package installation**

If you absolutely need Node.js, you would need to rewrite the backend with Express.js + ws library. Let me know if you need that version!
