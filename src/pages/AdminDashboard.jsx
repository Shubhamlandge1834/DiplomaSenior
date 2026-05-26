import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function AdminDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('users'); // users, payments, alerts

    // Data States
    const [users, setUsers] = useState([]);
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(false);

    // Alert State
    const [alertTarget, setAlertTarget] = useState('normal');
    const [alertMessage, setAlertMessage] = useState('');
    const [alertStatus, setAlertStatus] = useState('');

    // Sorting
    const [sortBy, setSortBy] = useState('created_at');
    const [sortOrder, setSortOrder] = useState('DESC');

    // Detail Modal
    const [selectedUser, setSelectedUser] = useState(null);
    const [userDetails, setUserDetails] = useState(null);

    // Knowledge Base State
    const [files, setFiles] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [training, setTraining] = useState(false);
    const [uploadFile, setUploadFile] = useState(null);
    const [newText, setNewText] = useState({ title: '', content: '' });

    // Test Chatbot State
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [chatLoading, setChatLoading] = useState(false);

    useEffect(() => {
        if (activeTab === 'users') fetchUsers();
        if (activeTab === 'payments') fetchPayments();
        if (activeTab === 'knowledgeBase') fetchFiles();
    }, [activeTab, sortBy, sortOrder]);

    async function fetchUsers() {
        setLoading(true);
        try {
            const res = await fetch(`/api/admin/users?sortBy=${sortBy}&order=${sortOrder}`, { credentials: 'include' });
            if (!res.ok) throw new Error('Failed');
            const data = await res.json();
            setUsers(data.users || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    async function fetchPayments() {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/payments', { credentials: 'include' });
            const data = await res.json();
            setPayments(data.payments || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    async function sendAlert(e) {
        e.preventDefault();
        setAlertStatus('Sending...');
        try {
            const res = await fetch('/api/admin/alert', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ targetGroup: alertTarget, message: alertMessage })
            });
            if (res.ok) {
                setAlertStatus('Alert Sent Successfully!');
                setAlertMessage('');
            } else {
                setAlertStatus('Failed to send alert.');
            }
        } catch (e) {
            setAlertStatus('Error sending alert.');
        }
    }

    async function openUserDetails(userId) {
        try {
            const res = await fetch('/api/admin/user-details', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ userId })
            });
            const data = await res.json();
            setUserDetails(data);
            setSelectedUser(userId);
        } catch (e) {
            console.error(e);
        }
    }

    async function fetchFiles() {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/files', { credentials: 'include' });
            if (!res.ok) throw new Error('Failed');
            const data = await res.json();
            setFiles(data.files || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    async function handleUpload(e) {
        e.preventDefault();
        if (!uploadFile) return;
        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', uploadFile);

            const res = await fetch('/api/admin/upload', {
                method: 'POST',
                credentials: 'include',
                body: formData
            });

            if (res.ok) {
                const data = await res.json();
                setUploadFile(null);
                fetchFiles();
                alert(data.message || 'File uploaded successfully!');
            } else {
                const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
                console.error('Upload error:', res.status, errorData);
                alert(`Upload failed: ${errorData.error || errorData.detail || res.statusText}`);
            }
        } catch (e) {
            console.error('Upload exception:', e);
            alert(`Error uploading file: ${e.message}`);
        } finally {
            setUploading(false);
        }
    }

    async function handleAddText() {
        if (!newText.title || !newText.content) return;
        setUploading(true);
        try {
            const res = await fetch('/api/admin/add-text', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(newText)
            });
            if (res.ok) {
                setNewText({ title: '', content: '' });
                fetchFiles();
                alert('Text saved successfully!');
            } else {
                alert('Failed to save text.');
            }
        } catch (e) {
            console.error(e);
        } finally {
            setUploading(false);
        }
    }

    async function handleDeleteFile(filename) {
        if (!window.confirm(`Are you sure you want to delete ${filename}?`)) return;
        try {
            const res = await fetch(`/api/admin/files/${filename}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (res.ok) {
                fetchFiles();
            } else {
                alert('Failed to delete file.');
            }
        } catch (e) {
            console.error(e);
        }
    }

    async function handleTrain() {
        setTraining(true);
        try {
            const res = await fetch('/api/admin/train', {
                method: 'POST',
                credentials: 'include'
            });
            if (res.ok) {
                alert('Training/Re-indexing completed successfully!');
            } else {
                alert('Training failed.');
            }
        } catch (e) {
            console.error(e);
            alert('Error connecting to server.');
        } finally {
            setTraining(false);
        }
    }

    async function handleSendMessage(e) {
        e.preventDefault();
        if (!chatInput.trim()) return;

        const userMessage = { role: 'user', content: chatInput };
        setChatMessages(prev => [...prev, userMessage]);
        setChatInput('');
        setChatLoading(true);

        try {
            const res = await fetch('http://localhost:8000/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: chatInput })
            });

            if (res.ok) {
                const data = await res.json();
                const botMessage = { role: 'assistant', content: data.response || 'No response' };
                setChatMessages(prev => [...prev, botMessage]);
            } else {
                const botMessage = { role: 'assistant', content: 'Error: Failed to get response from chatbot' };
                setChatMessages(prev => [...prev, botMessage]);
            }
        } catch (e) {
            console.error(e);
            const botMessage = { role: 'assistant', content: `Error: ${e.message}` };
            setChatMessages(prev => [...prev, botMessage]);
        } finally {
            setChatLoading(false);
        }
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-10">
            {/* Header */}
            <div className="bg-white shadow">
                <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
                        <p className="text-gray-500">Welcome, {user?.fullName || 'Admin'}</p>
                    </div>
                    <button
                        onClick={async () => { await logout(); navigate('/login'); }}
                        className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg"
                    >
                        Logout
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="max-w-7xl mx-auto px-4 mt-6">
                <div className="flex space-x-4 border-b border-gray-200">
                    {['users', 'payments', 'alerts', 'knowledgeBase', 'testChatbot'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`py-3 px-6 font-medium text-sm transition-colors ${activeTab === tab
                                ? 'border-b-2 border-blue-600 text-blue-600'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            {tab === 'testChatbot' ? 'Test Chatbot' : tab === 'knowledgeBase' ? 'Knowledge Base' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {/* Content */}
            <div className="max-w-7xl mx-auto px-4 mt-6">
                {activeTab === 'users' && (
                    <div className="bg-white rounded-xl shadow p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold">Registered Users ({users.length})</h2>
                            <div className="flex gap-2">
                                <select
                                    className="border rounded p-2"
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                >
                                    <option value="created_at">Date Joined</option>
                                    <option value="marks">Marks</option>
                                    <option value="passing_year">Passing Year</option>
                                    <option value="premium">Premium Status</option>
                                </select>
                                <select
                                    className="border rounded p-2"
                                    value={sortOrder}
                                    onChange={(e) => setSortOrder(e.target.value)}
                                >
                                    <option value="DESC">Descending</option>
                                    <option value="ASC">Ascending</option>
                                </select>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-100 border-b">
                                        <th className="p-3">Name</th>
                                        <th className="p-3">Email</th>
                                        <th className="p-3">Mobile</th>
                                        <th className="p-3">Marks (%)</th>
                                        <th className="p-3">Passing Year</th>
                                        <th className="p-3">Status</th>
                                        <th className="p-3">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map(u => (
                                        <tr key={u.id} className="border-b hover:bg-gray-50">
                                            <td className="p-3">{u.full_name}</td>
                                            <td className="p-3">{u.email}</td>
                                            <td className="p-3">{u.mobile}</td>
                                            <td className="p-3">{u.percentage || '-'}</td>
                                            <td className="p-3">{u.passing_year || '-'}</td>
                                            <td className="p-3">{u.diploma_status || '-'}</td>
                                            <td className="p-3">
                                                <button
                                                    onClick={() => openUserDetails(u.id)}
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    Detail
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'payments' && (
                    <div className="bg-white rounded-xl shadow p-6">
                        <h2 className="text-xl font-bold mb-4">Payment History ({payments.length})</h2>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-100 border-b">
                                        <th className="p-3">User</th>
                                        <th className="p-3">Plan</th>
                                        <th className="p-3">Amount</th>
                                        <th className="p-3">Date</th>
                                        <th className="p-3">Status</th>
                                        <th className="p-3">Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {payments.map(p => (
                                        <tr key={p.id} className="border-b hover:bg-gray-50">
                                            <td className="p-3">
                                                <div className="font-semibold">{p.full_name}</div>
                                                <div className="text-xs text-gray-500">{p.email}</div>
                                            </td>
                                            <td className="p-3">{p.plan_name}</td>
                                            <td className="p-3">₹{p.amount}</td>
                                            <td className="p-3">{new Date(p.created_at).toLocaleDateString()}</td>
                                            <td className="p-3">
                                                <span className={`px-2 py-1 rounded-full text-xs ${p.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                                    {p.status}
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                <button
                                                    onClick={() => openUserDetails(p.user_id)}
                                                    className="bg-gray-200 px-3 py-1 rounded text-sm hover:bg-gray-300"
                                                >
                                                    View Details
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'alerts' && (
                    <div className="bg-white rounded-xl shadow p-6 max-w-2xl mx-auto">
                        <h2 className="text-xl font-bold mb-6">Send Alert / Notification</h2>
                        <form onSubmit={sendAlert} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Target Group</label>
                                <select
                                    className="w-full border rounded-lg p-3"
                                    value={alertTarget}
                                    onChange={(e) => setAlertTarget(e.target.value)}
                                >
                                    <option value="normal">All Normal Users</option>
                                    <option value="subscription">Premium/Subscribed Users</option>
                                    <option value="passing_year">Sorted by Passing Year (Recent)</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Message Content</label>
                                <textarea
                                    className="w-full border rounded-lg p-3 h-32"
                                    placeholder="Type your alert message here..."
                                    value={alertMessage}
                                    onChange={(e) => setAlertMessage(e.target.value)}
                                    required
                                ></textarea>
                            </div>

                            <button
                                type="submit"
                                className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition"
                            >
                                Send Alert
                            </button>

                            {alertStatus && (
                                <div className={`p-4 rounded-lg text-center ${alertStatus.includes('Error') || alertStatus.includes('Failed') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                                    {alertStatus}
                                </div>
                            )}
                        </form>
                    </div>
                )}

                {activeTab === 'knowledgeBase' && (
                    <div className="bg-white rounded-xl shadow p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold">Knowledge Base Management</h2>
                            <button
                                onClick={handleTrain}
                                disabled={training}
                                className={`px-4 py-2 rounded-lg text-white font-bold transition ${training ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'}`}
                            >
                                {training ? 'Training...' : 'Train / Re-index Model'}
                            </button>
                        </div>

                        {/* Upload Section */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                            <div className="border p-4 rounded-xl bg-gray-50">
                                <h3 className="font-bold mb-3">Upload File (PDF, TXT)</h3>
                                <form onSubmit={handleUpload} className="space-y-4">
                                    <input
                                        type="file"
                                        accept=".pdf,.txt,.ppt,.pptx"
                                        onChange={(e) => setUploadFile(e.target.files[0])}
                                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    />
                                    <button
                                        type="submit"
                                        disabled={!uploadFile || uploading}
                                        className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                                    >
                                        {uploading ? 'Uploading...' : 'Upload File'}
                                    </button>
                                </form>
                            </div>

                            <div className="border p-4 rounded-xl bg-gray-50">
                                <h3 className="font-bold mb-3">Add Raw Text</h3>
                                <div className="space-y-3">
                                    <input
                                        type="text"
                                        placeholder="Title (filename)"
                                        className="w-full border p-2 rounded"
                                        value={newText.title}
                                        onChange={e => setNewText({ ...newText, title: e.target.value })}
                                    />
                                    <textarea
                                        placeholder="Content..."
                                        className="w-full border p-2 rounded h-24"
                                        value={newText.content}
                                        onChange={e => setNewText({ ...newText, content: e.target.value })}
                                    ></textarea>
                                    <button
                                        onClick={handleAddText}
                                        disabled={uploading || !newText.title || !newText.content}
                                        className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        {uploading ? 'Saving...' : 'Save Text'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* File List */}
                        <h3 className="font-bold mb-3">Existing Files ({files.length})</h3>
                        <div className="overflow-x-auto border rounded-lg">
                            <table className="w-full text-left">
                                <thead className="bg-gray-100 border-b">
                                    <tr>
                                        <th className="p-3">Filename</th>
                                        <th className="p-3 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {files.map((file, idx) => (
                                        <tr key={idx} className="border-b hover:bg-gray-50">
                                            <td className="p-3">{file}</td>
                                            <td className="p-3 text-right">
                                                <button
                                                    onClick={() => handleDeleteFile(file)}
                                                    className="text-red-500 hover:text-red-700 hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {files.length === 0 && (
                                        <tr>
                                            <td colSpan="2" className="p-6 text-center text-gray-500">No files found locally.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'testChatbot' && (
                    <div className="bg-white rounded-xl shadow p-6 max-w-4xl mx-auto">
                        <h2 className="text-xl font-bold mb-6">Test Chatbot</h2>

                        {/* Chat Messages */}
                        <div className="border rounded-lg p-4 h-96 overflow-y-auto mb-4 bg-gray-50">
                            {chatMessages.length === 0 ? (
                                <div className="text-center text-gray-500 mt-20">
                                    <p className="text-lg">No messages yet</p>
                                    <p className="text-sm">Send a message to test the chatbot</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {chatMessages.map((msg, idx) => (
                                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`max-w-[70%] rounded-lg p-3 ${msg.role === 'user'
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-gray-200 text-gray-900'
                                                }`}>
                                                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                            </div>
                                        </div>
                                    ))}
                                    {chatLoading && (
                                        <div className="flex justify-start">
                                            <div className="bg-gray-200 text-gray-900 rounded-lg p-3">
                                                <p className="text-sm">Typing...</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Chat Input */}
                        <form onSubmit={handleSendMessage} className="flex gap-2">
                            <input
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                placeholder="Type your message to test the chatbot..."
                                className="flex-1 border rounded-lg p-3"
                                disabled={chatLoading}
                            />
                            <button
                                type="submit"
                                disabled={chatLoading || !chatInput.trim()}
                                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                            >
                                {chatLoading ? 'Sending...' : 'Send'}
                            </button>
                        </form>

                        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-sm text-blue-800">
                                <strong>Tip:</strong> This chatbot uses the knowledge base you've uploaded. Try asking questions about the documents you've added!
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* User Detail Modal */}
            {selectedUser && userDetails && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 relative">
                        <button
                            onClick={() => { setSelectedUser(null); setUserDetails(null); }}
                            className="absolute top-4 right-4 text-gray-500 hover:text-black text-xl"
                        >
                            ✕
                        </button>
                        <h2 className="text-2xl font-bold mb-6">User Details</h2>

                        <div className="space-y-6">
                            {/* Contact Details Section */}
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-5 rounded-xl border border-blue-200">
                                <h3 className="font-bold text-gray-800 mb-4 text-lg flex items-center">
                                    <span className="mr-2">📞</span> Contact Details
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-white p-3 rounded-lg">
                                        <span className="text-gray-500 text-sm block mb-1">Full Name</span>
                                        <div className="font-semibold text-gray-900">{userDetails.user.full_name || 'N/A'}</div>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg">
                                        <span className="text-gray-500 text-sm block mb-1">Mobile Number</span>
                                        <div className="font-semibold text-gray-900">{userDetails.user.mobile || 'N/A'}</div>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg">
                                        <span className="text-gray-500 text-sm block mb-1">Email Address</span>
                                        <div className="font-semibold text-gray-900 break-all">{userDetails.user.email || 'N/A'}</div>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg">
                                        <span className="text-gray-500 text-sm block mb-1">Registered On</span>
                                        <div className="font-semibold text-gray-900">{new Date(userDetails.user.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                                    </div>
                                    {userDetails.user.referral_code && (
                                        <div className="bg-white p-3 rounded-lg">
                                            <span className="text-gray-500 text-sm block mb-1">Referral Code</span>
                                            <div className="font-semibold text-gray-900">{userDetails.user.referral_code}</div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Academic Profile Section */}
                            {userDetails.profile && (
                                <div className="bg-blue-50 p-5 rounded-xl border border-blue-200">
                                    <h3 className="font-bold text-blue-800 mb-4 text-lg flex items-center">
                                        <span className="mr-2">🎓</span> Academic Profile
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="bg-white p-3 rounded-lg">
                                            <span className="text-blue-600 text-sm block mb-1">Diploma College</span>
                                            <div className="font-semibold text-gray-900">{userDetails.profile.diploma_college || 'N/A'}</div>
                                        </div>
                                        <div className="bg-white p-3 rounded-lg">
                                            <span className="text-blue-600 text-sm block mb-1">Diploma Status</span>
                                            <div className="font-semibold text-gray-900">{userDetails.profile.diploma_status || 'N/A'}</div>
                                        </div>
                                        <div className="bg-white p-3 rounded-lg">
                                            <span className="text-blue-600 text-sm block mb-1">Percentage</span>
                                            <div className="font-semibold text-gray-900">{userDetails.profile.percentage ? `${userDetails.profile.percentage}%` : 'N/A'}</div>
                                        </div>
                                        <div className="bg-white p-3 rounded-lg">
                                            <span className="text-blue-600 text-sm block mb-1">Passing Year</span>
                                            <div className="font-semibold text-gray-900">{userDetails.profile.passing_year || 'N/A'}</div>
                                        </div>
                                        <div className="bg-white p-3 rounded-lg">
                                            <span className="text-blue-600 text-sm block mb-1">Category</span>
                                            <div className="font-semibold text-gray-900">{userDetails.profile.category || 'N/A'}</div>
                                        </div>
                                        <div className="bg-white p-3 rounded-lg">
                                            <span className="text-blue-600 text-sm block mb-1">Gender</span>
                                            <div className="font-semibold text-gray-900">{userDetails.profile.gender || 'N/A'}</div>
                                        </div>
                                        {userDetails.profile.tenth_marks && (
                                            <div className="bg-white p-3 rounded-lg">
                                                <span className="text-blue-600 text-sm block mb-1">10th Marks</span>
                                                <div className="font-semibold text-gray-900">{userDetails.profile.tenth_marks}/500</div>
                                            </div>
                                        )}
                                        {userDetails.profile.tenth_roll_no && (
                                            <div className="bg-white p-3 rounded-lg">
                                                <span className="text-blue-600 text-sm block mb-1">10th Roll Number</span>
                                                <div className="font-semibold text-gray-900">{userDetails.profile.tenth_roll_no}</div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div>
                                <h3 className="font-bold text-gray-700 mb-2">Payment History</h3>
                                {userDetails.payments && userDetails.payments.length > 0 ? (
                                    <table className="w-full text-sm">
                                        <thead className="bg-gray-100">
                                            <tr>
                                                <th className="p-2 text-left">Plan</th>
                                                <th className="p-2 text-left">Amount</th>
                                                <th className="p-2 text-left">ID</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {userDetails.payments.map(p => (
                                                <tr key={p.id} className="border-b">
                                                    <td className="p-2">{p.plan_name}</td>
                                                    <td className="p-2">₹{p.amount}</td>
                                                    <td className="p-2 text-xs font-mono">{p.razorpay_payment_id}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                ) : (
                                    <p className="text-gray-500 italic">No payments found.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
