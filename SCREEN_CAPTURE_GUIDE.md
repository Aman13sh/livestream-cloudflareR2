# Screen Capture Guide - Avoid Black Screen

## Quick Fix for Black Screen Issue

**Problem:** Your stream is working but showing a black screen instead of your screen content.

**Solution:** You need to properly select which screen/window to share when the browser prompts you.

## Step-by-Step Instructions

### 1. Start Streaming
- Open http://localhost:5173
- Check "Screen Capture" checkbox
- Click "Start Streaming"

### 2. Browser Permission Popup Appears

You'll see a popup with tabs like:
```
[Entire Screen] [Window] [Chrome Tab]
```

### 3. Choose What to Share

**Option A: Entire Screen (Recommended)**
- Click "Entire Screen" tab
- Select your main display
- Click "Share" button
- ✅ This captures everything on your screen

**Option B: Specific Window**
- Click "Window" tab
- Select the window you want to capture
- **IMPORTANT:** Make sure this window is NOT minimized!
- Click "Share" button
- ✅ This captures only that window

**Option C: Browser Tab**
- Click "Chrome Tab" (or "Browser Tab")
- Select the tab you want to share
- Click "Share" button
- ✅ This captures only that tab

### 4. Verify Preview

**CRITICAL STEP - Don't skip this!**

After clicking "Share", look at the preview box in the interface:

✅ **Good:** You see your screen/window content in the preview
❌ **Bad:** Preview shows black screen

**If preview is black:**
1. Click "Stop Streaming"
2. Start again from step 1
3. This time, carefully select the correct screen/window

### 5. Start Recording

Once preview looks good:
- The R2 URL will appear
- Share it with viewers
- They can watch live!

## Common Mistakes

### ❌ Mistake 1: Clicking Too Fast
Don't rush through the browser popup. Take a moment to select the right option.

### ❌ Mistake 2: Selecting Minimized Window
If you select a window and then minimize it, the recording will be black.

### ❌ Mistake 3: Ignoring the Preview
The preview shows exactly what will be recorded. If it's black, STOP and restart!

### ❌ Mistake 4: Wrong Browser Permissions
Make sure you click "Allow" when browser asks for screen sharing permission.

## Browser-Specific Tips

### Chrome/Edge
- Most reliable for screen sharing
- Make sure to select "Entire Screen" for best results

### Firefox
- Works well but popup looks slightly different
- Same principles apply

### Safari
- May have limited options
- Entire screen works best

## Testing Before Important Stream

**ALWAYS do a test run first!**

1. Start a 30-second test stream
2. Stop it
3. Copy the R2 URL
4. Open it in VLC or HLS player:
   - VLC: Media → Open Network Stream → Paste URL
   - Online: https://hls-js.netlify.app/demo/
5. Verify you see your screen content (not black)
6. If test works, you're ready for the real stream!

## Troubleshooting

**Preview shows my screen, but R2 recording is black**
- This is very rare
- Check backend logs for FFmpeg errors
- Make sure you didn't minimize window during recording

**Browser doesn't show screen sharing popup**
- Check browser permissions in settings
- Try a different browser
- Reload the page

**"Permission denied" error**
- Browser blocked screen sharing
- Click the camera icon in address bar
- Allow screen sharing permission
- Try again

**Recording is black from the start**
- You selected the wrong window/screen
- Stop and restart
- This time carefully select "Entire Screen"

## System Permissions (macOS only)

On macOS, you may need to grant screen recording permission:

1. System Preferences → Security & Privacy
2. Click "Privacy" tab
3. Select "Screen Recording" from left sidebar
4. Make sure your browser (Chrome/Firefox/etc.) is checked
5. Restart browser if you just enabled it

## Quick Checklist

Before starting your stream:

- [ ] "Screen Capture" checkbox is checked
- [ ] You know which screen/window you want to share
- [ ] Browser has screen sharing permission
- [ ] Window to share is NOT minimized
- [ ] You're ready to carefully select from browser popup
- [ ] You'll check the preview before recording

Follow these steps and you'll never get a black screen again! 🎥
