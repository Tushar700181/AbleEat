import { useState, useRef, useEffect } from 'react';
import { Camera, Upload, X, RefreshCw, ScanLine } from 'lucide-react';

export default function CameraModule({ onImageCapture, isAnalyzing }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [stream, setStream] = useState(null);
    const [capturedImage, setCapturedImage] = useState(null);
    const [error, setError] = useState(null);
    const [isCameraActive, setIsCameraActive] = useState(false);

    useEffect(() => {
        return () => {
            stopCamera();
        };
    }, []);

    const startCamera = async () => {
        try {
            // Try with environment camera first, if fails, fallback to default (handled by browser usually, but let's be generic)
            // Removing facingMode constraint for broad compatibility on desktop/mobile
            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: true
            });
            setStream(mediaStream);
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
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
            const context = canvas.getContext('2d');

            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            const imageDataUrl = canvas.toDataURL('image/png');
            setCapturedImage(imageDataUrl);
            onImageCapture(imageDataUrl);
            stopCamera();
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setCapturedImage(reader.result);
                onImageCapture(reader.result);
                stopCamera();
            };
            reader.readAsDataURL(file);
        }
    };

    const clearImage = () => {
        setCapturedImage(null);
        onImageCapture(null);
        setError(null);
    };

    return (
        <div className="relative w-full h-full bg-transparent flex flex-col">
            {/* Hidden Canvas for processing */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Main Display Area */}
            <div className="flex-1 relative flex items-center justify-center">
                {!capturedImage && !isCameraActive && (
                    <div className="text-center p-6 animate-in fade-in duration-300">
                        <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg border border-white/10 ring-1 ring-white/5 delay-75 duration-700 animate-pulse-slow">
                            <Camera className="w-10 h-10 text-white/80" />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">Ready to Scan</h3>
                        <p className="text-gray-200/80 max-w-xs mx-auto mb-8 text-lg font-light leading-relaxed">
                            Take a photo of food or a nutritional label to analyze ingredients.
                        </p>
                        <div className="flex gap-4 justify-center">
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
                                className="p-4 bg-gray-900/50 backdrop-blur text-white hover:bg-gray-800 rounded-full transition-all border border-white/10"
                            >
                                <X className="w-6 h-6" />
                            </button>
                            <button
                                onClick={captureImage}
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
