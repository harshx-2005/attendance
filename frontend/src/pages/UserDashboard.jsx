import React, { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';
import { Camera, MapPin, LogOut, CheckCircle, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const UserDashboard = () => {
    const webcamRef = useRef(null);
    const [imgSrc, setImgSrc] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isCameraReady, setIsCameraReady] = useState(false);
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user'));

    const capture = useCallback(() => {
        if (!isCameraReady) {
            setError("Camera is still loading. Please wait.");
            return;
        }
        const imageSrc = webcamRef.current?.getScreenshot();
        if (imageSrc) {
            setImgSrc(imageSrc);
            setError('');
        } else {
            console.error("Failed to capture image. Webcam might not be ready.");
            setError("Failed to capture. Please try again or check permissions.");
        }
    }, [webcamRef, isCameraReady]);

    const retake = () => {
        setImgSrc(null);
        setMessage('');
        setError('');
        // We do not reset isCameraReady here, as the camera component persists
    };

    const handleLogout = () => {
        localStorage.removeItem('user');
        navigate('/');
    };

    const markAttendance = async (type) => {
        if (!imgSrc) {
            setError('Please capture a selfie first');
            return;
        }
        setLoading(true);
        setError('');
        setMessage('');

        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser');
            setLoading(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;

            try {
                // Convert base64 to blob
                const res = await fetch(imgSrc);
                const blob = await res.blob();
                const file = new File([blob], "attendance.jpg", { type: "image/jpeg" });

                const formData = new FormData();
                formData.append('userId', user.id);
                formData.append('type', type);
                formData.append('lat', latitude);
                formData.append('lng', longitude);
                formData.append('image', file);

                const response = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/attendance/mark`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });

                setMessage(response.data.message);
                setImgSrc(null); // Reset after success
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to mark attendance');
            } finally {
                setLoading(false);
            }
        }, (err) => {
            setError('Unable to retrieve your location. Please allow location access.');
            setLoading(false);
        });
    };

    return (
        <div className="min-h-screen bg-gray-900 text-white p-6">
            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
                            Hello, {user?.name}
                        </h1>
                        <p className="text-gray-400">Mark your attendance for today</p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition"
                    >
                        <LogOut className="h-5 w-5 text-red-400" />
                    </button>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                    {/* Camera Section */}
                    <div className="bg-gray-800 rounded-2xl p-4 shadow-xl border border-gray-700">
                        <div className="relative rounded-xl overflow-hidden aspect-video bg-black mb-4 flex items-center justify-center">
                            {imgSrc ? (
                                <img src={imgSrc} alt="captured" className="w-full h-full object-cover" />
                            ) : (
                                <>
                                    {!isCameraReady && (
                                        <div className="absolute z-10 text-purple-400 flex flex-col items-center">
                                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500 mb-2"></div>
                                            <span className="text-sm">Initializing Camera...</span>
                                        </div>
                                    )}
                                    <Webcam
                                        audio={false}
                                        ref={webcamRef}
                                        screenshotFormat="image/jpeg"
                                        width={1280}
                                        videoConstraints={{
                                            width: 1280,
                                            height: 720,
                                            facingMode: "user"
                                        }}
                                        mirrored={true}
                                        onUserMedia={() => {
                                            console.log("Webcam ready");
                                            setIsCameraReady(true);
                                        }}
                                        onUserMediaError={(err) => {
                                            console.error("Webcam Error:", err);
                                            setError("Camera access denied or not available. Please check browser permissions.");
                                        }}
                                        className={`w-full h-full object-cover transition-opacity duration-500 ${isCameraReady ? 'opacity-100' : 'opacity-0'}`}
                                    />
                                </>
                            )}
                        </div>

                        <div className="flex justify-center gap-4">
                            {!imgSrc ? (
                                <button
                                    onClick={capture}
                                    disabled={!isCameraReady}
                                    className={`px-6 py-2 rounded-full font-medium flex items-center gap-2 transition ${isCameraReady
                                        ? 'bg-purple-600 hover:bg-purple-500 text-white'
                                        : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                                        }`}
                                >
                                    <Camera className="h-4 w-4" />
                                    {isCameraReady ? 'Capture Selfie' : 'Loading...'}
                                </button>
                            ) : (
                                <button
                                    onClick={retake}
                                    className="px-6 py-2 bg-gray-600 hover:bg-gray-500 rounded-full font-medium transition"
                                >
                                    Retake
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Controls Section */}
                    <div className="flex flex-col justify-center space-y-6">
                        <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700">
                            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                                <MapPin className="h-5 w-5 text-green-400" />
                                Action Center
                            </h2>

                            {message && (
                                <div className="mb-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex items-center gap-2 text-green-400">
                                    <CheckCircle className="h-5 w-5" />
                                    {message}
                                </div>
                            )}

                            {error && (
                                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2 text-red-400">
                                    <XCircle className="h-5 w-5" />
                                    {error}
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    onClick={() => markAttendance('in')}
                                    disabled={loading}
                                    className="py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 rounded-xl font-bold shadow-lg transform active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Clock In
                                </button>
                                <button
                                    onClick={() => markAttendance('out')}
                                    disabled={loading}
                                    className="py-4 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 rounded-xl font-bold shadow-lg transform active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Clock Out
                                </button>
                            </div>
                            <p className="mt-4 text-xs text-gray-500 text-center">
                                Location access is required to mark attendance.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UserDashboard;
