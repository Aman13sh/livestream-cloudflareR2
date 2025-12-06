# How to Use the Live Streaming Application

## Where to Watch Streams

Streams can be watched in **two ways**:

### Option 1: Using the Built-in Player

After recording and processing completes, click the **"Watch Stream"** link that appears in the recorder interface. This will take you to:

```
http://localhost:5173/watch?session=YOUR_SESSION_ID
```

### Option 2: Direct URL

If you know the session ID, you can directly go to:

```
http://localhost:5173/watch?session=session_1234567890_abcdef
```

## Step-by-Step Recording Guide

### 1. Open the Application

Go to `http://localhost:5173` in your browser

### 2. Configure Your Stream

Choose what to capture:
- ☑️ **Screen Capture** - Share your screen (disables webcam)
- ☑️ **Video (Webcam)** - Use your camera
- ☑️ **Audio** - Include microphone/system audio

### 3. Start Streaming

Click **"Start Streaming"** button

- Browser will ask for permissions (Allow them!)
- You'll see a live preview of what's being recorded
- Status will show "Recording started"

### 4. Record for At Least 3-5 Seconds

⚠️ **IMPORTANT**: Record for at least 3-5 seconds minimum!

The MediaRecorder sends chunks every 1 second, so:
- Less than 2 seconds = likely 0 chunks = error
- 3-5 seconds = good for testing
- Longer = better quality stream

Watch the **"Chunks sent"** counter to make sure it's increasing.

### 5. Stop Streaming

Click **"Stop Streaming"** button

- Recording stops immediately
- Status shows "Finalizing stream..."
- Backend processes the video with FFmpeg
- Status shows "Processing video..."

### 6. Wait for Processing

Processing takes **10-30 seconds** depending on video length:
- Converting WebM to HLS format
- Creating playlist.m3u8 file
- Generating .ts segments
- Uploading to Cloudflare R2

### 7. Watch Your Stream

When ready, you'll see:
- Status: "Stream ready!"
- A link: **"Watch Stream"**

Click it to watch your recording!

## Troubleshooting Common Issues

### "No video chunks recorded"

**Problem**: You stopped too quickly
**Solution**: Record for at least 3-5 seconds

### "Chunks sent: 0"

**Problem**: Browser permissions denied or recorder not starting
**Solutions**:
- Check browser console for errors
- Grant camera/microphone permissions
- Try refreshing the page
- Make sure you clicked "Start Streaming"

### "FFmpeg exited with code 183"

**Problem**: No video data or corrupted file
**Solutions**:
- Record longer (3-5+ seconds)
- Check that chunks counter is increasing
- Make sure camera/screen is actually capturing

### "WebSocket connection failed"

**Problem**: Backend not running or wrong port
**Solutions**:
- Make sure backend is running: `cd backend && bun run dev`
- Check backend is on port 3001
- Restart both frontend and backend

### Can't see the stream

**Problem**: Session ID not found
**Solutions**:
- Make sure processing completed successfully
- Check backend logs for errors
- Verify R2 upload succeeded
- Try recording again

## Viewing Uploaded Streams

### Check Your Cloudflare R2 Bucket

1. Go to Cloudflare Dashboard → R2
2. Open your bucket (`livestream-videos`)
3. Look for folder: `streams/session_XXXXX/`
4. You should see:
   - `playlist.m3u8` - The HLS manifest
   - `segment000.ts`, `segment001.ts`, etc. - Video segments

### Testing the Stream

If you configured `R2_PUBLIC_URL` in your `.env`, you can access streams directly:

```
https://your-bucket.r2.dev/streams/session_XXXXX/playlist.m3u8
```

Paste this URL into any HLS player like:
- VLC Media Player
- HLS.js demo site
- Your browser (if it supports HLS)

## Tips for Better Streaming

### 1. Record Longer Videos
- Minimum: 3-5 seconds
- Recommended: 10+ seconds
- For real streams: 30+ seconds

### 2. Check Chunks Counter
- Should increase every second
- If stuck at 0, something is wrong
- Stop and restart if not increasing

### 3. Good Internet Connection
- Needed for uploading to R2
- Slow connection = longer processing time

### 4. Use Chrome or Edge
- Best WebRTC support
- Better MediaRecorder compatibility
- Firefox works but may have quirks

### 5. Grant Permissions
- Always allow camera/microphone
- For screen share, select the right window
- Permissions persist after first approval

## Example Session Flow

```
1. Open http://localhost:5173
2. Select "Screen Capture" + "Audio"
3. Click "Start Streaming"
4. Allow screen sharing permissions
5. Record for 10 seconds
6. Click "Stop Streaming"
7. Wait 15 seconds for processing
8. Click "Watch Stream"
9. Video plays at http://localhost:5173/watch?session=session_xxx
```

## Need Help?

- Check backend console logs for errors
- Check browser console for frontend errors
- Make sure both servers are running
- Verify Cloudflare R2 credentials
- Ensure FFmpeg is installed
