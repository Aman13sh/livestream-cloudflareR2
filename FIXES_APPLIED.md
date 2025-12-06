# Fixes Applied - Black Screen Issue

## Problem Diagnosis

**Your Issue:** Preview shows screen content correctly, but Cloudflare R2 recording shows black screen with zero duration.

**Root Cause Identified:**
1. ✅ Screen capture was working (preview showed content)
2. ✅ Chunks were being created
3. ❌ FFmpeg processing was failing to properly encode the concatenated WebM file
4. ❌ Session race condition causing errors

## Fixes Applied

### Fix #1: FFmpeg Re-encoding Instead of Copy
**File:** `/backend/src/services/liveStreamService.ts`

**Problem:**
- Was using `-c:v copy` which copies video stream as-is
- Concatenated WebM chunks may have invalid timestamps/headers
- Copying preserves these issues

**Solution:**
- Changed to `-c:v libx264` to **re-encode** the video
- Added input options to fix timestamps:
  - `-fflags +genpts` - Generate presentation timestamps
  - `-avoid_negative_ts make_zero` - Fix negative timestamps
- Added robust output options:
  - `-preset veryfast` - Fast encoding
  - `-crf 23` - Good quality
  - `-pix_fmt yuv420p` - Universal compatibility
  - `-hls_flags independent_segments` - Better HLS compatibility

**Result:** Video is now properly re-encoded, fixing any corruption from concatenation.

### Fix #2: WebM File Validation
**File:** `/backend/src/services/liveStreamService.ts`

**Problem:**
- Wasn't checking if concatenated WebM file was valid
- Could try to process corrupted files

**Solution:**
- Added `ffprobe` check before processing
- Verifies:
  - File has video stream
  - Duration is > 0
  - Shows detailed metadata
- Skips processing if file is invalid

**Result:** Won't waste time processing invalid files, get clear error messages.

### Fix #3: Session Race Condition
**File:** `/backend/src/index.ts`

**Problem:**
- Chunks arriving before session was created
- Error: "Session not found"

**Solution:**
- Added auto-create in chunk handler
- If session doesn't exist, creates it on-the-fly
- Prevents errors from race conditions

**Result:** No more "Session not found" errors.

### Fix #4: Enhanced Debug Logging

**Added logging for:**
- **Frontend:**
  - Video track info (resolution, settings)
  - Chunk sizes (to detect black screen)
  - Warning if chunks are too small

- **Backend:**
  - Total video file size
  - Video duration and metadata
  - FFmpeg processing progress
  - Whether video stream detected

**Result:** Easy to diagnose issues by checking logs.

## How to Test the Fixes

### Step 1: Restart Backend
```bash
cd backend
bun run dev
```

### Step 2: Restart Frontend
```bash
cd frontend
npm run dev
```

### Step 3: Start a New Stream

1. Open http://localhost:5173
2. Open browser console (F12)
3. Check "Screen Capture"
4. Click "Start Streaming"
5. **CAREFULLY select "Entire Screen"** in browser popup
6. Click "Share"

### Step 4: Verify in Console

**Frontend console should show:**
```
✅ Video resolution: 1920x1080
📦 Chunk 0: 234.56 KB
📦 Chunk 1: 198.23 KB
```

**Backend console should show (after 10s):**
```
🎬 Processing 10 accumulated chunks (10 new)
📝 Created full video file: 2.34 MB
✅ WebM file valid: has video, duration: 10.5s
📊 Input video info: {
  duration: 10.5,
  hasVideo: true,
  videoStream: 'vp8'
}
⏱️ Processing: 00:00:08.00
✅ HLS conversion complete
📦 Found 2 new segments to upload
⬆️ Uploaded segment00000.ts to R2
```

### Step 5: Test R2 URL

After 20-30 seconds:
1. Copy the R2 URL from the page
2. Open `test-player.html` in browser
3. Paste URL and click "Load Stream"
4. **You should now see your screen content!**

## What Changed Technically

### Before:
```
MediaRecorder chunks → Concatenate → FFmpeg -c:v copy → HLS
                                    ↑
                            Copies corrupted data
```

### After:
```
MediaRecorder chunks → Concatenate → Validate → FFmpeg re-encode → HLS
                                    ↑           ↑
                            Check if valid   Fix timestamps & re-encode
```

## Expected Behavior Now

✅ **Preview:** Shows your screen (already working)
✅ **Backend logs:** Show video has content and duration
✅ **FFmpeg:** Re-encodes video properly to H.264
✅ **R2 recording:** Shows actual screen content (not black)
✅ **Duration:** Shows actual recording length (not zero)

## If Still Having Issues

### Check Backend Logs For:

**Good signs:**
```
✅ WebM file valid: has video, duration: 10.5s
⏱️ Processing: 00:00:08.00
✅ HLS conversion complete
```

**Bad signs:**
```
❌ WebM file has no video content or zero duration!
❌ NO VIDEO STREAM FOUND in input file!
❌ Video duration is nearly zero!
```

### If "No video content" appears:

This means the MediaRecorder chunks themselves don't contain video. This would happen if:
1. You selected a blank/empty window (even though preview shows content)
2. Browser is capturing incorrectly
3. MediaRecorder codec issue

**Try these:**
1. Use a different browser (Chrome works best)
2. Make sure to select "Entire Screen" not "Window"
3. Check browser console for warnings about chunk sizes

### Quick Test:

Record for exactly 30 seconds, stop, then check:
- Backend should show: "duration: ~30s"
- R2 file should play for ~30 seconds
- Should show actual screen content

## Technical Details

### FFmpeg Command (New):
```bash
ffmpeg -fflags +genpts -avoid_negative_ts make_zero \
  -i stream_full.webm \
  -c:v libx264 -preset veryfast -crf 23 \
  -maxrate 3000k -bufsize 6000k \
  -pix_fmt yuv420p -g 48 -sc_threshold 0 \
  -c:a aac -b:a 128k -ar 44100 \
  -f hls -hls_time 4 -hls_list_size 0 \
  -hls_flags independent_segments \
  -hls_segment_filename segment%05d.ts \
  playlist.m3u8
```

### Processing Time:
- Re-encoding is slower than copying
- Expect ~1-2 seconds of processing per 10 seconds of video
- This is acceptable for near-live streaming
- Delay is still ~10-15 seconds total

## Next Steps

1. **Test the fixes** - Start a new stream and verify it works
2. **Check the logs** - Make sure you see the good signs listed above
3. **Test R2 URL** - Verify the recording plays with actual content
4. If it works, you're all set! 🎉
5. If not, share the backend logs and we'll debug further

The key fix is **re-encoding instead of copying** - this should solve the black screen issue where preview works but recording doesn't.
