
(() => {

    const CRT = (() => {

        // All videos currently managed by Retro Vision.
        const videos = new Set();

        // Store overlay information for each video.
        const videoOverlays = new Map();

        // Default CRT settings.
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

        // Inject CRT styles.
        function injectStyles() {

            if (document.getElementById(STYLE_ID)) {
                return;
            }

            const style = document.createElement("style");
            style.id = STYLE_ID;

            style.textContent = `

                /* Video image adjustments */

                .retro-vision-video {
                    filter:
                        brightness(var(--rv-brightness))
                        contrast(var(--rv-contrast))
                        saturate(var(--rv-intensity))
                        drop-shadow(
                            0 0 var(--rv-bloom)
                            rgba(100, 220, 255, 0.35)
                        ) !important;

                    border-radius: var(--rv-curvature);
                }


                /* Common overlay container */

                .retro-vision-overlay-container {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    pointer-events: none;
                    overflow: hidden;
                    z-index: 5;
                }


                /* Scanlines */

                .retro-vision-scanlines {
                    position: absolute;
                    inset: 0;

                    background: repeating-linear-gradient(
                        to bottom,
                        rgba(0, 0, 0, 0.45) 0px,
                        rgba(0, 0, 0, 0.45) 1px,
                        transparent 1px,
                        transparent 3px
                    );

                    opacity: var(--rv-scanline-opacity);
                }


                /* Analog noise */

                .retro-vision-noise {
                    position: absolute;
                    inset: 0;

                    background-image: url(
                        "data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E"
                    );

                    opacity: var(--rv-noise-opacity);
                }


                /* Chromatic edge effect */

                .retro-vision-chromatic {
                    position: absolute;
                    inset: 0;

                    box-shadow:
                        inset 2px 0 rgba(
                            255, 0, 0,
                            var(--rv-chromatic-opacity)
                        ),
                        inset -2px 0 rgba(
                            0, 100, 255,
                            var(--rv-chromatic-opacity)
                        );
                }


                /* Screen curvature approximation and vignette */

                .retro-vision-vignette {
                    position: absolute;
                    inset: 0;

                    border-radius: var(--rv-curvature);

                    background: radial-gradient(
                        ellipse at center,
                        transparent 55%,
                        rgba(0, 0, 0, 0.45) 100%
                    );

                    opacity: var(--rv-curvature-opacity);
                }

            `;

            document.head.appendChild(style);

        }


        // Convert slider values into CSS variables.
        function updateCSSVariables(overlay, video) {

            overlay.style.setProperty(
                "--rv-brightness",
                `${0.5 + settings.brightness / 100}`
            );

            overlay.style.setProperty(
                "--rv-contrast",
                `${0.5 + settings.contrast / 100}`
            );

            overlay.style.setProperty(
                "--rv-intensity",
                `${settings.intensity / 50}`
            );

            overlay.style.setProperty(
                "--rv-scanline-opacity",
                `${settings.scanlineStrength / 100}`
            );

            overlay.style.setProperty(
                "--rv-curvature",
                `${settings.curvature / 5}px`
            );

            overlay.style.setProperty(
                "--rv-curvature-opacity",
                `${settings.curvature / 100}`
            );

            overlay.style.setProperty(
                "--rv-bloom",
                `${settings.bloom / 10}px`
            );

            overlay.style.setProperty(
                "--rv-noise-opacity",
                `${settings.noise / 100}`
            );

            overlay.style.setProperty(
                "--rv-chromatic-opacity",
                `${settings.chromaticAberration / 100}`
            );

        }


        // Create visual overlays inside the existing video container.
        function createOverlay(video) {

            const host = video.parentElement;

            if (!host) {
                console.warn(
                    "[Retro Vision CRT] Video has no parent container:",
                    video
                );

                return;
            }

            // Avoid creating duplicate overlays.
            if (videoOverlays.has(video)) {
                return;
            }

            injectStyles();

            // Preserve the host's original inline position.
            const originalPosition = {
                value: host.style.getPropertyValue("position"),
                priority: host.style.getPropertyPriority("position")
            };

            // Absolute overlays need a positioned containing block.
            if (getComputedStyle(host).position === "static") {
                host.style.setProperty("position", "relative", "important");
            }

            const overlay = document.createElement("div");

            overlay.className = "retro-vision-overlay-container";
            overlay.setAttribute("data-retro-vision", "true");

            // Create individual CRT layers.
            const scanlines = document.createElement("div");
            scanlines.className = "retro-vision-scanlines";

            const noise = document.createElement("div");
            noise.className = "retro-vision-noise";

            const chromatic = document.createElement("div");
            chromatic.className = "retro-vision-chromatic";

            const vignette = document.createElement("div");
            vignette.className = "retro-vision-vignette";

            overlay.appendChild(scanlines);
            overlay.appendChild(noise);
            overlay.appendChild(chromatic);
            overlay.appendChild(vignette);

            // Add overlay without moving the video.
            host.appendChild(overlay);

            // Apply visual settings.
            updateCSSVariables(overlay, video);

            videoOverlays.set(video, {
                host,
                overlay,
                originalPosition
            });

            console.log(
                "[Retro Vision CRT] Overlay created:",
                video
            );

        }


        // Remove visual overlays and restore host positioning.
        function removeOverlay(video) {

            const data = videoOverlays.get(video);

            if (!data) {
                return;
            }

            const {
                host,
                overlay,
                originalPosition
            } = data;

            overlay.remove();

            // Restore the original inline position only if we changed it.
            if (
                originalPosition.value === "" &&
                originalPosition.priority === ""
            ) {
                host.style.removeProperty("position");
            } else {
                host.style.setProperty(
                    "position",
                    originalPosition.value,
                    originalPosition.priority
                );
            }

            videoOverlays.delete(video);

        }


        // Apply CRT effect to a video.
        function applyEffect(video) {

            if (!video || !videos.has(video)) {
                return;
            }

            if (!video.isConnected) {
                return;
            }

            if (video.classList.contains("retro-vision-video")) {
                return;
            }

            injectStyles();

            video.classList.add("retro-vision-video");

            createOverlay(video);

            console.log(
                "[Retro Vision CRT] Effect applied:",
                video
            );

        }


        // Remove CRT effect from a video.
        function removeEffect(video) {

            if (!video) {
                return;
            }

            video.classList.remove("retro-vision-video");

            removeOverlay(video);

            console.log(
                "[Retro Vision CRT] Effect removed:",
                video
            );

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

            console.log(
                "[Retro Vision CRT] Video registered:",
                video
            );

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

            console.log(
                "[Retro Vision CRT] Video unregistered:",
                video
            );

        }


        // Enable CRT effect.
        function enable() {

            if (enabled) {
                return;
            }

            enabled = true;

            videos.forEach(applyEffect);

            console.log("[Retro Vision CRT] Enabled.");

        }


        // Disable CRT effect.
        function disable() {

            if (!enabled) {
                return;
            }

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

                if (
                    typeof newSettings[key] === "number" &&
                    Number.isFinite(newSettings[key])
                ) {

                    settings[key] = Math.max(
                        0,
                        Math.min(100, newSettings[key])
                    );

                }

            });

            // Update every active video.
            videoOverlays.forEach((data, video) => {

                updateCSSVariables(data.overlay, video);

            });

            console.log(
                "[Retro Vision CRT] Settings updated:",
                settings
            );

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
