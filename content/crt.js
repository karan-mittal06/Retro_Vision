
(() => {

    const CRT = (() => {

        // All videos currently managed by Retro Vision.
        const videos = new Set();

        // Current CRT settings.
        const defaultSettings = {
            intensity: 80,
            brightness: 50,
            contrast: 60,
            scanlineStrength: 75,
            curvature: 20,
            bloom: 40,
            noise: 10,
            chromaticAberration: 25
        };

        let settings = { ...defaultSettings };
        let enabled = false;

        const STYLE_ID = "retro-vision-crt-styles";

        // Inject CRT CSS into the page.
        function injectStyles() {

            if (document.getElementById(STYLE_ID)) {
                return;
            }

            const style = document.createElement("style");
            style.id = STYLE_ID;

            style.textContent = `
                .retro-vision-wrapper {
                    position: relative !important;
                    display: inline-block !important;
                    overflow: hidden !important;
                    isolation: isolate !important;
                    max-width: 100% !important;
                }

                .retro-vision-video {
                    display: block !important;
                    filter:
                        brightness(var(--rv-brightness))
                        contrast(var(--rv-contrast))
                        saturate(var(--rv-intensity))
                        drop-shadow(0 0 var(--rv-bloom) rgba(100, 220, 255, 0.35));
                    transform: scale(var(--rv-curvature));
                    transform-origin: center;
                }

                .retro-vision-overlay {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    z-index: 10;
                    opacity: var(--rv-scanline-opacity);
                    background: repeating-linear-gradient(
                        to bottom,
                        rgba(0, 0, 0, 0.45) 0px,
                        rgba(0, 0, 0, 0.45) 1px,
                        transparent 1px,
                        transparent 3px
                    );
                }

                .retro-vision-noise {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    z-index: 11;
                    opacity: var(--rv-noise-opacity);
                    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E");
                }

                .retro-vision-chromatic {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    z-index: 9;
                    box-shadow:
                        inset 2px 0 rgba(255, 0, 0, var(--rv-chromatic-opacity)),
                        inset -2px 0 rgba(0, 100, 255, var(--rv-chromatic-opacity));
                }
            `;

            document.head.appendChild(style);
        }

        // Convert slider values into CSS values.
        function updateCSSVariables(wrapper) {

            wrapper.style.setProperty(
                "--rv-brightness",
                `${0.5 + settings.brightness / 100}`
            );

            wrapper.style.setProperty(
                "--rv-contrast",
                `${0.5 + settings.contrast / 100}`
            );

            wrapper.style.setProperty(
                "--rv-intensity",
                `${settings.intensity / 50}`
            );

            wrapper.style.setProperty(
                "--rv-scanline-opacity",
                `${settings.scanlineStrength / 100}`
            );

            wrapper.style.setProperty(
                "--rv-curvature",
                `${1 + settings.curvature / 100}`
            );

            wrapper.style.setProperty(
                "--rv-bloom",
                `${settings.bloom / 10}px`
            );

            wrapper.style.setProperty(
                "--rv-noise-opacity",
                `${settings.noise / 100}`
            );

            wrapper.style.setProperty(
                "--rv-chromatic-opacity",
                `${settings.chromaticAberration / 100}`
            );
        }

        // Create the CRT overlay elements.
        function createOverlay(wrapper) {

            const scanlines = document.createElement("div");
            scanlines.className = "retro-vision-overlay";

            const noise = document.createElement("div");
            noise.className = "retro-vision-noise";

            const chromatic = document.createElement("div");
            chromatic.className = "retro-vision-chromatic";

            wrapper.appendChild(scanlines);
            wrapper.appendChild(noise);
            wrapper.appendChild(chromatic);

        }

        // Apply CRT effect to a video.
        function applyEffect(video) {

            if (!video || !videos.has(video)) {
                return;
            }

            if (video.classList.contains("retro-vision-video")) {
                return;
            }

            injectStyles();

            // Wrap the video to contain the overlays.
            const wrapper = document.createElement("div");
            wrapper.className = "retro-vision-wrapper";

            video.parentNode.insertBefore(wrapper, video);
            wrapper.appendChild(video);

            video.classList.add("retro-vision-video");

            createOverlay(wrapper);
            updateCSSVariables(wrapper);

        }

        // Remove CRT effect from a video.
        function removeEffect(video) {

            if (!video) {
                return;
            }

            const wrapper = video.closest(".retro-vision-wrapper");

            if (!wrapper) {
                return;
            }

            video.classList.remove("retro-vision-video");

            // Restore the video to its original position.
            wrapper.parentNode.insertBefore(video, wrapper);

            wrapper.remove();

        }

        // Register a newly detected video.
        function registerVideo(video) {

            if (!(video instanceof HTMLVideoElement)) {
                return;
            }

            if (videos.has(video)) {
                return;
            }

            videos.add(video);

            console.log("[Retro Vision CRT] Video registered:", video);

            if (enabled) {
                applyEffect(video);
            }

        }

        // Unregister a removed video.
        function unregisterVideo(video) {

            if (!videos.has(video)) {
                return;
            }

            removeEffect(video);

            videos.delete(video);

            console.log("[Retro Vision CRT] Video unregistered:", video);

        }

        // Enable CRT effect.
        function enable() {

            enabled = true;

            videos.forEach(applyEffect);

            console.log("[Retro Vision CRT] Enabled.");

        }

        // Disable CRT effect.
        function disable() {

            enabled = false;

            videos.forEach(removeEffect);

            console.log("[Retro Vision CRT] Disabled.");

        }

        // Update CRT settings.
        function updateSettings(newSettings) {

            if (!newSettings || typeof newSettings !== "object") {
                return;
            }

            Object.keys(defaultSettings).forEach(key => {

                if (typeof newSettings[key] === "number") {

                    settings[key] = Math.max(
                        0,
                        Math.min(100, newSettings[key])
                    );

                }

            });

            videos.forEach(video => {

                const wrapper = video.closest(".retro-vision-wrapper");

                if (wrapper) {
                    updateCSSVariables(wrapper);
                }

            });

            console.log("[Retro Vision CRT] Settings updated:", settings);

        }

        // Public API.
        return {
            registerVideo,
            unregisterVideo,
            enable,
            disable,
            updateSettings,
            getVideos: () => [...videos],
            getSettings: () => ({ ...settings }),
            isEnabled: () => enabled
        };

    })();

    // Expose CRT functionality to content.js.
    window.RetroVisionCRT = CRT;

})();
