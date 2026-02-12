import React, { useState } from 'react';
import { useSettings } from '../../settings/hooks/useSettings';
import { ollamaService } from '../../indexing/services/OllamaService';
import { Download, Cpu, HardDrive, Zap, CheckCircle, AlertCircle } from 'lucide-react';

interface HardwareTier {
    id: 'low' | 'mid' | 'high';
    name: string;
    description: string;
    ram: string;
    chatModel: string;
    embeddingModel: string;
}

const TIERS: HardwareTier[] = [
    {
        id: 'low',
        name: 'Entry Level',
        description: 'Best for older laptops or limited RAM.',
        ram: '8GB RAM',
        chatModel: 'qwen2.5-coder:1.5b',
        embeddingModel: 'nomic-embed-text',
    },
    {
        id: 'mid',
        name: 'Mid Range',
        description: 'Good balance of speed and capability.',
        ram: '16GB RAM',
        chatModel: 'qwen2.5-coder:7b',
        embeddingModel: 'nomic-embed-text',
    },
    {
        id: 'high',
        name: 'High End',
        description: 'Maximum capability for complex coding tasks.',
        ram: '32GB+ RAM',
        chatModel: 'qwen2.5-coder:14b',
        embeddingModel: 'nomic-embed-text',
    },
];

interface SetupFlowProps {
    onComplete: () => void;
    variant?: 'onboarding' | 'settings';
}

export const SetupFlow: React.FC<SetupFlowProps> = ({ onComplete, variant = 'onboarding' }) => {
    const { updateSettings } = useSettings();
    const [step, setStep] = useState<'select' | 'download'>('select');
    const [selectedTier, setSelectedTier] = useState<HardwareTier | null>(null);
    const [downloadStatus, setDownloadStatus] = useState<{ [key: string]: { progress: number; status: string; done: boolean } }>({});
    const [error, setError] = useState<string | null>(null);

    const handleSelect = (tier: HardwareTier) => {
        setSelectedTier(tier);
    };

    const checkConnection = async () => {
        try {
            // Timeout after 5 seconds
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Timeout')), 5000)
            );

            await Promise.race([
                ollamaService.listModels(),
                timeoutPromise
            ]);
            return true;
        } catch (e) {
            console.error('Ollama connection check failed:', e);
            return false;
        }
    };

    const startDownload = async () => {
        if (!selectedTier) return;

        // Reset state
        setError(null);
        setStep('download');

        const isConnected = await checkConnection();
        if (!isConnected) {
            setError('Could not connect to Ollama. Ensure it is running at localhost:11434');
            return;
        }

        const models = [selectedTier.chatModel, selectedTier.embeddingModel];

        // Initialize status
        const initialStatus: typeof downloadStatus = {};
        models.forEach(m => initialStatus[m] = { progress: 0, status: 'Pending', done: false });
        setDownloadStatus(initialStatus);

        try {

            // Download models sequentially to avoid overwhelming Ollama

            for (const model of models) {
                setDownloadStatus(prev => ({ ...prev, [model]: { ...prev[model], status: 'Starting...' } }));

                // Check if exists first
                const exists = await ollamaService.checkModelExists(model);
                if (exists) {
                    setDownloadStatus(prev => ({ ...prev, [model]: { progress: 100, status: 'Already installed', done: true } }));
                    continue;
                }

                await ollamaService.pullModel(model, (progress, status) => {
                    setDownloadStatus(prev => ({
                        ...prev,
                        [model]: { progress, status, done: false }
                    }));
                });

                setDownloadStatus(prev => ({ ...prev, [model]: { progress: 100, status: 'Completed', done: true } }));
            }

            // All done
            updateSettings({
                chatModel: selectedTier.chatModel,
                embeddingModel: selectedTier.embeddingModel,
            });

            setTimeout(() => {
                onComplete();
            }, 1000);

        } catch (err) {
            console.error('Setup failed', err);
            setError('Failed to download models. Please ensure Ollama is running and check console for details.');
            // Do NOT reset to select, let user see error and retry
        }
    };

    const handleRetry = () => {
        setStep('select');
        setError(null);
    };

    if (step === 'download' && selectedTier) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
                <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-xl shadow-xl p-8 border border-gray-200 dark:border-gray-800">
                    <h2 className="text-2xl font-bold mb-6 text-center text-gray-900 dark:text-white">Setting up CodeMind</h2>

                    <div className="space-y-6">
                        {Object.entries(downloadStatus).map(([model, status]) => (
                            <div key={model} className="space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="font-medium text-gray-700 dark:text-gray-300">{model}</span>
                                    <span className="text-gray-500">{status.done ? 'Ready' : `${status.progress}%`}</span>
                                </div>
                                <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all duration-300 ${status.done ? 'bg-green-500' : 'bg-blue-600'}`}
                                        style={{ width: `${status.progress}%` }}
                                    />
                                </div>
                                <p className="text-xs text-gray-400 truncate">{status.status}</p>
                            </div>
                        ))}
                    </div>

                    {error && (
                        <div className="mt-6">
                            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3 mb-4">
                                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                            </div>
                            <div className="flex gap-3 justify-center">
                                <button
                                    onClick={startDownload}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                                >
                                    Retry Download
                                </button>
                                <button
                                    onClick={handleRetry}
                                    className="px-4 py-2 bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-300 dark:hover:bg-gray-700"
                                >
                                    Back to Selection
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }
    return (
        <div className={`flex flex-col items-center justify-center ${variant === 'onboarding' ? 'min-h-screen bg-gray-50 dark:bg-gray-950 p-6' : 'p-0'}`}>
            <div className={`w-full ${variant === 'onboarding' ? 'max-w-4xl' : ''}`}>

                {variant === 'onboarding' && (
                    <div className="text-center mb-12">
                        <h1 className="text-4xl font-bold mb-4 text-gray-900 dark:text-white">Welcome to CodeMind</h1>
                        <p className="text-xl text-gray-600 dark:text-gray-400">Choose your setup based on your hardware capabilities.</p>
                    </div>
                )}

                <div className={`grid gap-4 mb-8 ${variant === 'onboarding' ? 'md:grid-cols-3 gap-6 mb-12' : 'grid-cols-1 md:grid-cols-3'}`}>
                    {TIERS.map((tier) => (
                        <button
                            key={tier.id}
                            onClick={() => handleSelect(tier)}
                            className={`relative text-left rounded-xl border-2 transition-all duration-200 hover:shadow-md
                                ${variant === 'onboarding' ? 'p-6' : 'p-4'}
                                ${selectedTier?.id === tier.id
                                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20'
                                    : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-blue-400'
                                }`}
                        >
                            {selectedTier?.id === tier.id && (
                                <div className={`absolute text-blue-600 ${variant === 'onboarding' ? 'top-4 right-4' : 'top-2 right-2'}`}>
                                    <CheckCircle size={variant === 'onboarding' ? 24 : 18} />
                                </div>
                            )}

                            <div className="mb-3">
                                {tier.id === 'low' && <Cpu className={`${variant === 'onboarding' ? 'w-8 h-8' : 'w-6 h-6'} text-green-500`} />}
                                {tier.id === 'mid' && <HardDrive className={`${variant === 'onboarding' ? 'w-8 h-8' : 'w-6 h-6'} text-blue-500`} />}
                                {tier.id === 'high' && <Zap className={`${variant === 'onboarding' ? 'w-8 h-8' : 'w-6 h-6'} text-purple-500`} />}
                            </div>

                            <h3 className={`${variant === 'onboarding' ? 'text-xl' : 'text-lg'} font-bold mb-1 text-gray-900 dark:text-white`}>{tier.name}</h3>
                            <div className="inline-block px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-[10px] font-semibold mb-3 text-gray-700 dark:text-gray-300">
                                {tier.ram}
                            </div>
                            <p className="text-gray-600 dark:text-gray-400 text-xs mb-4 min-h-[32px]">
                                {tier.description}
                            </p>

                            <div className="space-y-1 text-[10px] text-gray-500 border-t border-gray-100 dark:border-gray-800 pt-3">
                                <div className="flex justify-between">
                                    <span>Chat:</span>
                                    <span className="font-mono text-gray-700 dark:text-gray-300 text-right w-2/3 truncate">{tier.chatModel}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Embed:</span>
                                    <span className="font-mono text-gray-700 dark:text-gray-300 text-right w-2/3 truncate">{tier.embeddingModel}</span>
                                </div>
                            </div>
                        </button>
                    ))}
                </div>

                <div className="flex justify-center">
                    <button
                        onClick={startDownload}
                        disabled={!selectedTier}
                        className={`
                            flex items-center gap-2 rounded-lg font-semibold transition-all
                            ${variant === 'onboarding' ? 'px-8 py-3 text-lg' : 'px-6 py-2.5 text-sm w-full justify-center'}
                            ${selectedTier
                                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-blue-500/25'
                                : 'bg-gray-200 dark:bg-gray-800 text-gray-400 cursor-not-allowed'
                            }
                        `}
                    >
                        <Download size={variant === 'onboarding' ? 20 : 16} />
                        {variant === 'onboarding' ? 'Download & Setup' : 'Apply Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
};