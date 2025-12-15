import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LogOut, MapPin, Calendar, Clock, User, Download, Eye, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
    const [attendance, setAttendance] = useState([]);
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [previewImage, setPreviewImage] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchAttendance();
    }, [date]);

    const formatTime = (timeString) => {
        if (!timeString) return '--';
        const [hours, minutes, seconds] = timeString.split(':');
        const date = new Date();
        // Server sends UTC time (e.g. Render), so set it as UTC
        date.setUTCHours(hours);
        date.setUTCMinutes(minutes);
        date.setUTCSeconds(seconds);
        // Display in user's local timezone
        return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    };

    const fetchAttendance = async () => {
        try {
            const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/attendance/reports?date=${date}`);
            setAttendance(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('user');
        navigate('/');
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 font-sans relative">
            {/* Image Preview Modal */}
            {previewImage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <button
                        onClick={() => setPreviewImage(null)}
                        className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
                    >
                        <X className="h-6 w-6" />
                    </button>
                    <div className="max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl border border-gray-700">
                        <img
                            src={previewImage}
                            alt="Preview"
                            className="w-full h-full object-contain"
                        />
                    </div>
                </div>
            )}
            {/* Header */}
            <nav className="bg-gray-800/50 backdrop-blur-xl border-b border-gray-700 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-tr from-purple-600 to-indigo-600 rounded-lg shadow-lg">
                            <Clock className="h-6 w-6 text-white" />
                        </div>
                        <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-400">
                            Admin Portal
                        </h1>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-all duration-200 border border-transparent hover:border-gray-700"
                    >
                        <LogOut className="h-5 w-5" />
                        <span className="font-medium">Sign Out</span>
                    </button>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Filters Section */}
                <div className="bg-gray-800/40 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-gray-700/50 mb-8 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-4 bg-gray-900/50 p-2 pl-4 pr-2 rounded-xl border border-gray-700 w-full md:w-auto">
                        <Calendar className="h-5 w-5 text-purple-400" />
                        <span className="text-gray-400 font-medium whitespace-nowrap">Date:</span>
                        <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="bg-transparent border-none text-white focus:ring-0 w-full outline-none [&::-webkit-calendar-picker-indicator]:invert"
                        />
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-400 bg-gray-900/30 px-4 py-2 rounded-lg border border-gray-700/30">
                        <span>Records for:</span>
                        <span className="font-semibold text-purple-300">
                            {new Date(date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                        <span className="ml-2 px-2 py-0.5 bg-gray-700 rounded text-xs text-gray-300">
                            {attendance.length} Total
                        </span>
                    </div>
                </div>

                {/* Table Section */}
                <div className="bg-gray-800/40 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-700/50 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-700/50">
                            <thead>
                                <tr className="bg-gray-900/50 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                                    <th className="px-6 py-4">Employee</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-center">Clock In</th>
                                    <th className="px-6 py-4 text-center">Clock Out</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-700/50 bg-transparent">
                                {attendance.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="px-6 py-12 text-center text-gray-500 flex flex-col items-center justify-center gap-3">
                                            <div className="p-3 bg-gray-800 rounded-full">
                                                <Calendar className="h-8 w-8 text-gray-600" />
                                            </div>
                                            <p>No records found for this date.</p>
                                        </td>
                                    </tr>
                                ) : (
                                    attendance.map((record) => {
                                        const isAbsent = !record.in_time;

                                        const handleDownload = async (url, filename) => {
                                            try {
                                                const response = await fetch(url);
                                                const blob = await response.blob();
                                                const urlBlob = window.URL.createObjectURL(blob);
                                                const link = document.createElement('a');
                                                link.href = urlBlob;
                                                link.download = filename;
                                                document.body.appendChild(link);
                                                link.click();
                                                document.body.removeChild(link);
                                                window.URL.revokeObjectURL(urlBlob);
                                            } catch (error) {
                                                console.error('Download failed:', error);
                                                window.open(url, '_blank');
                                            }
                                        };

                                        return (
                                            <tr key={record.user_id || record.id} className="hover:bg-white/5 transition-colors duration-150 group">
                                                {/* Employee Column */}
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <div className="h-10 w-10 flex-shrink-0 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow-lg">
                                                            {record.name.charAt(0).toUpperCase()}
                                                        </div>
                                                        <div className="ml-4">
                                                            <div className="text-sm font-semibold text-white">{record.name}</div>
                                                            <div className="text-xs text-gray-400">{record.email}</div>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Status Column */}
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {isAbsent ? (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]">
                                                            Absent
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-500/10 text-green-400 border border-green-500/20 shadow-[0_0_10px_rgba(34,197,94,0.1)]">
                                                            Present
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Clock In Column */}
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {isAbsent ? (
                                                        <div className="text-center py-4 bg-gray-900/20 rounded-xl border border-dashed border-gray-700/50 mx-auto max-w-[280px]">
                                                            <span className="text-sm text-gray-500 italic">-- Not Clocked In --</span>
                                                        </div>
                                                    ) : (
                                                        <div className="bg-gray-900/40 rounded-xl p-3 border border-gray-700/30 flex items-center justify-between gap-4 max-w-[280px] mx-auto hover:border-purple-500/30 transition-colors">
                                                            <div className="flex flex-col">
                                                                <span className="text-lg font-bold text-white tracking-tight">{formatTime(record.in_time)}</span>
                                                                <a
                                                                    href={`https://www.google.com/maps?q=${record.in_location_lat},${record.in_location_lng}`}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors mt-1"
                                                                >
                                                                    <MapPin className="h-3 w-3" />
                                                                    View Location
                                                                </a>
                                                            </div>
                                                            {record.in_image && (
                                                                <div className="relative group/img">
                                                                    <img
                                                                        src={record.in_image.startsWith('http') ? record.in_image : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/uploads/${record.in_image}`}
                                                                        alt="In"
                                                                        className="h-14 w-14 rounded-lg object-cover border-2 border-gray-600 group-hover/img:border-purple-500 transition-all shadow-md"
                                                                    />
                                                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                                                                        <button
                                                                            onClick={() => setPreviewImage(record.in_image.startsWith('http') ? record.in_image : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/uploads/${record.in_image}`)}
                                                                            className="p-1.5 bg-white/20 hover:bg-white/40 rounded-full transition-colors text-white"
                                                                            title="Preview"
                                                                        >
                                                                            <Eye className="h-3.5 w-3.5" />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleDownload(
                                                                                record.in_image.startsWith('http') ? record.in_image : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/uploads/${record.in_image}`,
                                                                                `in-${record.name}-${date}.jpg`
                                                                            )}
                                                                            className="p-1.5 bg-white/20 hover:bg-white/40 rounded-full transition-colors text-white"
                                                                            title="Download"
                                                                        >
                                                                            <Download className="h-3.5 w-3.5" />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>

                                                {/* Clock Out Column */}
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {isAbsent || !record.out_time ? (
                                                        <div className="text-center py-4 bg-gray-900/20 rounded-xl border border-dashed border-gray-700/50 mx-auto max-w-[280px]">
                                                            <span className="text-sm text-gray-500 italic">
                                                                {isAbsent ? '--' : '-- Not Clocked Out --'}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="bg-gray-900/40 rounded-xl p-3 border border-gray-700/30 flex items-center justify-between gap-4 max-w-[280px] mx-auto hover:border-pink-500/30 transition-colors">
                                                            <div className="flex flex-col">
                                                                <span className="text-lg font-bold text-white tracking-tight">{formatTime(record.out_time)}</span>
                                                                <a
                                                                    href={`https://www.google.com/maps?q=${record.out_location_lat},${record.out_location_lng}`}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors mt-1"
                                                                >
                                                                    <MapPin className="h-3 w-3" />
                                                                    View Location
                                                                </a>
                                                            </div>
                                                            {record.out_image && (
                                                                <div className="relative group/img">
                                                                    <img
                                                                        src={record.out_image.startsWith('http') ? record.out_image : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/uploads/${record.out_image}`}
                                                                        alt="Out"
                                                                        className="h-14 w-14 rounded-lg object-cover border-2 border-gray-600 group-hover/img:border-pink-500 transition-all shadow-md"
                                                                    />
                                                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                                                                        <button
                                                                            onClick={() => setPreviewImage(record.out_image.startsWith('http') ? record.out_image : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/uploads/${record.out_image}`)}
                                                                            className="p-1.5 bg-white/20 hover:bg-white/40 rounded-full transition-colors text-white"
                                                                            title="Preview"
                                                                        >
                                                                            <Eye className="h-3.5 w-3.5" />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleDownload(
                                                                                record.out_image.startsWith('http') ? record.out_image : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/uploads/${record.out_image}`,
                                                                                `out-${record.name}-${date}.jpg`
                                                                            )}
                                                                            className="p-1.5 bg-white/20 hover:bg-white/40 rounded-full transition-colors text-white"
                                                                            title="Download"
                                                                        >
                                                                            <Download className="h-3.5 w-3.5" />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AdminDashboard;
