import { useState, useRef, useEffect } from 'react';
import { Camera, Upload, X, RefreshCw, ScanLine, Package, Leaf, ImagePlus, Sparkles } from 'lucide-react';

const SAMPLES = [
    { src: '/samples/label-multigrain.jpg', label: 'Multigrain snack label' },
    { src: '/samples/label-snack.jpg', label: 'Snack nutrition label' },
];

// Phone photos can be 5-10 MB; shrink them before upload so analysis is quick on slow networks
const MAX_SIDE = 1600;
function shrinkImage(dataUrl) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
            if (scale === 1 && dataUrl.length < 1_500_000) return resolve(dataUrl);
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.88));
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
    });
}

export default function CameraModule({ onImageCapture, isAnalyzing }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [stream, setStream] = useState(null);
    const [capturedImage, setCapturedImage] = useState(null);
    const [error, setError] = useState(null);
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [mode, setMode] = useState('packed'); // 'packed' | 'fresh'
    const [isDragging, setIsDragging] = useState(false);

    // Keep the latest stream in a ref so the unmount cleanup can stop it
    const streamRef = useRef(null);
    useEffect(() => {
        streamRef.current = stream;
    }, [stream]);

    useEffect(() => {
        return () => {
            streamRef.current?.getTracks().forEach(track => track.stop());
        };
    }, []);

    useEffect(() => {
        if (stream && videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(e => console.error("Error playing video:", e));
        }
    }, [stream, isCameraActive]);

    const startCamera = async () => {
        try {
            if (!navigator.mediaDevices?.getUserMedia) {
                setError("This browser can't open the camera here. Use Upload instead.");
                return;
            }
            // Prefer the back camera on phones; laptops fall back to their webcam
            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }
            });
            setStream(mediaStream);
            setIsCameraActive(true);
            setError(null);
        } catch (err) {
            console.error("Error accessing camera:", err);
            setError("Could not access camera. Ensure permissions are granted and no other app is using it.");
        }
    };

    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
        setIsCameraActive(false);
    };

    const captureImage = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;

            // Ensure video is ready and has dimensions
            if (video.readyState !== 4) {
                console.warn("Video not ready for capture yet, readyState:", video.readyState);
                return;
            }

            if (video.videoWidth === 0 || video.videoHeight === 0) {
                console.error("Video dimensions are 0. Cannot capture.");
                return;
            }

            const context = canvas.getContext('2d');

            // Set canvas size to match video natural size
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            // Draw the current frame
            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            const imageDataUrl = canvas.toDataURL('image/jpeg', 0.9);

            // Validate output
            if (imageDataUrl === 'data:,') {
                console.error("Failed to capture image data");
                return;
            }

            setCapturedImage(imageDataUrl);
            onImageCapture(imageDataUrl, mode);
            stopCamera();
        }
    };

    const readFile = (file, scanMode = mode) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            setError('Please choose an image file (JPG or PNG).');
            return;
        }
        const reader = new FileReader();
        reader.onloadend = async () => {
            if (!reader.result) {
                setError('Could not read that image. Try another one.');
                return;
            }
            setError(null);
            const image = await shrinkImage(reader.result);
            setCapturedImage(image);
            onImageCapture(image, scanMode);
            stopCamera();
        };
        reader.readAsDataURL(file);
    };

    const handleFileUpload = (event) => {
        readFile(event.target.files?.[0]);
        event.target.value = '';
    };

    const handleDrop = (event) => {
        event.preventDefault();
        setIsDragging(false);
        readFile(event.dataTransfer.files?.[0]);
    };

    const trySample = async (src) => {
        try {
            const blob = await (await fetch(src)).blob();
            setMode('packed');
            readFile(new File([blob], src.split('/').pop(), { type: blob.type || 'image/jpeg' }), 'packed');
        } catch {
            setError('Could not load the sample image.');
        }
    };

    const clearImage = () => {
        setCapturedImage(null);
        onImageCapture(null);
        setError(null);
    };

    return (
        <div
            className="relative w-full h-full bg-transparent flex flex-col min-h-0"
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={(e) => { if (e.currentTarget === e.target) setIsDragging(false); }}
            onDrop={handleDrop}
        >
            {isDragging && (
                <div className="absolute inset-3 z-[60] rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-500/20 flex flex-col items-center justify-center text-white pointer-events-none">
                    <ImagePlus className="w-10 h-10 mb-2" />
                    <p className="font-semibold">Drop the photo to analyze it</p>
                </div>
            )}
            {/* Hidden Canvas for processing */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Scan Mode Toggle (Top Left) */}
            <div className="absolute top-4 left-4 z-50 bg-black/30 backdrop-blur-md rounded-xl p-1 flex border border-white/10 shadow-lg">
                <button
                    onClick={() => setMode('packed')}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'packed'
                        ? 'bg-indigo-500 text-white shadow-sm'
                        : 'text-gray-200 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Package className="w-4 h-4" /> Packed
                </button>
                <button
                    onClick={() => setMode('fresh')}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'fresh'
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'text-gray-200 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Leaf className="w-4 h-4" /> Fresh
                </button>
            </div>

            {/* Main Display Area */}
            <div className="flex-1 relative flex items-center justify-center min-h-0 overflow-hidden">
                {!capturedImage && !isCameraActive && (
                    <div className="text-center px-6 pt-20 pb-6 md:p-6 animate-in fade-in duration-300">
                        <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg border border-white/10 ring-1 ring-white/5 delay-75 duration-700 animate-pulse-slow">
                            <Camera className="w-10 h-10 text-white/80" />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">Ready to Scan</h3>
                        <p className="text-gray-200/80 max-w-xs mx-auto mb-8 text-lg font-light leading-relaxed">
                            {mode === 'fresh'
                                ? 'Take a photo of a fruit or vegetable to analyze.'
                                : 'Take a clear photo of the ingredients or nutrition table on a pack.'}
                            <span className="hidden md:inline"> Or drag a photo here.</span>
                        </p>
                        <div className="flex flex-wrap gap-3 md:gap-4 justify-center">
                            <button
                                onClick={startCamera}
                                className="flex items-center gap-2 px-8 py-3.5 bg-white text-indigo-900 hover:bg-gray-50 rounded-2xl font-bold transition-all shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95"
                            >
                                <Camera className="w-5 h-5" /> Open Camera
                            </button>
                            <label className="flex items-center gap-2 px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-semibold cursor-pointer transition-all border border-white/20 hover:border-white/40 backdrop-blur-md">
                                <Upload className="w-5 h-5" /> Upload
                                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                            </label>
                        </div>

                        {/* Samples, so anyone can try the app without food at hand */}
                        <div className="mt-8">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-300/80 mb-3 flex items-center justify-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5" /> No food nearby? Try a sample label
                            </p>
                            <div className="flex gap-3 justify-center">
                                {SAMPLES.map((sample) => (
                                    <button
                                        key={sample.src}
                                        onClick={() => trySample(sample.src)}
                                        title={sample.label}
                                        aria-label={`Analyze sample: ${sample.label}`}
                                        className="w-16 h-20 rounded-xl overflow-hidden border border-white/20 hover:border-indigo-300 hover:scale-105 transition-all shadow-lg bg-white"
                                    >
                                        <img src={sample.src} alt={sample.label} className="w-full h-full object-cover object-top" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {isCameraActive && !capturedImage && (
                    <div className="relative w-full h-full bg-black/50 rounded-2xl overflow-hidden shadow-2xl">
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-6">
                            <button
                                onClick={stopCamera}
                                aria-label="Close camera"
                                className="p-4 bg-gray-900/50 backdrop-blur text-white hover:bg-gray-800 rounded-full transition-all border border-white/10"
                            >
                                <X className="w-6 h-6" />
                            </button>
                            <button
                                onClick={captureImage}
                                aria-label="Take photo"
                                className="p-1 rounded-full border-4 border-white/50 hover:scale-105 transition-all shadow-[0_0_20px_rgba(255,255,255,0.3)]"
                            >
                                <div className="w-16 h-16 rounded-full bg-white border-4 border-transparent" />
                            </button>
                        </div>
                    </div>
                )}

                {capturedImage && (
                    <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-2xl">
                        <img src={capturedImage} alt="Captured" className="w-full h-full object-contain bg-black/20 backdrop-blur-xl" />
                        <div className="absolute top-4 right-4 flex gap-2">
                            <button
                                onClick={clearImage}
                                aria-label="Remove photo"
                                disabled={isAnalyzing}
                                className="p-2 bg-black/40 backdrop-blur rounded-lg text-white hover:bg-red-500/80 transition-all border border-white/10"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Status Status Overlay */}
                        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent">
                            <div className="flex items-center justify-between text-white">
                                <span className="text-sm font-medium flex items-center gap-2 bg-black/30 px-3 py-1 rounded-full border border-white/10 backdrop-blur">
                                    <ScanLine className="w-4 h-4 text-emerald-400" /> Image Captured
                                </span>
                                {isAnalyzing && (
                                    <span className="text-sm flex items-center gap-2 text-indigo-300 animate-pulse bg-indigo-900/30 px-3 py-1 rounded-full border border-indigo-500/30 backdrop-blur">
                                        <RefreshCw className="w-4 h-4 animate-spin" /> Analyzing...
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {error && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-500/90 text-white px-6 py-4 rounded-xl text-center backdrop-blur-md shadow-2xl border border-white/10">
                        <p>{error}</p>
                        <button onClick={() => setError(null)} className="mt-2 text-sm underline hover:text-red-100">Dismiss</button>
                    </div>
                )}
            </div>
        </div>
    );
}
