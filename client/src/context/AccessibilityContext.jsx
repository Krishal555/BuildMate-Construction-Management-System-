import React, { createContext, useState, useEffect } from "react";

export const AccessibilityContext = createContext();

export const AccessibilityProvider = ({ children }) => {
    const [settings, setSettings] = useState(() => {
        const saved = localStorage.getItem("accessibility_settings");
        return saved ? JSON.parse(saved) : {
            darkMode: true,
            highContrast: false,
            fontSize: "medium", // small, medium, large
            animations: true,
        };
    });

    useEffect(() => {
        localStorage.setItem("accessibility_settings", JSON.stringify(settings));
        applySettings(settings);
    }, [settings]);

    const applySettings = (s) => {
        const root = document.documentElement;

        // Dark Mode
        if (s.darkMode) {
            root.classList.add("dark");
        } else {
            root.classList.remove("dark");
        }

        // High Contrast
        if (s.highContrast) {
            root.classList.add("high-contrast");
        } else {
            root.classList.remove("high-contrast");
        }

        // Font Size
        root.classList.remove("text-sz-small", "text-sz-medium", "text-sz-large");
        root.classList.add(`text-sz-${s.fontSize}`);
    };

    const updateSettings = (newSettings) => {
        setSettings(prev => ({ ...prev, ...newSettings }));
    };

    return (
        <AccessibilityContext.Provider value={{ settings, updateSettings }}>
            {children}
        </AccessibilityContext.Provider>
    );
};
