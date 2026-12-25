
(() => {

    console.log("[Retro Vision] Content script initialized.");

    let crtEnabled = false;

    // Register every newly detected video with the CRT module.
    function handleVideoAdded(video) {

        console.log("[Retro Vision] Video detected. Registering with CRT:", video);

        window.RetroVisionCRT?.registerVideo(video);

    }

    // Remove videos that are no longer part of the page.
    function handleVideoRemoved(video) {

        console.log("[Retro Vision] Video removed. Unregistering from CRT:", video);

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

        console.log(
            `[Retro Vision] CRT ${crtEnabled ? "enabled" : "disabled"}.`
        );

    }

    // Receive messages from the extension popup.
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

        console.log("[Retro Vision] Message received:", message);

        if (!message || typeof message !== "object") {
            sendResponse({
                success: false,
                error: "Invalid message."
            });

            return;
        }

        // Process CRT settings.
        if (
            message.settings &&
            typeof message.settings === "object"
        ) {

            window.RetroVisionCRT?.updateSettings(message.settings);

        }

        // Process CRT toggle.
        if (typeof message.toggle === "boolean") {

            setCRTEnabled(message.toggle);

        }

        sendResponse({
            success: true,
            enabled: crtEnabled
        });

    });

    // Initialize video detection.
    if (window.RetroVisionVideoDetection) {

        window.RetroVisionVideoDetection.start({

            onVideoAdded: handleVideoAdded,

            onVideoRemoved: handleVideoRemoved

        });

    } else {

        console.error(
            "[Retro Vision] VideoDetection module not found."
        );

    }

    // Expose debugging information.
    window.RetroVision = {

        getVideos: () =>
            window.RetroVisionVideoDetection?.getVideos() || [],

        getVideoCount: () =>
            window.RetroVisionVideoDetection?.getVideoCount() || 0,

        isEnabled: () => crtEnabled

    };

})();
