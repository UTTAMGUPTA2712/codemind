import React, { useEffect, useState } from 'react';
import { ollamaService } from '../services/OllamaService';
import { useSettings } from '../../settings/hooks/useSettings';
import { SetupFlow } from '../../onboarding/components/SetupFlow';
import { Download, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

interface ModelStatus {
    name: string;
    exists: boolean;
    isPulling: boolean;
    progress: number;
    status: string;
}

interface ModelManagerProps {
    onReady: () => void;
}

export const ModelManager: React.FC<ModelManagerProps> = ({ onReady }) => {
    const { settings } = useSettings();
    const [models, setModels] = useState<ModelStatus[]>([]);
    const [checking, setChecking] = useState(true);

    const checkModels = async () => {
        // If settings are not configured, we can't check yet
        if (!settings.chatModel || !settings.embeddingModel) {
            setChecking(false);
            return;
        }

        setChecking(true);
        try {
            const embedModel = settings.embeddingModel;
            const chatModel = settings.chatModel;

            const embedExists = await ollamaService.checkModelExists(embedModel);
            const chatExists = await ollamaService.checkModelExists(chatModel);

            setModels([
                { name: embedModel, exists: embedExists, isPulling: false, progress: 0, status: '' },
                { name: chatModel, exists: chatExists, isPulling: false, progress: 0, status: '' }
            ]);

            if (embedExists && chatExists) {
                onReady();
            }
        } catch (e) {
            console.error("Failed to check models", e);
        } finally {
            setChecking(false);
        }
    };

    useEffect(() => {
        checkModels();
    }, [settings.chatModel, settings.embeddingModel, onReady]);

    const handlePull = async (modelName: string) => {
        setModels(prev => prev.map(m => m.name === modelName ? { ...m, isPulling: true, status: 'Starting...' } : m));

        try {
            await ollamaService.pullModel(modelName, (progress, status) => {
                setModels(prev => prev.map(m => m.name === modelName ? { ...m, progress, status } : m));
            });

            setModels(prev => prev.map(m => m.name === modelName ? { ...m, isPulling: false, exists: true, status: 'Completed', progress: 100 } : m));

            // Check if all are now ready
            const currentModels = models.map(m => m.name === modelName ? { ...m, exists: true } : m);
            if (currentModels.every(m => m.exists)) {
                setTimeout(onReady, 1000); // Small delay to show completion
            }

        } catch (error) {
            console.error(`Failed to pull ${modelName}`, error);
            setModels(prev => prev.map(m => m.name === modelName ? { ...m, isPulling: false, status: 'Failed', exists: false } : m));
        }
    };

    // If no models configured, show Setup Flow
    if (!settings.chatModel || !settings.embeddingModel) {
        return <SetupFlow onComplete={checkModels} />;
    }

    if (checking) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
                <div className="text-center">
                    <Loader2 className="animate-spin h-8 w-8 mx-auto text-blue-500 mb-4" />
                    <p className="text-gray-500">Checking Ollama models...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl p-8 max-w-md w-full border border-gray-200 dark:border-gray-800">
                <h1 className="text-2xl font-bold mb-2 text-center text-gray-900 dark:text-white">Required Models</h1>
                <p className="text-gray-500 text-center mb-6 text-sm">CodeMind needs the following models to run locally.</p>

                <div className="space-y-4">
                    {models.map((model) => (
                        <div key={model.name} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-950">
                            <div className="flex items-center justify-between mb-3">
                                <span className="font-medium truncate mr-2 text-sm text-gray-900 dark:text-white" title={model.name}>
                                    {model.name}
                                </span>
                                {model.exists ? (
                                    <span className="flex items-center gap-1 text-green-600 text-xs font-semibold">
                                        <CheckCircle size={14} /> Ready
                                    </span>
                                ) : model.isPulling ? (
                                    <span className="flex items-center gap-1 text-blue-600 text-xs font-semibold">
                                        <Loader2 size={14} className="animate-spin" /> Pulling
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1 text-amber-600 text-xs font-semibold">
                                        <AlertCircle size={14} /> Missing
                                    </span>
                                )}
                            </div>

                            {!model.exists && !model.isPulling && (
                                <button
                                    onClick={() => handlePull(model.name)}
                                    className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-md text-sm transition-colors font-medium"
                                >
                                    <Download size={16} /> Download
                                </button>
                            )}

                            {model.isPulling && (
                                <div className="mt-2 text-xs text-gray-500">
                                    <div className="flex justify-between mb-1">
                                        <span className="truncate max-w-[150px]">{model.status}</span>
                                        <span>{model.progress}%</span>
                                    </div>
                                    <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                                        <div
                                            className="bg-blue-600 h-full transition-all duration-300"
                                            style={{ width: `${model.progress}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="mt-6 text-center">
                    <p className="text-xs text-gray-400">
                        Ensure Ollama is running at <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">localhost:11434</code>
                    </p>
                </div>
            </div>
        </div>
    );
};
