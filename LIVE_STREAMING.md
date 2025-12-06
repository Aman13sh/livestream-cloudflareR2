# Real-Time Live Streaming - How It Works

## Overview

Your live streaming system now supports **TRUE LIVE STREAMING** where viewers can watch in real-time as you stream, plus the recording is saved automatically!

## Features

✅ **FREE** - Uses Cloudflare R2 (no paid streaming service needed)
✅ **LIVE** - Viewers watch in real-time (~5-10 second delay)
✅ **RECORDING** - Full stream automatically saved to R2
✅ **HLS Streaming** - Compatible with all modern browsers
✅ **No limits** - Stream as long as you want

## How It Works

### 1. Start Streaming
```
You click "Start Streaming"
↓
Frontend captures screen/camera
↓
Session created with unique ID
↓
LIVE URL shown immediately: http://localhost:5173/watch?session=SESSION_ID
```

### 2. Real-Time Processing
```
Every 1 second:
  Chunk captured → Sent to backend → FFmpeg converts to HLS segment
  ↓
  Segment uploaded to R2 → Playlist updated
  ↓
  Viewers see new segment (~5-10 sec delay)
```

### 3. Viewer Experience
```
Viewer opens URL while you're streaming
↓
HLS player starts loading playlist
↓
New segments appear every ~1-4 seconds
↓
Stream plays with ~5-10 second delay (normal for HLS)
```

### 4. Stop Streaming
```
You click "Stop Streaming"
↓
Playlist marked as complete (EXT-X-ENDLIST)
↓
Full recording available for replay
```

## Architecture

### Frontend
- **MediaRecorder** captures screen/camera
- **WebSocket** sends chunks to backend every 1 second
- **HLS.js** plays live stream for viewers

### Backend (Elysia.js + Bun)
- **Receives chunks** via WebSocket
- **FFmpeg** converts each chunk to HLS segment (.ts file)
- **Updates playlist.m3u8** with new segments
- **Uploads to R2** immediately

### Cloudflare R2
- **Stores** all HLS segments
- **Serves** playlist and segments to viewers
- **Public URL** allows direct access

## File Structure on R2

```
tilted-static/
└── streams/
    └── session_1234567890_xyz/
        ├── playlist.m3u8          ← Master playlist
        ├── segment00000.ts        ← Segment 1 (4 seconds)
        ├── segment00001.ts        ← Segment 2 (4 seconds)
        ├── segment00002.ts        ← Segment 3 (4 seconds)
        └── ...                    ← More segments
```

## Playlist Format

### While Streaming (Live)
```m3u8
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:4
#EXT-X-MEDIA-SEQUENCE:0
#EXTINF:4.0,
segment00000.ts
#EXTINF:4.0,
segment00001.ts
#EXTINF:4.0,
segment00002.ts
```

### After Streaming (VOD)
```m3u8
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:4
#EXT-X-MEDIA-SEQUENCE:0
#EXTINF:4.0,
segment00000.ts
#EXTINF:4.0,
segment00001.ts
#EXTINF:4.0,
segment00002.ts
#EXT-X-ENDLIST    ← Marks stream as complete
```

## Usage

### For Streamers

1. **Start Stream**
   ```
   - Open http://localhost:5173
   - Choose Screen/Webcam + Audio
   - Click "Start Streaming"
   - LIVE URL appears immediately
   ```

2. **Share URL**
   ```
   - Copy the "Watch Live Stream" link
   - Share with viewers
   - They can join anytime during stream
   ```

3. **Monitor**
   ```
   - Watch "Chunks sent" counter
   - See how many segments processed
   - Check preview to ensure capture working
   ```

4. **Stop Stream**
   ```
   - Click "Stop Streaming"
   - Full recording saved automatically
   - Link changes to "Watch Recording"
   ```

### For Viewers

1. **Join Live**
   ```
   - Open the link shared by streamer
   - Stream starts playing automatically
   - ~5-10 second delay from live (normal for HLS)
   ```

2. **Watch Recording**
   ```
   - Same URL works after stream ends
   - Can pause, rewind, fast-forward
   - Available permanently on R2
   ```

## Latency

- **Chunk capture**: 1 second
- **FFmpeg processing**: 1-2 seconds
- **Upload to R2**: 1-2 seconds
- **HLS buffering**: 2-4 seconds
- **Total delay**: ~5-10 seconds (acceptable for most use cases)

## Benefits vs Traditional Streaming

### Traditional (Twitch/YouTube)
- ❌ Requires account signup
- ❌ Platform restrictions
- ❌ Ads and monetization required
- ❌ Limited customization

### Your System
- ✅ Completely free (R2 free tier)
- ✅ No account needed for viewers
- ✅ Full control and customization
- ✅ Own your content
- ✅ No platform restrictions
- ✅ Recordings saved automatically

## Scaling

**Current Setup:**
- Good for: 1-100 concurrent viewers
- R2 bandwidth: Free tier includes 10GB/month

**For More Viewers:**
- Cloudflare CDN automatically caches segments
- Can handle thousands of viewers
- Only pay for R2 storage + bandwidth beyond free tier

## Troubleshooting

### Black Screen in Recording
**Problem**: Preview was black during recording
**Solution**: Make sure you select the correct window/screen when sharing

### High Latency
**Problem**: More than 15 second delay
**Solution**: Check internet upload speed, reduce video quality

### Segments Not Uploading
**Problem**: R2 upload errors in backend logs
**Solution**: Verify R2 credentials in .env file

### CORS Errors
**Problem**: Can't load playlist from R2
**Solution**: Ensure R2 bucket has public access enabled with correct CORS

## Next Steps

Want to improve it further?

1. **Lower latency**: Use WebRTC instead of HLS (1-2 sec delay)
2. **Chat system**: Add live chat for viewers
3. **Analytics**: Track viewer count, watch time
4. **Quality options**: Multi-bitrate streaming
5. **CDN**: Add Cloudflare CDN for global distribution

Enjoy your FREE live streaming platform! 🎉
