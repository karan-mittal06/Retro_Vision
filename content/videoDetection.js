
const VideoDetection = (() => {
    // Keeps track of every detected video element.
    const videos = new Set();

    let observer = null;

    let onVideoAdded = () => {};
    let onVideoRemoved = () => {};

    // Register a video only once.
    function registerVideo(video) {
        if (!(video instanceof HTMLVideoElement)) {
            return;
        }

        if (videos.has(video)) {
            return;
        }

        videos.add(video);

        console.log("[Retro Vision] Video detected:", video);

        onVideoAdded(video);
    }

    // Unregister a video.
    function unregisterVideo(video) {
        if (!videos.has(video)) {
            return;
        }

        videos.delete(video);

        console.log("[Retro Vision] Video removed:", video);

        onVideoRemoved(video);
    }

    // Scan an element and all its descendants for videos.
    function scanElement(element) {
        if (!(element instanceof Element)) {
            return;
        }

        // Check whether the element itself is a video.
        if (element instanceof HTMLVideoElement) {
            registerVideo(element);
        }

        // Check for videos nested inside the element.
        element.querySelectorAll("video").forEach(registerVideo);
    }

    // Perform the initial scan.
    function scanDocument() {
        document.querySelectorAll("video").forEach(registerVideo);

        console.log(
            `[Retro Vision] Initial scan complete. ${videos.size} video(s) found.`
        );
    }

    // Remove videos that are no longer in the document.
    function cleanupDisconnectedVideos() {
        for (const video of videos) {
            if (!video.isConnected) {
                unregisterVideo(video);
            }
        }
    }

    // Monitor dynamically added and removed elements.
    function observeDOM() {
        observer = new MutationObserver(mutations => {
            for (const mutation of mutations) {
                mutation.addedNodes.forEach(node => {
                    if (node instanceof Element) {
                        scanElement(node);
                    }
                });
            }

            // Runs after processing the entire mutation batch.
            // This prevents incorrectly removing videos moved elsewhere.
            cleanupDisconnectedVideos();
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    // Start video detection.
    function start(options = {}) {
        if (observer) {
            return;
        }

        onVideoAdded = options.onVideoAdded || (() => {});
        onVideoRemoved = options.onVideoRemoved || (() => {});

        // Observe first to avoid missing videos added during initialization.
        observeDOM();

        // Detect videos already present on the page.
        scanDocument();

        console.log("[Retro Vision] Video detection started.");
    }

    // Stop detection and unregister all tracked videos.
    function stop() {
        if (observer) {
            observer.disconnect();
            observer = null;
        }

        for (const video of [...videos]) {
            unregisterVideo(video);
        }

        console.log("[Retro Vision] Video detection stopped.");
    }

    // Return all currently detected videos.
    function getVideos() {
        return [...videos];
    }

    // Return the number of detected videos.
    function getVideoCount() {
        return videos.size;
    }

    return {
        start,
        stop,
        getVideos,
        getVideoCount
    };
})();

// Make the detector accessible to the other content scripts.
window.RetroVisionVideoDetection = VideoDetection;