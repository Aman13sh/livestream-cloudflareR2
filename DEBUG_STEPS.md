# Debug Steps - Black Screen & Zero Duration

## Your Issue
URL: `https://pub-9ac4700fd458465db28d30669ce28e18.r2.dev/streams/session_1765049348648_wk1w62j/playlist.m3u8`
Shows: Zero seconds and black screen

## Root Cause
This happens when the MediaRecorder is capturing a **blank/empty window** instead of actual screen content. The video is technically "valid" but contains no visual content.

## How to Fix - Step by Step

### Step 1: Restart Backend with New Debugging
```bash
cd backend
bun run dev
```

You'll now see detailed logs showing:
- How many MB of video data is being processed
- Video duration, bitrate, codec info
- Whether video/audio streams are detected
- FFmpeg processing progress

### Step 2: Restart Frontend
```bash
cd frontend
npm run dev
```

### Step 3: Open Browser Console
1. Open http://localhost:5173
2. Press **F12** to open Developer Tools
3. Click **Console** tab
4. Keep this open!

### Step 4: Start Streaming - BUT PAY ATTENTION!

1. Check "Screen Capture" checkbox
2. Click "Start Streaming"
3. **Browser popup appears - THIS IS CRITICAL!**

### Step 5: Select Screen VERY CAREFULLY

**IN THE BROWSER POPUP:**

```
┌────────────────────────────────────┐
│ Share your screen                  │
├────────────────────────────────────┤
│ [Entire Screen][Window][Chrome Tab]│  ← Click "Entire Screen"
│                                    │
│ ○ Screen 1 (1920x1080)        ← SELECT THIS (click the circle)
│                                    │
│              [Cancel]  [Share]     │  ← Then click Share
└────────────────────────────────────┘
```

**DO NOT:**
- ❌ Click "Window" tab (unless you know exactly which window you want)
- ❌ Rush and click too fast
- ❌ Select a minimized window

**DO:**
- ✅ Click "Entire Screen" tab
- ✅ Select your main display
- ✅ Click "Share" button

### Step 6: Check Console Immediately

You should see:
```javascript
🎥 Requesting screen capture...
✅ Screen capture started: {
  label: "screen:0:0",      // This means entire screen
  enabled: true,            // Must be true
  readyState: "live",       // Must be "live"
  settings: {
    width: 1920,            // Should have actual dimensions
    height: 1080
  }
}
✅ Video resolution: 1920x1080  // Good!
```

**BAD SIGNS:**
```javascript
⚠️ No video resolution detected - might be black screen!
// OR
⚠️ Very small chunk 0: 123 bytes - possible black screen
// OR
⚠️ Empty chunk received!
```

### Step 7: Check Preview Box

Look at the video preview on the page:
- ✅ **GOOD:** You see your actual screen content
- ❌ **BAD:** Black screen

**If preview is black → STOP IMMEDIATELY and restart!**

### Step 8: Check Chunk Sizes

In the console, you should see:
```javascript
📦 Chunk 0: 245.67 KB   // Good size
📦 Chunk 1: 198.34 KB   // Good size
📦 Chunk 2: 223.45 KB   // Good size
```

**BAD:**
```javascript
📦 Chunk 0: 2.34 KB     // Too small! Black screen!
📦 Chunk 1: 1.89 KB     // Too small! Black screen!
```

**Normal chunk sizes:**
- Screen with content: **50-500 KB per chunk**
- Black screen: **1-10 KB per chunk** (no real content, just black frames)

### Step 9: Check Backend Logs

Wait 10 seconds (first processing cycle), you should see:
```
🎬 Processing 10 accumulated chunks (10 new)
📝 Created full video file: 2.45 MB     ← Good size
📊 Input video info: {
  duration: 10.5,                       ← Good duration
  size: 2450000,                        ← Good size
  hasVideo: true,                       ← Must be true
  hasAudio: true,                       ← Should be true
  videoStream: 'vp8'                    ← Should be vp8 or vp9
}
⏱️ Processing: 00:00:04.00              ← FFmpeg working
⏱️ Processing: 00:00:08.00
✅ HLS conversion complete
📦 Found 2 new segments to upload
⬆️ Uploaded segment00000.ts to R2
⬆️ Uploaded segment00001.ts to R2
📋 Updated playlist on R2
✅ Live update complete - 2 total segments available
```

**BAD SIGNS:**
```
📝 Created full video file: 0.05 MB     ← Too small!
❌ Video duration is nearly zero!
❌ NO VIDEO STREAM FOUND in input file!
```

### Step 10: Test the R2 URL

After 20-30 seconds of streaming:
1. Copy the R2 URL
2. Open VLC: Media → Open Network Stream
3. Paste URL
4. You should see your screen content!

## Troubleshooting Specific Issues

### Issue A: Console shows "No video resolution detected"
**Cause:** You selected an empty/blank window
**Fix:** Stop, restart, select "Entire Screen" instead

### Issue B: Chunk sizes are 1-10 KB
**Cause:** Recording black/empty screen
**Fix:** Stop, restart, make sure you select the right screen

### Issue C: Backend shows "Video duration is nearly zero"
**Cause:** Not enough data captured OR black screen
**Fix:**
1. Make sure you're recording for at least 10 seconds
2. Check frontend console for chunk sizes
3. Verify preview shows actual content

### Issue D: FFmpeg error "Invalid data"
**Cause:** Corrupted or incomplete video file
**Fix:**
1. Check if chunks are being sent (console should show chunk logs)
2. Verify backend is receiving chunks
3. Make sure you're not stopping too quickly (wait at least 10 seconds)

## Quick Test Method

**Do this to verify your setup works:**

1. Open a simple app (like Notepad or Calculator)
2. Make it full screen or prominent
3. Start streaming
4. In browser popup, select "Entire Screen"
5. Check preview - you should see Notepad/Calculator
6. Check console - chunks should be 50+ KB
7. Wait 20 seconds
8. Stop streaming
9. Test R2 URL in VLC
10. You should see the Notepad/Calculator in the recording!

## What Good Logs Look Like

**Frontend Console:**
```
🎥 Requesting screen capture...
✅ Screen capture started: { label: "screen:0:0", readyState: "live" }
✅ Video resolution: 1920x1080
📦 Chunk 0: 234.56 KB
📦 Chunk 1: 198.23 KB
📦 Chunk 2: 245.67 KB
...
```

**Backend Console:**
```
Saved chunk 0 for session session_xxx (240234 bytes)
Saved chunk 1 for session session_xxx (203045 bytes)
...
🎬 Processing 10 accumulated chunks (10 new)
📝 Created full video file: 2.34 MB
📊 Input video info: { duration: 10.2, hasVideo: true, videoStream: 'vp8' }
⏱️ Processing: 00:00:08.00
✅ HLS conversion complete
📦 Found 2 new segments to upload
⬆️ Uploaded segment00000.ts to R2
✅ Live update complete - 2 total segments available
```

## Still Not Working?

If you've followed all steps and still getting black screen:

1. **Take a screenshot** of:
   - Browser console output
   - Backend console output
   - The browser popup when selecting screen

2. **Try different browsers:**
   - Chrome (best support)
   - Firefox
   - Edge

3. **Check system permissions:**
   - macOS: System Preferences → Security & Privacy → Screen Recording
   - Make sure your browser is allowed

4. **Simple test:**
   - Use "Webcam" instead of "Screen Capture"
   - If webcam works but screen doesn't, it's a screen capture permission issue

## Success Checklist

Before you start recording for real:

- [ ] Backend running with new debug logs
- [ ] Frontend browser console open
- [ ] Selected "Entire Screen" (not Window or Tab)
- [ ] Preview shows actual screen content (not black)
- [ ] Console shows chunks 50+ KB
- [ ] Backend logs show video has duration > 0
- [ ] Test recording plays in VLC with actual content

Good luck! 🎥
