import React, { useState } from 'react';
import { SetupFlow } from '../../onboarding/components/SetupFlow';
import { X, Settings } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';

export const SettingsModal: React.FC = () => {
    const [open, setOpen] = useState(false);

    return (
        <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
                <button className="p-2 text-gray-400 hover:text-gray-100 hover:bg-gray-800 rounded-lg transition-colors" title="Settings">
                    <Settings size={20} />
                </button>
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 animate-in fade-in duration-200" />
                <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 p-6 z-50 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
                    <div className="flex items-center justify-between mb-2">
                        <Dialog.Title className="text-xl font-bold">Settings</Dialog.Title>
                        <Dialog.Close className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                            <X size={20} />
                        </Dialog.Close>
                    </div>

                    <p className="text-sm text-gray-500 mb-6">Manage your hardware profile and AI models.</p>

                    <SetupFlow variant="settings" onComplete={() => setOpen(false)} />

                    <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center">
                        <button
                            onClick={() => {
                                localStorage.removeItem('codemind-settings');
                                window.location.reload();
                            }}
                            className="px-3 py-1.5 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 rounded text-xs font-medium transition-colors"
                        >
                            Reset Application Data
                        </button>

                        <p className="text-[10px] text-gray-400">
                            v0.1.0 • Local AI Powered
                        </p>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
};
