import React, { useState, useCallback } from 'react';
import { generateSpeech } from './services/geminiService';
import { pcmToWavBlob, decode } from './utils/audioUtils';
import { Spinner } from './components/Spinner';

const App: React.FC = () => {
    const [text, setText] = useState<string>('<speak>Hello! <break time="200ms" /> This is a demonstration of SSML. I can control my <emphasis>emphasis</emphasis>, <prosody rate="slow">speaking rate,</prosody> and <prosody pitch="high">pitch.</prosody></speak>');
    const [speed, setSpeed] = useState<number>(1.0);
    const [pitch, setPitch] = useState<number>(0.0);
    const [voice, setVoice] = useState<string>('Fenrir');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [audioURL, setAudioURL] = useState<string | null>(null);

    const availableVoices = [
        'Aether', 'Boreas', 'Charon', 'Chronos', 'Fenrir', 'Helios', 
        'Hyperion', 'Kore', 'Oceanus', 'Puck', 'Thanatos', 'Zephyr'
    ];

    const handleGenerateSpeech = useCallback(async () => {
        if (!text.trim()) {
            setError('Please enter some text to generate speech.');
            return;
        }
        
        setIsLoading(true);
        setError(null);
        if (audioURL) {
            URL.revokeObjectURL(audioURL);
            setAudioURL(null);
        }

        try {
            const base64Audio = await generateSpeech(text, speed, pitch, voice);
            if (!base64Audio) {
                throw new Error('Received empty audio data from the API.');
            }

            const pcmData = decode(base64Audio);
            // Gemini TTS provides 24kHz, 1-channel, 16-bit PCM audio
            const wavBlob = pcmToWavBlob(pcmData, 24000, 1, 16);
            const url = URL.createObjectURL(wavBlob);
            setAudioURL(url);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate speech: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    }, [text, audioURL, speed, pitch, voice]);

    const handlePreviewVoice = useCallback(async () => {
        setIsPreviewLoading(true);
        setError(null);

        try {
            const previewText = 'This is a test of the selected voice.';
            const base64Audio = await generateSpeech(previewText, speed, pitch, voice);

            if (!base64Audio) {
                throw new Error('Received empty audio data for preview.');
            }

            const pcmData = decode(base64Audio);
            const wavBlob = pcmToWavBlob(pcmData, 24000, 1, 16);
            const url = URL.createObjectURL(wavBlob);
            
            const audio = new Audio(url);
            audio.play();
            audio.onended = () => {
                URL.revokeObjectURL(url);
            };
            audio.onerror = () => {
                 console.error("Error playing preview audio.");
                 setError('Could not play the preview audio.');
                 URL.revokeObjectURL(url);
            }

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate voice preview: ${errorMessage}`);
        } finally {
            setIsPreviewLoading(false);
        }
    }, [speed, pitch, voice]);

    const isBusy = isLoading || isPreviewLoading;

    return (
        <main className="bg-gradient-to-br from-gray-900 to-slate-800 min-h-screen w-full flex items-center justify-center p-4 font-sans text-white">
            <div className="w-full max-w-2xl mx-auto">
                <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-6 md:p-8 border border-white/20">
                    <div className="text-center mb-6">
                        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300">
                            Bill's Voice TTS
                        </h1>
                        <p className="text-slate-400 mt-2">Powered by Gemini 2.5 Flash</p>
                    </div>
                    
                    <div className="space-y-6">
                        <div className="flex flex-col">
                            <label htmlFor="tts-input" className="mb-2 text-sm font-medium text-slate-300">
                                Enter your text (SSML supported)
                            </label>
                            <textarea
                                id="tts-input"
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                placeholder="Type something here... SSML is supported!"
                                className="w-full h-40 p-4 bg-slate-900/50 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 resize-none placeholder-slate-500"
                                disabled={isBusy}
                                aria-label="Text to speech input"
                            />
                        </div>

                        <div>
                            <label htmlFor="voice-select" className="mb-2 text-sm font-medium text-slate-300 block">
                                Voice
                            </label>
                            <div className="flex items-center gap-x-2">
                                <select
                                    id="voice-select"
                                    value={voice}
                                    onChange={(e) => setVoice(e.target.value)}
                                    disabled={isBusy}
                                    className="w-full p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                                    aria-label="Select a voice"
                                >
                                    {availableVoices.map((v) => (
                                        <option key={v} value={v} className="bg-slate-800 text-white">{v}</option>
                                    ))}
                                </select>
                                <button
                                    onClick={handlePreviewVoice}
                                    disabled={isBusy}
                                    className="flex-shrink-0 w-28 flex items-center justify-center bg-teal-600 hover:bg-teal-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold py-2.5 px-4 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-teal-500"
                                    aria-label={`Preview ${voice} voice`}
                                >
                                    {isPreviewLoading ? <Spinner /> : 'Preview'}
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                            <div>
                                <label htmlFor="speed-slider" className="mb-2 text-sm font-medium text-slate-300 flex justify-between items-center">
                                    <span>Speed</span>
                                    <span className="text-xs font-mono bg-slate-800 px-2 py-1 rounded">{speed.toFixed(1)}</span>
                                </label>
                                <input
                                    id="speed-slider"
                                    type="range"
                                    min="0.5"
                                    max="2.0"
                                    step="0.1"
                                    value={speed}
                                    onChange={(e) => setSpeed(parseFloat(e.target.value))}
                                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                    disabled={isBusy}
                                    aria-label="Speech speed control"
                                />
                            </div>
                            <div>
                                <label htmlFor="pitch-slider" className="mb-2 text-sm font-medium text-slate-300 flex justify-between items-center">
                                    <span>Pitch</span>
                                    <span className="text-xs font-mono bg-slate-800 px-2 py-1 rounded">{pitch.toFixed(1)}</span>
                                </label>
                                <input
                                    id="pitch-slider"
                                    type="range"
                                    min="-20.0"
                                    max="20.0"
                                    step="1"
                                    value={pitch}
                                    onChange={(e) => setPitch(parseFloat(e.target.value))}
                                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                    disabled={isBusy}
                                    aria-label="Speech pitch control"
                                />
                            </div>
                        </div>

                        <button
                            onClick={handleGenerateSpeech}
                            disabled={isBusy || !text.trim()}
                            className="w-full flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-blue-500 transform hover:scale-105 active:scale-100 disabled:scale-100"
                        >
                            {isLoading ? (
                                <>
                                    <Spinner />
                                    <span>Generating Audio...</span>
                                </>
                            ) : (
                                'Generate Speech'
                            )}
                        </button>

                        {error && (
                            <div role="alert" className="bg-red-500/20 border border-red-500 text-red-300 px-4 py-3 rounded-lg text-center">
                                <p>{error}</p>
                            </div>
                        )}

                        {audioURL && (
                            <div className="mt-6 flex flex-col items-center">
                                <h3 className="text-lg font-semibold mb-3">Generated Audio</h3>
                                <audio controls src={audioURL} className="w-full rounded-lg shadow-inner bg-slate-800">
                                    Your browser does not support the audio element.
                                </audio>
                            </div>
                        )}
                    </div>
                </div>
                 <footer className="text-center mt-6 text-slate-500 text-sm">
                    <p>&copy; {new Date().getFullYear()} AI Voice Generator. All rights reserved.</p>
                </footer>
            </div>
        </main>
    );
};

export default App;