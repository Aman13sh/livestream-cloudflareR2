# DVR-Style Live Streaming - How It Works

## What is DVR Streaming?

DVR (Digital Video Recorder) style streaming allows viewers to:
- ✅ **Join at live edge** - New viewers see the latest content
- ✅ **Rewind** - Go back to see earlier parts of the stream
- ✅ **Seek anywhere** - Jump to any point in the timeline
- ✅ **Full timeline** - All segments from the beginning are available

Think of it like watching live TV with a DVR - you can pause, rewind, and fast-forward!

## What Changed

### Before (Basic Live Stream)
- Viewers joined at the beginning
- Stream would end immediately for new viewers
- No way to go back or seek
- Timeline not visible

### After (DVR Live Stream)
- ✅ New viewers join at the **live edge** (latest content)
- ✅ Can **rewind** to see earlier content
- ✅ Can **seek anywhere** on the timeline
- ✅ **Full timeline** visible with progress bar

## Technical Implementation

### 1. Playlist Type: EVENT

**File:** `backend/src/services/liveStreamService.ts`

Changed playlist from default to **EVENT** type:

```m3u8
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:4
#EXT-X-MEDIA-SEQUENCE:0
#EXT-X-PLAYLIST-TYPE:EVENT    ← This is the key!
```

**What EVENT type means:**
- Playlist **grows over time** (segments are added)
- Segments are **never removed** (unlike LIVE type which has sliding window)
- Players can **seek to any segment**
- Perfect for DVR functionality

### 2. Live Edge Positioning

Added `#EXT-X-START` tag to tell players where to begin:

```m3u8
#EXT-X-START:TIME-OFFSET=-10
```

**What this does:**
- New viewers start **10 seconds from the end** (live edge)
- But can still rewind to see everything from the beginning
- Negative offset means "count from the end"

**Example:**
- Stream is 2 minutes long
- New viewer joins
- They start at 1:50 (10 seconds from end)
- But timeline shows full 0:00 - 2:00
- They can rewind to 0:00 anytime

### 3. HLS Player Configuration

**File:** `frontend/src/lib/components/VideoPlayer.svelte`

Updated HLS.js settings for DVR:

```typescript
hls = new Hls({
  lowLatencyMode: false,          // Disabled for DVR
  backBufferLength: 90,           // Keep 90s behind for seeking
  maxBufferLength: 600,           // Buffer up to 10 minutes
  liveSyncDuration: 3,            // Stay 3 segments behind live
  liveDurationInfinity: true,     // Allow infinite duration
});
```

**What these settings do:**
- `backBufferLength: 90` - Keeps 90 seconds of video in memory for instant seeking
- `maxBufferLength: 600` - Can buffer up to 10 minutes ahead
- `liveSyncDuration: 3` - Stays ~12 seconds behind live edge (3 segments × 4s)
- `liveDurationInfinity: true` - No limit on stream duration

### 4. Playlist Lifecycle

**During Live Stream:**
```m3u8
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:4
#EXT-X-MEDIA-SEQUENCE:0
#EXT-X-PLAYLIST-TYPE:EVENT
#EXT-X-START:TIME-OFFSET=-10
#EXTINF:4.0,
segment00000.ts
#EXTINF:4.0,
segment00001.ts
#EXTINF:4.0,
segment00002.ts
... (keeps growing)
```

**After Stream Ends:**
```m3u8
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:4
#EXT-X-MEDIA-SEQUENCE:0
#EXT-X-PLAYLIST-TYPE:VOD    ← Changed to VOD
#EXTINF:4.0,
segment00000.ts
#EXTINF:4.0,
segment00001.ts
... (all segments)
#EXT-X-ENDLIST    ← Marks as complete
```

## How It Works in Practice

### Scenario 1: Viewer Joins During Live Stream

**Stream Status:** 2 minutes into live stream (30 segments)

1. Viewer opens R2 URL
2. Player loads playlist
3. Sees `#EXT-X-PLAYLIST-TYPE:EVENT` → DVR mode enabled
4. Sees `#EXT-X-START:TIME-OFFSET=-10` → Start 10s from end
5. Player jumps to segment 28 (out of 30)
6. Shows timeline: `[==================|--]` (at 1:50 / 2:00)
7. Viewer can:
   - Drag timeline back to 0:00
   - Play from beginning
   - Jump to any point

### Scenario 2: Viewer Watches While Stream Continues

**Stream Status:** Viewer at 1:50, stream continues

1. Every 10 seconds, player polls playlist
2. New segments appear: segment31, segment32, etc.
3. Timeline grows: `[==================|----]` (1:50 / 2:20)
4. Player auto-advances to stay near live edge
5. Viewer can still rewind to 0:00

### Scenario 3: Stream Ends

**Stream Status:** Streamer stops stream

1. Backend adds `#EXT-X-ENDLIST` to playlist
2. Changes type to `#EXT-X-PLAYLIST-TYPE:VOD`
3. Player sees end marker → stops polling
4. Full timeline available: `[========================]` (0:00 / 5:00)
5. Now a regular video, can seek anywhere

## Playlist Type Comparison

| Type | Segments | Seeking | Use Case |
|------|----------|---------|----------|
| **LIVE** | Sliding window (last N segments) | Limited | Low-latency live (sports) |
| **EVENT** | All segments from start | Full DVR | Live with rewind |
| **VOD** | All segments, complete | Full | Recorded video |

## User Experience

### Timeline Behavior

**During Live Stream:**
```
Progress bar shows:
[================>    ] 2:30 / LIVE

User can:
- Drag back to 0:00
- See full timeline
- Jump to any point
- Timeline grows as stream continues
```

**After Stream Ends:**
```
Progress bar shows:
[==================>  ] 2:30 / 5:00

User can:
- Seek anywhere
- Standard video controls
- Timeline is fixed (5:00 total)
```

## Benefits

### For Viewers
- ✅ Never miss content - can rewind
- ✅ Join anytime - always see latest
- ✅ Control playback - pause, rewind, fast-forward
- ✅ Familiar experience - like YouTube live streams

### For You (Streamer)
- ✅ Engagement - viewers can re-watch highlights
- ✅ Flexibility - viewers join when they want
- ✅ Professional - proper live streaming experience
- ✅ Free - still using Cloudflare R2, no paid service

## Testing DVR Functionality

### Test 1: Join During Stream

1. Start streaming
2. Wait 1 minute
3. Open R2 URL in new tab
4. **Expected:** Video starts near the end (live edge)
5. **Test:** Drag timeline back to beginning - should work!

### Test 2: Rewind While Streaming

1. Start streaming
2. Open R2 URL
3. Watch for 30 seconds
4. Drag timeline back 20 seconds
5. **Expected:** Can rewind and see earlier content
6. Timeline should show your position and total duration

### Test 3: After Stream Ends

1. Start streaming
2. Stream for 2 minutes
3. Stop streaming
4. Open R2 URL
5. **Expected:** Full 2-minute video available
6. Can seek anywhere like a normal video

## Common Issues & Solutions

### Issue: "Player starts at beginning instead of live edge"

**Cause:** Player not respecting `#EXT-X-START` tag

**Solution:**
- Use HLS.js (best support) or native Safari
- Chrome native HLS doesn't support START tag well
- Our player implementation already uses HLS.js

### Issue: "Can't seek backwards"

**Cause:** `backBufferLength` too short or disabled

**Solution:**
- Already set to 90 seconds
- If you need more, increase `backBufferLength`
- Trade-off: More memory usage

### Issue: "Timeline shows '0:00 / 0:00'"

**Cause:** Player doesn't know total duration yet

**Solution:**
- Wait a few seconds for player to load segments
- EVENT streams calculate duration from segment count
- Should update after first poll

## Advanced Configuration

### Increase DVR Window

If you want viewers to buffer more:

```typescript
// In VideoPlayer.svelte
hls = new Hls({
  backBufferLength: 300,   // 5 minutes instead of 90s
  maxBufferLength: 1800,   // 30 minutes instead of 10
  maxMaxBufferLength: 1800,
});
```

**Trade-off:** More memory usage

### Change Live Edge Position

If you want viewers closer/farther from live:

```typescript
// In liveStreamService.ts
const liveEdgeOffset = Math.max(-20, -totalDuration); // 20s from end instead of 10s
```

### Adjust Live Sync

If you want viewers to stay further behind live:

```typescript
// In VideoPlayer.svelte
hls = new Hls({
  liveSyncDuration: 5,       // 5 segments = 20s behind
  liveMaxLatencyDuration: 30, // Max 30s behind
});
```

## How Long Can Streams Be?

**With DVR/EVENT type:**
- ✅ **Unlimited duration** - Stream for hours!
- ✅ All segments kept on R2
- ✅ Viewers can watch from beginning anytime

**Storage:**
- ~1 MB per minute (depends on quality)
- 1 hour stream ≈ 60 MB
- R2 free tier: 10 GB/month storage

## Comparison with YouTube Live

| Feature | Your System | YouTube Live |
|---------|-------------|--------------|
| DVR/Rewind | ✅ Yes | ✅ Yes |
| Live Edge Join | ✅ Yes | ✅ Yes |
| Seek Timeline | ✅ Yes | ✅ Yes |
| Cost | ✅ Free (R2) | ❌ Ads/Premium |
| Control | ✅ Full | ❌ Limited |
| Max Duration | ✅ Unlimited | ⚠️ 12 hours |

## Summary

Your stream now works like professional live streaming platforms:

1. **New viewers** → Join at live edge (latest content)
2. **Timeline** → Shows full duration from start
3. **Seeking** → Can jump to any point
4. **Rewind** → Can go back to see earlier parts
5. **Recording** → After stream ends, becomes full VOD

All for **FREE** using Cloudflare R2! 🎉

The key was using `#EXT-X-PLAYLIST-TYPE:EVENT` instead of default LIVE type.
