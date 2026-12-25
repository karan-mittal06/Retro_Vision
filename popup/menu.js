
document.addEventListener("DOMContentLoaded", () => {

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

    // Preset configurations.
    const presets = {
        classic: {
            ...defaultSettings
        },

        trinitron: {
            intensity: 90,
            brightness: 55,
            contrast: 75,
            scanlineStrength: 65,
            curvature: 10,
            bloom: 55,
            noise: 5,
            chromaticAberration: 15
        },

        arcade: {
            intensity: 95,
            brightness: 60,
            contrast: 85,
            scanlineStrength: 90,
            curvature: 35,
            bloom: 65,
            noise: 20,
            chromaticAberration: 30
        },

        commodore: {
            intensity: 75,
            brightness: 45,
            contrast: 70,
            scanlineStrength: 80,
            curvature: 15,
            bloom: 35,
            noise: 15,
            chromaticAberration: 10
        },

        monochrome: {
            intensity: 85,
            brightness: 50,
            contrast: 80,
            scanlineStrength: 70,
            curvature: 20,
            bloom: 25,
            noise: 10,
            chromaticAberration: 0
        },

        terminal: {
            intensity: 90,
            brightness: 45,
            contrast: 90,
            scanlineStrength: 85,
            curvature: 10,
            bloom: 45,
            noise: 15,
            chromaticAberration: 5
        }
    };

    const crtToggle = document.getElementById("crtToggle");
    const presetSelect = document.getElementById("preset");
    const resetButton = document.getElementById("reset");

    const sliderIds = Object.keys(defaultSettings);

    // Read the current slider values.
    function getSettings() {
        const settings = {};

        sliderIds.forEach(id => {
            settings[id] = Number(
                document.getElementById(id).value
            );
        });

        return settings;
    }

    // Apply settings to the popup sliders.
    function applySettings(settings) {
        sliderIds.forEach(id => {
            document.getElementById(id).value = settings[id];
        });
    }

    // Send settings to the active tab.
    async function sendSettings() {
        try {
            const [tab] = await chrome.tabs.query({
                active: true,
                currentWindow: true
            });

            if (!tab?.id || !tab.url) {
                console.warn("[Retro Vision] No active tab found.");
                return;
            }

            // Only communicate with YouTube.
            const url = new URL(tab.url);

            if (
                url.protocol !== "https:" ||
                !(
                    url.hostname === "youtube.com" ||
                    url.hostname.endsWith(".youtube.com")
                )
            ) {
                console.warn("[Retro Vision] Not a supported YouTube page.");
                return;
            }

            const response = await chrome.tabs.sendMessage(tab.id, {
                toggle: crtToggle.checked,
                settings: getSettings()
            });

            console.log("[Retro Vision] Message delivered:", response);
        } catch (error) {
            console.error(
                "[Retro Vision] Message delivery failed:",
                error instanceof Error ? error.message : String(error)
            );
        }
    }

    // Handle preset selection.
    presetSelect.addEventListener("change", () => {
        const selectedPreset = presetSelect.value;
        const settings = presets[selectedPreset];

        if (!settings) {
            return;
        }

        applySettings(settings);
        sendSettings();
    });


    // Reset everything to default settings.
    resetButton.addEventListener("click", () => {
        applySettings(defaultSettings);

        presetSelect.value = "classic";

        crtToggle.checked = false;

        sendSettings();
    });

    crtToggle.addEventListener("change", sendSettings);

    sliderIds.forEach(id => {
        document.getElementById(id).addEventListener("input", sendSettings);
    });

});