import { useState, useEffect } from 'react';

const SETTINGS_KEY = 'codemind-settings';

export interface AppSettings {
    chatModel: string;
    embeddingModel: string;
    theme: 'light' | 'dark' | 'system';
}

const DEFAULT_SETTINGS: AppSettings = {
    chatModel: 'qwen2.5-coder:14b', // Default fallback
    embeddingModel: 'nomic-embed-text',
    theme: 'dark',
};

export function useSettings() {
    const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

    useEffect(() => {
        const saved = localStorage.getItem(SETTINGS_KEY);
        if (saved) {
            try {
                setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
            } catch (e) {
                console.error('Failed to parse settings', e);
            }
        }
    }, []);

    const updateSettings = (newSettings: Partial<AppSettings>) => {
        setSettings(prev => {
            const updated = { ...prev, ...newSettings };
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
            return updated;
        });
    };

    return { settings, updateSettings };
}
