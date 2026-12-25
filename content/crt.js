
(() => {

    const CRT = (() => {

        // All videos currently managed by Retro Vision.
        const videos = new Set();

        // Store overlay information for each video.
        const videoOverlays = new Map();
        const videoStyles = new Map();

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

                .retro-vision-video.retro-vision-active {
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
                    position: fixed;
                    pointer-events: none;
                    overflow: hidden;
                    z-index: 2147483647;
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
        function updateVideoCSSVariables(video) {
            video.style.setProperty(
                "--rv-brightness",
                `${0.5 + settings.brightness / 100}`
            );

            video.style.setProperty(
                "--rv-contrast",
                `${0.5 + settings.contrast / 100}`
            );

            video.style.setProperty(
                "--rv-intensity",
                `${settings.intensity / 50}`
            );

            video.style.setProperty(
                "--rv-curvature",
                `${settings.curvature / 5}px`
            );

            video.style.setProperty(
                "--rv-bloom",
                `${settings.bloom / 10}px`
            );
        }

        function updateOverlayCSSVariables(overlay) {
            overlay.style.setProperty(
                "--rv-scanline-opacity",
                `${settings.scanlineStrength / 100}`
            );

            overlay.style.setProperty(
                "--rv-curvature-opacity",
                `${settings.curvature / 100}`
            );

            overlay.style.setProperty(
                "--rv-curvature",
                `${settings.curvature / 5}px`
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

        function getOverlayRoot(video) {
            const fullscreenElement = document.fullscreenElement;

            if (fullscreenElement?.contains(video)) {
                return fullscreenElement;
            }

            return document.documentElement;
        }

        function positionOverlay(video, data) {
            const root = getOverlayRoot(video);

            if (!root) {
                return;
            }

            if (data.overlay.parentElement !== root) {
                root.appendChild(data.overlay);
            }

            const rect = video.getBoundingClientRect();
            data.overlay.style.top = `${rect.top}px`;
            data.overlay.style.left = `${rect.left}px`;
            data.overlay.style.width = `${rect.width}px`;
            data.overlay.style.height = `${rect.height}px`;
        }

        function updateOverlayPositions() {
            videoOverlays.forEach((data, video) => {
                if (video.isConnected) {
                    positionOverlay(video, data);
                }
            });
        }

        let positionUpdateScheduled = false;

        function scheduleOverlayPositionUpdate() {
            if (positionUpdateScheduled) {
                return;
            }

            positionUpdateScheduled = true;
            requestAnimationFrame(() => {
                positionUpdateScheduled = false;
                updateOverlayPositions();
            });
        }

        const resizeObserver = new ResizeObserver(scheduleOverlayPositionUpdate);
        const layoutObserver = new MutationObserver(scheduleOverlayPositionUpdate);
        window.addEventListener("resize", scheduleOverlayPositionUpdate);
        window.addEventListener("scroll", scheduleOverlayPositionUpdate, true);
        document.addEventListener("fullscreenchange", scheduleOverlayPositionUpdate);

        // Add an overlay without changing or wrapping YouTube's video container.
        function createOverlay(video) {
            if (videoOverlays.has(video)) {
                return;
            }

            if (!document.documentElement) {
                return;
            }

            injectStyles();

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

            updateOverlayCSSVariables(overlay);

            const data = { overlay };
            videoOverlays.set(video, data);
            if (videoOverlays.size === 1) {
                layoutObserver.observe(document.documentElement, {
                    childList: true,
                    subtree: true
                });
            }

            positionOverlay(video, data);
            resizeObserver.observe(video);

            console.log(
                "[Retro Vision CRT] Overlay created:",
                video
            );

        }


        // Remove the visual overlay.
        function removeOverlay(video) {
            const data = videoOverlays.get(video);

            if (!data) {
                return;
            }

            data.overlay.remove();
            resizeObserver.unobserve(video);
            videoOverlays.delete(video);
            if (videoOverlays.size === 0) {
                layoutObserver.disconnect();
            }
        }

        function captureVideoStyles(video) {
            const properties = [
                "--rv-brightness",
                "--rv-contrast",
                "--rv-intensity",
                "--rv-curvature",
                "--rv-bloom"
            ];

            return {
                hadEffectClass: video.classList.contains("retro-vision-video"),
                hadActiveClass: video.classList.contains("retro-vision-active"),
                properties: properties.map(name => ({
                    name,
                    value: video.style.getPropertyValue(name),
                    priority: video.style.getPropertyPriority(name)
                }))
            };
        }

        function restoreVideoStyles(video) {
            const original = videoStyles.get(video);

            if (!original) {
                return;
            }

            original.properties.forEach(({ name, value, priority }) => {
                if (value === "") {
                    video.style.removeProperty(name);
                } else {
                    video.style.setProperty(name, value, priority);
                }
            });

            if (!original.hadEffectClass) {
                video.classList.remove("retro-vision-video");
            }

            if (!original.hadActiveClass) {
                video.classList.remove("retro-vision-active");
            }

            videoStyles.delete(video);
        }

        // Apply CRT effect to a video.
        function applyEffect(video) {

            if (!video || !videos.has(video)) {
                return;
            }

            if (!video.isConnected) {
                return;
            }

            if (videoStyles.has(video)) {
                return;
            }

            injectStyles();
            videoStyles.set(video, captureVideoStyles(video));
            video.classList.add("retro-vision-video");
            video.classList.add("retro-vision-active");

            updateVideoCSSVariables(video);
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

            removeOverlay(video);
            restoreVideoStyles(video);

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

            // Update every video with an active effect.
            videoStyles.forEach((_, video) => {
                updateVideoCSSVariables(video);
            });

            videoOverlays.forEach(data => {
                updateOverlayCSSVariables(data.overlay);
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
