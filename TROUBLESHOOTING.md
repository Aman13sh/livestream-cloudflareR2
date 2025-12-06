# Troubleshooting Guide - Black Screen Issue

## Problem: Black Screen in Stream Recording

If you're seeing a black screen when viewing your stream recording on the R2 URL, this guide will help you fix it.

## Common Causes

### 1. **Wrong Window/Screen Selected**
**Most Common Issue!**

When you click "Start Streaming", your browser shows a popup asking which screen/window to share. If you:
- Click too quickly without properly selecting
- Select a blank/empty window
- Select the wrong window

Result: Black screen in recording

**Solution:**
1. Stop the stream
2. Click "Start Streaming" again
3. **CAREFULLY** select from the popup:
   - **"Entire Screen"** - Recommended for capturing everything
   - **Specific Window** - Make sure it's the window you want to capture
4. Click "Share" button
5. Check the preview - you should see your screen content immediately

### 2. **Minimized Window**

If you select a window that's minimized or hidden, the recording will be black.

**Solution:**
- Make sure the window you're sharing is visible on screen
- Don't minimize the window during recording
- If screen sharing entire screen, this won't be an issue

### 3. **Browser Security Restrictions**

Some browser pages cannot be captured for security reasons:
- Browser settings pages (chrome://settings, about:config)
- Browser extension pages
- Incognito/Private windows (sometimes)

**Solution:**
- Don't try to capture browser internal pages
- Capture regular websites or applications instead

### 4. **Permission Issues**

Browser blocked screen sharing permission.

**Solution:**
- Check browser address bar for permission icons
- Click and allow screen sharing
- Refresh page and try again

## How to Avoid Black Screen

### ✅ DO:
1. **Select "Entire Screen"** when the browser prompts you
2. **Check the preview** before starting to record - it shows what's being captured
3. **Keep windows visible** during recording
4. **Make sure content is on screen** before starting

### ❌ DON'T:
1. Don't click too fast through the browser prompt
2. Don't minimize windows you're sharing
3. Don't try to capture browser internal pages
4. Don't ignore the preview - if it's black, stop and restart!

## Step-by-Step: Proper Screen Sharing

### Method 1: Entire Screen (Recommended)
```
1. Click "Start Streaming"
2. Browser popup appears
3. Click "Entire Screen" tab
4. Select your display
5. Click "Share"
6. Check preview - should show your desktop
7. Start streaming!
```

### Method 2: Specific Window
```
1. Open the window you want to share
2. Make sure it's NOT minimized
3. Click "Start Streaming"
4. Browser popup appears
5. Click "Window" tab
6. Select the specific window
7. Click "Share"
8. Check preview - should show that window
9. Start streaming!
```

### Method 3: Browser Tab
```
1. Open the tab you want to share
2. Click "Start Streaming"
3. Browser popup appears
4. Click "Chrome Tab" (or "Browser Tab")
5. Select the tab
6. Click "Share"
7. Check preview - should show that tab
8. Start streaming!
```

## Verification Checklist

Before you start recording for real, verify:

- [ ] Preview shows correct content (not black)
- [ ] Audio is enabled if needed
- [ ] Window/screen is visible (not minimized)
- [ ] You selected the correct screen/window
- [ ] Browser permissions are granted

## Testing Your Setup

**Before doing an important stream**, do a test:

1. Start a test stream
2. Record for 30 seconds
3. Stop the stream
4. Copy the R2 URL
5. Open it in VLC or online HLS player
6. Verify the content is correct (not black)
7. If it works, you're good to go!

## Still Getting Black Screen?

### Check Browser Console Logs

1. Open Developer Tools (F12)
2. Go to Console tab
3. Click "Start Streaming"
4. Look for video track information:
   ```
   ✅ Screen capture started: {
     label: "screen:0:0",
     enabled: true,
     readyState: "live",
     settings: { width: 1920, height: 1080 }
   }
   ```
5. If you see `readyState: "ended"` or `enabled: false`, there's an issue

### Try Different Browser

If Chrome isn't working:
- Try Firefox
- Try Edge
- Try Brave

Different browsers have different screen capture implementations.

### Check System Permissions

**macOS:**
1. System Preferences → Security & Privacy → Privacy
2. Click "Screen Recording"
3. Make sure your browser is checked

**Windows:**
1. Settings → Privacy → Screen recording
2. Allow apps to access screen recording

**Linux:**
- Usually no special permissions needed
- Make sure you're using Wayland or X11 properly

## Example: Correct vs Incorrect Selection

### ✅ Correct Selection
```
Browser Popup:
  [Entire Screen] [Window] [Chrome Tab]

  ✓ Screen 1 (1920x1080)  ← SELECT THIS

  [Cancel] [Share]
```

### ❌ Incorrect Selection
```
Browser Popup:
  [Entire Screen] [Window] [Chrome Tab]

  ✓ Blank Window

  [Cancel] [Share]  ← This will cause black screen!
```

## FAQ

**Q: Why is the preview working but R2 recording is black?**
A: This shouldn't happen if preview is working. Check:
- Did you stop/restart stream while recording?
- Did the window get minimized during recording?
- Check backend logs for FFmpeg errors

**Q: Can I change the window being shared during recording?**
A: No, you need to stop and restart to change the source.

**Q: Does screen sharing work on mobile?**
A: Mobile browsers have limited support. Desktop browsers work best.

**Q: What's the best resolution to use?**
A: 1920x1080 (1080p) is ideal. The system will scale automatically.

## Need More Help?

If you've tried everything and still have issues:

1. Check backend logs: `cd backend && bun run dev`
2. Check browser console for errors
3. Test with a simple window (like Notepad or Calculator)
4. Verify R2 credentials are correct in backend/.env

## Success Indicators

You'll know it's working when:
- ✅ Preview shows your screen content (not black)
- ✅ Status shows "🔴 LIVE - Streaming now!"
- ✅ Chunks count is increasing
- ✅ R2 URL plays correctly in VLC/online player
- ✅ No errors in browser console or backend logs

Happy streaming! 🎥
