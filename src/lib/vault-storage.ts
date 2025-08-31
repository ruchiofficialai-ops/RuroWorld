
'use client';

// IMPORTANT: This uses localStorage, which is not secure for highly sensitive data.
// It's suitable for a "hidden" vault feature but not for true encryption or security.
// The data is stored in plain text on the user's device.

const VAULT_SETTINGS_KEY = 'ruro-vault-settings';

interface VaultSettings {
    pin: string | null;
    clicksToOpen: number;
}

const defaultSettings: VaultSettings = {
    pin: null,
    clicksToOpen: 5,
};

// Function to get settings from localStorage
export function getVaultSettings(): VaultSettings {
    if (typeof window === 'undefined') {
        return defaultSettings;
    }
    try {
        const settingsJson = localStorage.getItem(VAULT_SETTINGS_KEY);
        if (settingsJson) {
            return { ...defaultSettings, ...JSON.parse(settingsJson) };
        }
    } catch (error) {
        console.error("Failed to parse vault settings from localStorage", error);
    }
    return defaultSettings;
}

// Function to save settings to localStorage
export function saveVaultSettings(settings: Partial<VaultSettings>): void {
     if (typeof window === 'undefined') return;

    try {
        const currentSettings = getVaultSettings();
        const newSettings = { ...currentSettings, ...settings };
        localStorage.setItem(VAULT_SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (error) {
        console.error("Failed to save vault settings to localStorage", error);
    }
}

// Function to check if the PIN has been set up
export function hasVaultSetup(): boolean {
    const settings = getVaultSettings();
    return settings.pin !== null && settings.pin.length > 0;
}
