
(() => {
    console.log("[Retro Vision] Content script initialized.");

    // Track whether the CRT effect is enabled.
    let crtEnabled = false;

    // Handle newly detected videos.
    function handleVideoAdded(video) {
        console.log("[Retro Vision] Passing video to CRT module:", video);

        if (crtEnabled) {
            window.RetroVisionCRT?.registerVideo(video);
        }
    }

    // Handle videos removed from the page.
    function handleVideoRemoved(video) {
        console.log("[Retro Vision] Removing video from CRT module:", video);

        window.RetroVisionCRT?.unregisterVideo(video);
    }

    // Enable or disable the CRT effect.
    function setCRTEnabled(enabled) {
        crtEnabled = Boolean(enabled);

        if (crtEnabled) {
            window.RetroVisionCRT?.enable();
        } else {
            window.RetroVisionCRT?.disable();
        }

        console.log(`[Retro Vision] CRT ${crtEnabled ? "enabled" : "disabled"}.`);
    }

    // Receive messages from the extension popup.
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        console.log("[Retro Vision] Message received:", message);

        if (typeof message.toggle === "boolean") {
            setCRTEnabled(message.toggle);

            sendResponse({
                success: true,
                enabled: crtEnabled
            });
        }
    });

    // Start video detection and connect its callbacks.
    window.RetroVisionVideoDetection?.start({
        onVideoAdded: handleVideoAdded,
        onVideoRemoved: handleVideoRemoved
    });

    // Expose useful debugging information.
    window.RetroVision = {
        getVideos: () =>
            window.RetroVisionVideoDetection?.getVideos() || [],

        getVideoCount: () =>
            window.RetroVisionVideoDetection?.getVideoCount() || 0,

        isEnabled: () => crtEnabled
    };

})();
