import React, { useEffect, useState } from 'react';
import { useSettings } from '../hooks/useSettings';
import { ollamaService } from '../../indexing/services/OllamaService';
import { X, Settings, Check } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { clsx } from 'clsx';

export const SettingsModal: React.FC = () => {
    const { settings, updateSettings } = useSettings();
    const [models, setModels] = useState<string[]>([]);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (open) {
            ollamaService.listModels().then(setModels);
        }
    }, [open]);

    return (
        <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
                <button className="p-2 text-gray-400 hover:text-gray-100 hover:bg-gray-800 rounded-lg transition-colors" title="Settings">
                    <Settings size={20} />
                </button>
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 animate-in fade-in duration-200" />
                <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 p-6 z-50 animate-in zoom-in-95 duration-200">
                    <div className="flex items-center justify-between mb-6">
                        <Dialog.Title className="text-xl font-bold">Settings</Dialog.Title>
                        <Dialog.Close className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                            <X size={20} />
                        </Dialog.Close>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Chat Model
                            </label>
                            <div className="relative">
                                <select
                                    value={settings.chatModel}
                                    onChange={(e) => updateSettings({ chatModel: e.target.value })}
                                    className="w-full appearance-none bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                >
                                    {models.map(model => (
                                        <option key={model} value={model}>{model}</option>
                                    ))}
                                </select>
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                                    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </div>
                            </div>
                            <p className="mt-2 text-xs text-gray-500">
                                Choose a smaller model (e.g., <code>qwen2.5:1.5b</code>) for better performance on older hardware.
                            </p>
                        </div>

                        {/* Theme Toggle could go here */}
                    </div>

                    <div className="mt-8 flex justify-end">
                        <Dialog.Close asChild>
                            <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
                                Done
                            </button>
                        </Dialog.Close>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
};
