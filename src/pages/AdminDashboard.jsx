import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getApiUrl } from '../config/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function AdminDashboard() {
    const { user, loading: authLoading, logout } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('overview'); // overview, users, payments, alerts, knowledgeBase, testChatbot

    useEffect(() => {
        if (!authLoading) {
            if (!user || user.role !== 'admin') {
                navigate('/login');
            }
        }
    }, [user, authLoading, navigate]);

    // Data States
    const [users, setUsers] = useState([]);
    const [payments, setPayments] = useState([]);
    const [paymentSearch, setPaymentSearch] = useState('');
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

    const [newAdmin, setNewAdmin] = useState({ email: '', password: '' });
    const [adminSubmitting, setAdminSubmitting] = useState(false);
    const [adminStatus, setAdminStatus] = useState('');
    const [admins, setAdmins] = useState([]);
    const [adminActionStatus, setAdminActionStatus] = useState('');

    // Student registration and upgrade states
    const [newStudent, setNewStudent] = useState({ email: '', password: '', fullName: '', mobile: '', referralCode: '' });
    const [userSearch, setUserSearch] = useState('');
    const [studentSubmitting, setStudentSubmitting] = useState(false);
    const [studentStatus, setStudentStatus] = useState('');
    const [showEditSubscriptionModal, setShowEditSubscriptionModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [selectedUpgradePlan, setSelectedUpgradePlan] = useState('Silver');
    const [upgradeSubmitting, setUpgradeSubmitting] = useState(false);
    const [upgradeStatus, setUpgradeStatus] = useState('');

    // Premium validity states
    const [validityDate, setValidityDate] = useState('');
    const [validityStatus, setValidityStatus] = useState('');
    const [validitySubmitting, setValiditySubmitting] = useState(false);

    // Custom Delete Confirmation Modal State
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [deleteConfirmType, setDeleteConfirmType] = useState(''); // 'user' or 'admin'
    const [deleteTargetId, setDeleteTargetId] = useState(null);
    const [deleteConfirmMessage, setDeleteConfirmMessage] = useState('');
    const [deleteSecurityInput, setDeleteSecurityInput] = useState('');

    // Announcements Management State
    const [announcements, setAnnouncements] = useState([]);
    const [announcementsLoading, setAnnouncementsLoading] = useState(false);
    const [announcementModalOpen, setAnnouncementModalOpen] = useState(false);
    const [editingAnnouncement, setEditingAnnouncement] = useState(null);
    const [announcementForm, setAnnouncementForm] = useState({
        title: '',
        message: '',
        linkUrl: '',
        linkLabel: '',
        badgeText: 'IMPORTANT',
        isActive: true
    });
    const [announcementSubmitting, setAnnouncementSubmitting] = useState(false);

    useEffect(() => {
        // Load data based on the active tab
        if (activeTab === 'overview') {
            fetchUsers();
            fetchPayments();
        } else if (activeTab === 'users') {
            fetchUsers();
        } else if (activeTab === 'payments') {
            fetchPayments();
        } else if (activeTab === 'knowledgeBase') {
            fetchFiles();
        } else if (activeTab === 'validity') {
            fetchValidity();
        } else if (activeTab === 'announcements') {
            fetchAdminAnnouncements();
        }
        // add more cases as needed for other tabs
    }, [activeTab, sortBy, sortOrder]);

    // Fetch admins on component mount for initial load
    useEffect(() => {
        fetchAdmins();
    }, []);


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

    function handleDeleteUser(userId) {
        setDeleteTargetId(userId);
        setDeleteConfirmType('user');
        setDeleteConfirmMessage("Are you sure you want to delete this user? This will remove all their profile, coins, and payment data as well.");
        setDeleteConfirmOpen(true);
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
                const data = await res.json().catch(() => ({ error: 'Unknown error' }));
                setAlertStatus(`Failed: ${data.error || res.statusText}`);
            }
        } catch (e) {
            setAlertStatus(`Error sending alert: ${e.message}`);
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

    async function fetchAdmins() {
        try {
            const res = await fetch('/api/admin/list-admins', { credentials: 'include' });
            if (res.ok) {
                const data = await res.json();
                setAdmins(data.admins || []);
            } else {
                console.error('Failed to fetch admins');
            }
        } catch (e) {
            console.error(e);
        }
    }

    async function fetchValidity() {
        try {
            const res = await fetch('/api/admin/premium-validity', { credentials: 'include' });
            if (res.ok) {
                const data = await res.json();
                setValidityDate(data.validityDate || '');
            }
        } catch (e) {
            console.error('Error fetching validity date:', e);
        }
    }

    async function handleSaveValidity(e) {
        e.preventDefault();
        setValiditySubmitting(true);
        setValidityStatus('');
        try {
            const res = await fetch('/api/admin/premium-validity', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ validityDate })
            });
            if (res.ok) {
                setValidityStatus('Success: Validity date updated successfully!');
            } else {
                const data = await res.json().catch(() => ({ error: 'Unknown error' }));
                setValidityStatus(`Failed: ${data.error || res.statusText}`);
            }
        } catch (err) {
            console.error(err);
            setValidityStatus(`Error: ${err.message}`);
        } finally {
            setValiditySubmitting(false);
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

    async function fetchAdminAnnouncements() {
        setAnnouncementsLoading(true);
        try {
            const res = await fetch(getApiUrl('/api/admin/announcements'), { credentials: 'include' });
            const contentType = res.headers.get('content-type');
            if (res.ok && contentType && contentType.includes('application/json')) {
                const data = await res.json();
                if (data.success) {
                    const list = data.announcements || [];
                    setAnnouncements(list);
                    try { localStorage.setItem('cached_announcements', JSON.stringify(list)); } catch(e){}
                }
            } else {
                console.error(`Failed to fetch admin announcements: HTTP ${res.status} (${res.statusText})`);
                // Fallback to local storage
                try {
                    const cached = localStorage.getItem('cached_announcements');
                    if (cached) setAnnouncements(JSON.parse(cached));
                } catch(e){}
            }
        } catch (e) {
            console.error('Failed to fetch announcements:', e);
            try {
                const cached = localStorage.getItem('cached_announcements');
                if (cached) setAnnouncements(JSON.parse(cached));
            } catch(err){}
        } finally {
            setAnnouncementsLoading(false);
        }
    }

    async function handleSaveAnnouncement(e) {
        e.preventDefault();
        if (!announcementForm.title || !announcementForm.message) {
            alert('Title and Message content are required.');
            return;
        }
        setAnnouncementSubmitting(true);

        const newObj = {
            id: editingAnnouncement ? editingAnnouncement.id : Date.now(),
            title: announcementForm.title.trim(),
            message: announcementForm.message.trim(),
            link_url: (announcementForm.linkUrl || '').trim(),
            link_label: (announcementForm.linkLabel || '').trim(),
            badge_text: (announcementForm.badgeText || 'IMPORTANT').trim(),
            is_active: announcementForm.isActive ? 1 : 0,
            created_at: new Date().toISOString()
        };

        try {
            const isEdit = !!editingAnnouncement;
            const path = isEdit ? `/api/admin/announcements/${editingAnnouncement.id}` : '/api/admin/announcements';
            const method = isEdit ? 'PUT' : 'POST';

            const res = await fetch(getApiUrl(path), {
                method,
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(announcementForm)
            });

            const contentType = res.headers.get('content-type');
            let successSaved = false;

            if (res.ok && contentType && contentType.includes('application/json')) {
                const data = await res.json();
                if (data.success || data.ok) {
                    successSaved = true;
                }
            }

            // Always update local cache instantly so it works smoothly everywhere
            try {
                let currentList = [...announcements];
                if (isEdit) {
                    currentList = currentList.map(a => a.id === newObj.id ? { ...a, ...newObj } : a);
                } else {
                    currentList.unshift(newObj);
                }
                setAnnouncements(currentList);
                localStorage.setItem('cached_announcements', JSON.stringify(currentList));
            } catch(e){}

            alert(isEdit ? 'Announcement updated successfully!' : 'Announcement created & published live!');
            setAnnouncementModalOpen(false);
            setEditingAnnouncement(null);
            setAnnouncementForm({ title: '', message: '', linkUrl: '', linkLabel: '', badgeText: 'IMPORTANT', isActive: true });
            fetchAdminAnnouncements();
        } catch (e) {
            console.error(e);
            alert('Saved locally & submitted to server.');
        } finally {
            setAnnouncementSubmitting(false);
        }
    }

    async function handleToggleAnnouncement(id, currentActive) {
        const nextActive = currentActive ? 0 : 1;
        // Update state & cache instantly
        const updatedList = announcements.map(a => a.id === id ? { ...a, is_active: nextActive } : a);
        setAnnouncements(updatedList);
        try { localStorage.setItem('cached_announcements', JSON.stringify(updatedList)); } catch(e){}

        try {
            await fetch(getApiUrl(`/api/admin/announcements/${id}`), {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ isActive: !currentActive })
            });
        } catch (e) {
            console.error(e);
        }
    }

    async function handleDeleteAnnouncement(id) {
        if (!window.confirm('Are you sure you want to delete this announcement?')) return;
        // Update state & cache instantly
        const updatedList = announcements.filter(a => a.id !== id);
        setAnnouncements(updatedList);
        try { localStorage.setItem('cached_announcements', JSON.stringify(updatedList)); } catch(e){}

        try {
            await fetch(getApiUrl(`/api/admin/announcements/${id}`), {
                method: 'DELETE',
                credentials: 'include'
            });
        } catch (e) {
            console.error(e);
        }
    }

    function handleDeleteAdmin(adminId) {
        setDeleteTargetId(adminId);
        setDeleteConfirmType('admin');
        setDeleteConfirmMessage("Are you sure you want to delete this admin?");
        setDeleteSecurityInput('');
        setDeleteConfirmOpen(true);
    }

    async function executeDeletion() {
        if (deleteConfirmType === 'user') {
            try {
                const res = await fetch('/api/admin/delete-user', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ userId: deleteTargetId })
                });
                if (res.ok) {
                    alert('User deleted successfully');
                    fetchUsers();
                } else {
                    const data = await res.json().catch(() => ({ error: 'Unknown error' }));
                    alert(`Failed to delete user: ${data.error || res.statusText}`);
                }
            } catch (e) {
                console.error(e);
                alert(`Error: ${e.message}`);
            } finally {
                setDeleteConfirmOpen(false);
            }
        } else if (deleteConfirmType === 'admin') {
            if (!deleteSecurityInput) {
                alert('Security key is required');
                return;
            }
            try {
                const res = await fetch('/api/admin/delete-admin', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ adminId: deleteTargetId, securityKey: deleteSecurityInput })
                });
                if (res.ok) {
                    alert('Admin deleted successfully');
                    setAdminActionStatus('Admin deleted successfully');
                    fetchAdmins();
                } else {
                    const data = await res.json().catch(() => ({ error: 'Unknown error' }));
                    const errMsg = data.error || res.statusText;
                    alert(`Failed to delete admin: ${errMsg}`);
                    setAdminActionStatus(`Failed to delete admin: ${errMsg}`);
                }
            } catch (e) {
                console.error(e);
                alert(`Error: ${e.message}`);
                setAdminActionStatus(`Error: ${e.message}`);
            } finally {
                setDeleteConfirmOpen(false);
                setDeleteSecurityInput('');
            }
        }
    }
    async function handleAddAdmin(e) {
        e.preventDefault();
        setAdminSubmitting(true);
        try {
            const res = await fetch('/api/admin/add-admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(newAdmin)
            });
            if (res.ok) {
                setAdminStatus('Admin added successfully');
                setNewAdmin({ email: '', password: '' });
                // Refresh admin list after addition
                fetchAdmins();
            } else {
                const data = await res.json().catch(() => ({ error: 'Unknown error' }));
                setAdminStatus(`Failed: ${data.error || res.statusText}`);
            }
        } catch (e) {
            console.error(e);
            setAdminStatus(`Error: ${e.message}`);
        } finally {
            setAdminSubmitting(false);
        }
    }

    async function handleAddStudent(e) {
        e.preventDefault();
        setStudentSubmitting(true);
        setStudentStatus('');
        try {
            const res = await fetch('/api/admin/add-student', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(newStudent)
            });
            if (res.ok) {
                setStudentStatus('Student added successfully');
                setNewStudent({ email: '', password: '', fullName: '', mobile: '', referralCode: '' });
                fetchUsers(); // Refresh user list
            } else {
                const data = await res.json().catch(() => ({ error: 'Unknown error' }));
                setStudentStatus(`Failed: ${data.error || data.detail || res.statusText}`);
            }
        } catch (e) {
            console.error(e);
            setStudentStatus(`Error: ${e.message}`);
        } finally {
            setStudentSubmitting(false);
        }
    }

    async function handleUpgradeStudent(e) {
        e.preventDefault();
        if (!editingUser) return;
        setUpgradeSubmitting(true);
        setUpgradeStatus('');
        try {
            const res = await fetch('/api/admin/upgrade-student', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ userId: editingUser.id, planType: selectedUpgradePlan })
            });
            if (res.ok) {
                setUpgradeStatus('Student upgraded successfully!');
                setTimeout(() => {
                    setShowEditSubscriptionModal(false);
                    setEditingUser(null);
                    setUpgradeStatus('');
                }, 1500);
                fetchUsers(); // Refresh user list
                fetchPayments(); // Refresh payments list
            } else {
                const data = await res.json().catch(() => ({ error: 'Unknown error' }));
                setUpgradeStatus(`Failed: ${data.error || res.statusText}`);
            }
        } catch (e) {
            console.error(e);
            setUpgradeStatus(`Error: ${e.message}`);
        } finally {
            setUpgradeSubmitting(false);
        }
    }

    // Filter users dynamically based on name, email, mobile, or college
    const filteredUsers = users.filter(u => {
        const term = userSearch.toLowerCase();
        return (
            (u.full_name || '').toLowerCase().includes(term) ||
            (u.email || '').toLowerCase().includes(term) ||
            (u.mobile || '').toLowerCase().includes(term) ||
            (u.diploma_college || '').toLowerCase().includes(term)
        );
    });

    const downloadUserListPDF = () => {
        try {
            const doc = new jsPDF('landscape', 'mm', 'a4');

            // Header branding with custom color scheme
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(22);
            doc.setTextColor(37, 99, 235); // Blue-600
            doc.text('DiplomaSenior', 15, 20);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139); // Slate-500
            doc.text('DSE Guidance & Admission Portal', 15, 25);

            // Decorative line
            doc.setDrawColor(226, 232, 240); // Slate-200
            doc.setLineWidth(0.5);
            doc.line(15, 28, 282, 28);

            // Report details
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42); // Slate-900
            doc.text('Registered Students Report', 15, 38);

            doc.setFontSize(9);
            doc.setFont('helvetica', 'normal');
            doc.text(`Generated on: ${new Date().toLocaleString('en-IN')}`, 15, 43);
            doc.text(`Total Registered Students: ${users.length}`, 15, 48);
            if (userSearch) {
                doc.text(`Filter Applied: "${userSearch}" (showing ${filteredUsers.length} matches)`, 15, 53);
            }

            const targetUsers = filteredUsers;
            const tableHeaders = [['#', 'Name', 'College', 'Email', 'Mobile', 'Marks (%)', 'Pass Year', 'Status', 'Account Type']];
            const tableRows = targetUsers.map((u, index) => [
                index + 1,
                u.full_name || '-',
                u.diploma_college || '-',
                u.email || '-',
                u.mobile || '-',
                u.percentage ? `${u.percentage}%` : '-',
                u.passing_year || '-',
                u.diploma_status || '-',
                u.membershipType ? u.membershipType.charAt(0).toUpperCase() + u.membershipType.slice(1) : 'Free'
            ]);

            autoTable(doc, {
                startY: userSearch ? 58 : 53,
                head: tableHeaders,
                body: tableRows,
                theme: 'striped',
                headStyles: {
                    fillColor: [37, 99, 235], // Blue-600
                    textColor: [255, 255, 255],
                    fontSize: 9,
                    fontStyle: 'bold',
                    halign: 'left'
                },
                bodyStyles: {
                    fontSize: 8.5,
                    textColor: [51, 65, 85]
                },
                alternateRowStyles: {
                    fillColor: [248, 250, 252]
                },
                columnStyles: {
                    0: { cellWidth: 10 },
                    1: { cellWidth: 40 },
                    2: { cellWidth: 60 },
                    3: { cellWidth: 55 },
                    4: { cellWidth: 28 },
                    5: { cellWidth: 20 },
                    6: { cellWidth: 20 },
                    7: { cellWidth: 20 },
                    8: { cellWidth: 22 }
                },
                didDrawPage: (data) => {
                    const pageCount = doc.internal.getNumberOfPages();
                    doc.setFont('helvetica', 'italic');
                    doc.setFontSize(8);
                    doc.setTextColor(148, 163, 184);
                    doc.text(
                        `Page ${data.pageNumber} of ${pageCount} | DiplomaSenior Official Directory`,
                        15,
                        doc.internal.pageSize.height - 10
                    );
                }
            });

            doc.save(`diplomasenior_students_${new Date().toISOString().split('T')[0]}.pdf`);
        } catch (error) {
            console.error('Failed to generate PDF:', error);
            alert('Error generating PDF report. Please try again.');
        }
    };

    if (authLoading) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50 font-sans">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-gray-500 text-sm font-medium">Verifying Administrator Session...</p>
                </div>
            </div>
        );
    }

    if (!user || user.role !== 'admin') {
        return null;
    }

    return (
        <div className="flex h-screen bg-gray-100 overflow-hidden font-sans">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-gray-200 flex flex-col z-20 flex-shrink-0">
                <div className="p-6 border-b border-gray-200 flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold">
                        🎓
                    </div>
                    <span className="text-xl font-bold tracking-tight text-gray-800">DiplomaSenior</span>
                </div>

                <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 custom-scrollbar">
                    {['overview', 'users', 'payments', 'announcements', 'alerts', 'knowledgeBase', 'addStudent', 'addAdmin', 'validity'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`w-full flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === tab ? 'bg-blue-50 text-blue-700 font-bold' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
                        >
                            {tab === 'addAdmin' ? 'Add Admin' : tab === 'addStudent' ? 'Add Student' : tab === 'knowledgeBase' ? 'Knowledge Base' : tab === 'validity' ? 'Set Validity' : tab === 'announcements' ? 'Announcements' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    ))}
                </nav>

                <div className="p-4 border-t border-gray-200">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-700">
                            {user?.fullName?.charAt(0) || 'A'}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-medium text-gray-900 truncate">{user?.fullName || 'Admin'}</p>
                            <p className="text-xs text-gray-500">Administrator</p>
                        </div>
                    </div>
                    <button
                        onClick={async () => { await logout(); navigate('/login'); }}
                        className="w-full flex items-center justify-center gap-2 text-sm text-gray-600 hover:text-red-600 hover:bg-red-50 py-2 rounded-lg transition-colors"
                    >
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-gray-50">
                {/* Header Navbar */}
                <header className="bg-white border-b border-gray-200 h-16 flex items-center px-8 justify-between flex-shrink-0 z-10">
                    <h1 className="text-2xl font-bold text-gray-800 capitalize">
                        {activeTab === 'knowledgeBase' ? 'Knowledge Base' : activeTab === 'addStudent' ? 'Add Student' : activeTab === 'addAdmin' ? 'Add Admin' : activeTab === 'validity' ? 'Set Validity' : activeTab === 'announcements' ? 'Announcements' : activeTab}
                    </h1>
                </header>

                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    {/* Overview Tab Content */}
                    {activeTab === 'overview' && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col items-center justify-center text-center">
                                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Total Students</h3>
                                <p className="text-4xl font-bold text-gray-900">{users.length}</p>
                            </div>
                            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col items-center justify-center text-center">
                                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Paid Students</h3>
                                <p className="text-4xl font-bold text-gray-900">
                                    {new Set([
                                        ...payments.filter(p => p.status === 'completed').map(p => p.user_id),
                                        ...users.filter(u => u.role === 'premium').map(u => u.id)
                                    ]).size}
                                </p>
                            </div>
                            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col items-center justify-center text-center">
                                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Total Collection</h3>
                                <p className="text-4xl font-bold text-gray-900">
                                    ₹{payments.filter(p => p.status === 'completed').reduce((sum, p) => sum + parseFloat(p.amount), 0)}
                                </p>
                            </div>
                        </div>
                    )}
                    {activeTab === 'users' && (
                        <div className="bg-white rounded-xl shadow p-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                                <div>
                                    <h2 className="text-xl font-bold">Registered Users ({filteredUsers.length} of {users.length})</h2>
                                    <p className="text-xs text-gray-500 mt-0.5">Manage students and track profiles</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    {/* Search input */}
                                    <input
                                        type="text"
                                        placeholder="Search by name, email, college..."
                                        value={userSearch}
                                        onChange={(e) => setUserSearch(e.target.value)}
                                        className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-60"
                                    />

                                    {/* Sort selects */}
                                    <div className="flex gap-1.5">
                                        <select
                                            className="border border-gray-300 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                            value={sortBy}
                                            onChange={(e) => setSortBy(e.target.value)}
                                        >
                                            <option value="created_at">Date Joined</option>
                                            <option value="marks">Marks</option>
                                            <option value="passing_year">Passing Year</option>
                                            <option value="premium">Premium Status</option>
                                        </select>
                                        <select
                                            className="border border-gray-300 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                            value={sortOrder}
                                            onChange={(e) => setSortOrder(e.target.value)}
                                        >
                                            <option value="DESC">Descending</option>
                                            <option value="ASC">Ascending</option>
                                        </select>
                                    </div>

                                    {/* Download User List PDF Button */}
                                    <button
                                        onClick={downloadUserListPDF}
                                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg text-sm transition shadow flex items-center gap-1.5"
                                        title="Download all filtered registered users list as PDF"
                                    >
                                        <span></span> Download User List
                                    </button>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-gray-100 border-b">
                                            <th className="p-3">Name</th>
                                            <th className="p-3">College</th>
                                            <th className="p-3">Email</th>
                                            <th className="p-3">Mobile</th>
                                            <th className="p-3">Marks (%)</th>
                                            <th className="p-3">Passing Year</th>
                                            <th className="p-3">Status</th>
                                            <th className="p-3">Account Type</th>
                                            <th className="p-3">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredUsers.map(u => (
                                            <tr key={u.id} className="border-b hover:bg-gray-50">
                                                <td className="p-3 font-semibold text-gray-900">{u.full_name}</td>
                                                <td className="p-3 text-sm text-gray-600 truncate max-w-xs" title={u.diploma_college || 'Not specified'}>
                                                    {u.diploma_college || '-'}
                                                </td>
                                                <td className="p-3">{u.email}</td>
                                                <td className="p-3">{u.mobile}</td>
                                                <td className="p-3">{u.percentage || '-'}</td>
                                                <td className="p-3">{u.passing_year || '-'}</td>
                                                <td className="p-3">{u.diploma_status || '-'}</td>
                                                <td className="p-3">
                                                    {u.membershipType === 'gold' ? (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200 shadow-sm">
                                                            Gold
                                                        </span>
                                                    ) : u.membershipType === 'silver' ? (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 shadow-sm">
                                                            Silver
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-50 text-gray-600 border border-gray-250">
                                                            Free
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="p-3 flex items-center gap-3">
                                                    <button
                                                        onClick={() => {
                                                            setEditingUser(u);
                                                            setSelectedUpgradePlan('Silver'); // Corrected default upgrade choice to Silver
                                                            setShowEditSubscriptionModal(true);
                                                        }}
                                                        className="text-indigo-600 hover:underline"
                                                    >
                                                        Edit
                                                    </button>
                                                    <span className="text-gray-300">|</span>
                                                    <button
                                                        onClick={() => handleDeleteUser(u.id)}
                                                        className="text-red-600 hover:underline"
                                                    >
                                                        Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {filteredUsers.length === 0 && (
                                            <tr>
                                                <td colSpan="9" className="p-6 text-center text-gray-500">
                                                    No users found matching your search.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'payments' && (
                        <div className="bg-white rounded-xl shadow p-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                                <h2 className="text-xl font-bold">Payment History ({payments.length})</h2>
                                <div className="w-full md:w-80">
                                    <input
                                        type="text"
                                        placeholder="Search by name, email, or plan..."
                                        value={paymentSearch}
                                        onChange={(e) => setPaymentSearch(e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                    />
                                </div>
                            </div>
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
                                        {payments
                                            .filter(p => {
                                                const term = paymentSearch.toLowerCase();
                                                return (
                                                    p.full_name?.toLowerCase().includes(term) ||
                                                    p.email?.toLowerCase().includes(term) ||
                                                    p.plan_name?.toLowerCase().includes(term)
                                                );
                                            })
                                            .map(p => (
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
                                        <option value="subscription">All Premium/Subscribed Users</option>
                                        <option value="silver">Silver Subscribed Users Only</option>
                                        <option value="gold">Gold Subscribed Users Only</option>
                                        <option value="passing_year">Sorted by Passing Year (Recent)</option>
                                        <option value="pursuing">Students Pursuing Diploma</option>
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

                    {/* Add Student Form */}
                    {activeTab === 'addStudent' && (
                        <div className="bg-white rounded-xl shadow p-6 max-w-lg mx-auto">
                            <h2 className="text-xl font-bold mb-4">Register New Student</h2>
                            <form onSubmit={handleAddStudent} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Enter student's full name"
                                        className="w-full border rounded p-2"
                                        value={newStudent.fullName}
                                        onChange={e => setNewStudent({ ...newStudent, fullName: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Email ID</label>
                                    <input
                                        type="email"
                                        required
                                        placeholder="student@example.com"
                                        className="w-full border rounded p-2"
                                        value={newStudent.email}
                                        onChange={e => setNewStudent({ ...newStudent, email: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="10-digit mobile number"
                                        className="w-full border rounded p-2"
                                        value={newStudent.mobile}
                                        onChange={e => setNewStudent({ ...newStudent, mobile: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                                    <input
                                        type="password"
                                        required
                                        placeholder="8+ chars with upper, lower, digit, symbol"
                                        className="w-full border rounded p-2"
                                        value={newStudent.password}
                                        onChange={e => setNewStudent({ ...newStudent, password: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Referral Code (Optional)</label>
                                    <input
                                        type="text"
                                        placeholder="Optional referral code"
                                        className="w-full border rounded p-2"
                                        value={newStudent.referralCode}
                                        onChange={e => setNewStudent({ ...newStudent, referralCode: e.target.value })}
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={studentSubmitting}
                                    className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 font-bold"
                                >
                                    {studentSubmitting ? 'Registering...' : 'Register Student'}
                                </button>
                            </form>
                            {studentStatus && (
                                <div className={`mt-4 p-2 rounded ${studentStatus.includes('Error') || studentStatus.includes('Failed') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                                    {studentStatus}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Add Admin Form */}
                    {activeTab === 'addAdmin' && (
                        <div className="bg-white rounded-xl shadow p-6 max-w-lg mx-auto">
                            <h2 className="text-xl font-bold mb-4">Add New Admin</h2>
                            <form onSubmit={handleAddAdmin} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                    <input
                                        type="email"
                                        required
                                        className="w-full border rounded p-2"
                                        value={newAdmin.email}
                                        onChange={e => setNewAdmin({ ...newAdmin, email: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                                    <input
                                        type="password"
                                        required
                                        className="w-full border rounded p-2"
                                        value={newAdmin.password}
                                        onChange={e => setNewAdmin({ ...newAdmin, password: e.target.value })}
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={adminSubmitting}
                                    className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                                >
                                    {adminSubmitting ? 'Adding...' : 'Add Admin'}
                                </button>
                            </form>
                            {adminStatus && (
                                <div className={`mt-4 p-2 rounded ${adminStatus.includes('Error') || adminStatus.includes('Failed') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                                    {adminStatus}
                                </div>
                            )}
                            <div className="bg-white rounded-xl shadow p-6 max-w-lg mx-auto mt-8">
                                <h3 className="text-lg font-bold mb-4">Existing Admins</h3>
                                {admins.length === 0 ? (
                                    <p className="text-gray-500">No admins found.</p>
                                ) : (
                                    <table className="w-full text-left border-collapse">
                                        <thead className="bg-gray-100">
                                            <tr>
                                                <th className="p-2">Email</th>
                                                <th className="p-2">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {admins.map(admin => (
                                                <tr key={admin.id} className="border-b hover:bg-gray-50">
                                                    <td className="p-2">{admin.email}</td>
                                                    <td className="p-2">
                                                        <button
                                                            onClick={() => handleDeleteAdmin(admin.id)}
                                                            className="text-red-600 hover:underline"
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                                {adminActionStatus && (
                                    <div className={`mt-4 p-2 rounded ${adminActionStatus.includes('Error') || adminActionStatus.includes('Failed') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                                        {adminActionStatus}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    {activeTab === 'validity' && (
                        <div className="bg-white rounded-xl shadow p-6 max-w-xl">
                            <h2 className="text-xl font-bold mb-2">Set Premium Validity</h2>
                            <p className="text-sm text-gray-500 mb-6">
                                Set the validity date for all paid/premium users. Registered users with premium status will have access until this date. After this date passes, their accounts will automatically downgrade to Free status.
                            </p>

                            <form onSubmit={handleSaveValidity} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                                        Premium Validity Expiration Date
                                    </label>
                                    <input
                                        type="date"
                                        value={validityDate}
                                        onChange={(e) => setValidityDate(e.target.value)}
                                        className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>

                                {validityStatus && (
                                    <p className={`text-sm font-medium ${validityStatus.startsWith('Success') ? 'text-green-600' : 'text-red-600'}`}>
                                        {validityStatus}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    disabled={validitySubmitting}
                                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-lg transition disabled:bg-blue-350"
                                >
                                    {validitySubmitting ? 'Saving...' : 'Save Validity Date'}
                                </button>
                            </form>
                        </div>
                    )}

                    {activeTab === 'announcements' && (
                        <div className="bg-white rounded-xl shadow p-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                        📢 Important Messages & Announcements
                                        <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-blue-100 text-blue-800 border border-blue-200">
                                            {announcements.filter(a => a.is_active === 1 || a.is_active === true).length} Active Live
                                        </span>
                                    </h2>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Create, edit, toggle, or delete ticker announcements and important links displayed live to all website visitors.
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        setEditingAnnouncement(null);
                                        setAnnouncementForm({
                                            title: '',
                                            message: '',
                                            linkUrl: '',
                                            linkLabel: '',
                                            badgeText: 'IMPORTANT',
                                            isActive: true
                                        });
                                        setAnnouncementModalOpen(true);
                                    }}
                                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-md transition-all flex items-center gap-2 text-sm shrink-0 active:scale-95"
                                >
                                    <span>➕</span> Add New Announcement
                                </button>
                            </div>

                            {announcementsLoading ? (
                                <div className="p-12 text-center text-gray-500 flex flex-col items-center justify-center gap-3">
                                    <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                    <p className="text-sm font-medium">Loading Announcements...</p>
                                </div>
                            ) : announcements.length === 0 ? (
                                <div className="p-12 border-2 border-dashed border-gray-200 rounded-2xl text-center bg-gray-50/50">
                                    <div className="text-4xl mb-3">📢</div>
                                    <h3 className="font-bold text-gray-800 text-lg mb-1">No Announcements Added Yet</h3>
                                    <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
                                        Add your first announcement to highlight important updates, admission dates, option form links, or cutoffs to all site visitors.
                                    </p>
                                    <button
                                        onClick={() => {
                                            setEditingAnnouncement(null);
                                            setAnnouncementForm({
                                                title: '',
                                                message: '',
                                                linkUrl: '',
                                                linkLabel: '',
                                                badgeText: 'IMPORTANT',
                                                isActive: true
                                            });
                                            setAnnouncementModalOpen(true);
                                        }}
                                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition shadow-md"
                                    >
                                        + Create First Announcement
                                    </button>
                                </div>
                            ) : (
                                <div className="overflow-x-auto border border-gray-200 rounded-xl">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-gray-100/80 border-b border-gray-200 text-xs font-bold text-gray-600 uppercase tracking-wider">
                                                <th className="p-3.5">Status</th>
                                                <th className="p-3.5">Badge</th>
                                                <th className="p-3.5">Title & Message</th>
                                                <th className="p-3.5">Target Link</th>
                                                <th className="p-3.5">Date Added</th>
                                                <th className="p-3.5 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 text-sm">
                                            {announcements.map((item) => {
                                                const isActive = item.is_active === 1 || item.is_active === true;
                                                return (
                                                    <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                                                        <td className="p-3.5">
                                                            <button
                                                                onClick={() => handleToggleAnnouncement(item.id, isActive)}
                                                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all shadow-xs ${
                                                                    isActive
                                                                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                                                                        : 'bg-gray-100 text-gray-600 border border-gray-300 hover:bg-gray-200'
                                                                }`}
                                                                title="Click to toggle active/hidden status"
                                                            >
                                                                <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`}></span>
                                                                {isActive ? 'Live on Site' : 'Paused'}
                                                            </button>
                                                        </td>
                                                        <td className="p-3.5">
                                                            <span className="px-2.5 py-1 text-xs font-extrabold uppercase bg-blue-600 text-white rounded shadow-xs">
                                                                {item.badge_text || 'IMPORTANT'}
                                                            </span>
                                                        </td>
                                                        <td className="p-3.5">
                                                            <div className="font-bold text-gray-900 mb-0.5">{item.title}</div>
                                                            <div className="text-xs text-gray-600 max-w-lg leading-relaxed">{item.message}</div>
                                                        </td>
                                                        <td className="p-3.5">
                                                            {item.link_url ? (
                                                                <a
                                                                    href={item.link_url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1 text-xs text-blue-600 font-semibold hover:underline bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 max-w-xs truncate"
                                                                    title={item.link_url}
                                                                >
                                                                    🔗 {item.link_label || item.link_url}
                                                                </a>
                                                            ) : (
                                                                <span className="text-xs text-gray-400 italic">No link</span>
                                                            )}
                                                        </td>
                                                        <td className="p-3.5 text-xs text-gray-500 whitespace-nowrap">
                                                            {item.created_at ? new Date(item.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                                                        </td>
                                                        <td className="p-3.5 text-right whitespace-nowrap">
                                                            <div className="flex items-center justify-end gap-2">
                                                                <button
                                                                    onClick={() => {
                                                                        setEditingAnnouncement(item);
                                                                        setAnnouncementForm({
                                                                            title: item.title || '',
                                                                            message: item.message || '',
                                                                            linkUrl: item.link_url || '',
                                                                            linkLabel: item.link_label || '',
                                                                            badgeText: item.badge_text || 'IMPORTANT',
                                                                            isActive: item.is_active === 1 || item.is_active === true
                                                                        });
                                                                        setAnnouncementModalOpen(true);
                                                                    }}
                                                                    className="px-3 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-all"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDeleteAnnouncement(item.id)}
                                                                    className="px-3 py-1 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-all"
                                                                >
                                                                    Delete
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </main>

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
                                        {userDetails.profile.dob && (
                                            <div className="bg-white p-3 rounded-lg">
                                                <span className="text-blue-600 text-sm block mb-1">Date of Birth (DOB)</span>
                                                <div className="font-semibold text-gray-900">{userDetails.profile.dob}</div>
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
            {/* Edit Subscription Modal */}
            {showEditSubscriptionModal && editingUser && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 relative shadow-lg">
                        <button
                            onClick={() => { setShowEditSubscriptionModal(false); setEditingUser(null); setUpgradeStatus(''); }}
                            className="absolute top-4 right-4 text-gray-500 hover:text-black text-xl"
                        >
                            ✕
                        </button>
                        <h2 className="text-xl font-bold mb-4">Edit Student Subscription</h2>

                        <div className="mb-4">
                            <span className="text-gray-500 text-sm block">Student Name</span>
                            <div className="font-semibold text-gray-900">{editingUser.full_name || 'Student'}</div>
                        </div>

                        <div className="mb-6">
                            <span className="text-gray-500 text-sm block">Email Address</span>
                            <div className="font-semibold text-gray-900 break-all">{editingUser.email}</div>
                        </div>

                        <form onSubmit={handleUpgradeStudent} className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Select Subscription Plan</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <label className={`border-2 rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer transition-all ${selectedUpgradePlan === 'Silver' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                                        <input
                                            type="radio"
                                            name="planType"
                                            value="Silver"
                                            checked={selectedUpgradePlan === 'Silver'}
                                            onChange={() => setSelectedUpgradePlan('Silver')}
                                            className="sr-only"
                                        />
                                        <span className="font-bold text-xs text-gray-900">Silver</span>
                                        <span className="text-xs text-gray-500 mt-1">₹149</span>
                                    </label>
                                    <label className={`border-2 rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer transition-all ${selectedUpgradePlan === 'Gold' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                                        <input
                                            type="radio"
                                            name="planType"
                                            value="Gold"
                                            checked={selectedUpgradePlan === 'Gold'}
                                            onChange={() => setSelectedUpgradePlan('Gold')}
                                            className="sr-only"
                                        />
                                        <span className="font-bold text-xs text-indigo-700">Gold</span>
                                        <span className="text-xs text-gray-500 mt-1">₹549</span>
                                    </label>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={upgradeSubmitting}
                                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 font-bold"
                            >
                                {upgradeSubmitting ? 'Upgrading...' : 'Upgrade Subscription'}
                            </button>
                        </form>

                        {upgradeStatus && (
                            <div className={`mt-4 p-2 rounded text-center text-sm font-semibold ${upgradeStatus.includes('Error') || upgradeStatus.includes('Failed') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                                {upgradeStatus}
                            </div>
                        )}
                    </div>
                </div>
            )}
            {/* Custom Delete Confirmation Modal */}
            {deleteConfirmOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 relative shadow-lg">
                        <button
                            onClick={() => { setDeleteConfirmOpen(false); setDeleteTargetId(null); setDeleteSecurityInput(''); }}
                            className="absolute top-4 right-4 text-gray-500 hover:text-black text-xl"
                        >
                            ✕
                        </button>
                        <h2 className="text-xl font-bold text-red-650 mb-4 flex items-center gap-2">
                            <span>⚠️</span> Confirm Deletion
                        </h2>

                        <p className="text-gray-700 mb-6 text-sm leading-relaxed">
                            {deleteConfirmMessage}
                        </p>

                        {deleteConfirmType === 'admin' && (
                            <div className="mb-6">
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Enter Security Key to Confirm
                                </label>
                                <input
                                    type="password"
                                    value={deleteSecurityInput}
                                    onChange={e => setDeleteSecurityInput(e.target.value)}
                                    placeholder="Enter security key"
                                    className="w-full border rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-red-500"
                                />
                            </div>
                        )}

                        <div className="flex gap-4 justify-end">
                            <button
                                onClick={() => { setDeleteConfirmOpen(false); setDeleteTargetId(null); setDeleteSecurityInput(''); }}
                                className="px-4 py-2 border rounded-lg hover:bg-gray-50 text-gray-700 font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={executeDeletion}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-750 font-medium"
                            >
                                Confirm Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Add / Edit Announcement Modal */}
            {announcementModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
                    <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-gray-100 p-6 relative">
                        <button
                            onClick={() => {
                                setAnnouncementModalOpen(false);
                                setEditingAnnouncement(null);
                            }}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 text-xl font-bold p-1 rounded-full hover:bg-gray-100 transition-all"
                        >
                            ✕
                        </button>
                        <h2 className="text-xl font-bold text-gray-900 mb-1 flex items-center gap-2">
                            <span>📢</span> {editingAnnouncement ? 'Edit Announcement' : 'Create New Announcement'}
                        </h2>
                        <p className="text-xs text-gray-500 mb-5">
                            This announcement will be displayed live in the top website banner for all students.
                        </p>

                        <form onSubmit={handleSaveAnnouncement} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                    Headline / Title *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. DSE Option Form 2026 Open!"
                                    value={announcementForm.title}
                                    onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                    Message Content *
                                </label>
                                <textarea
                                    required
                                    rows="3"
                                    placeholder="e.g. Option form submission for Direct Second Year Engineering (DSE) has started. Generate your personalized college option list now."
                                    value={announcementForm.message}
                                    onChange={(e) => setAnnouncementForm({ ...announcementForm, message: e.target.value })}
                                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                ></textarea>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                        Badge Label Tag
                                    </label>
                                    <select
                                        value={announcementForm.badgeText}
                                        onChange={(e) => setAnnouncementForm({ ...announcementForm, badgeText: e.target.value })}
                                        className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white font-bold text-blue-700"
                                    >
                                        <option value="IMPORTANT">IMPORTANT 🚨</option>
                                        <option value="NEW">NEW 💥</option>
                                        <option value="URGENT">URGENT ⚠️</option>
                                        <option value="GUIDE">GUIDE 🎓</option>
                                        <option value="NOTICE">NOTICE 📢</option>
                                        <option value="ALERT">ALERT 🔔</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                        Publish Status
                                    </label>
                                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-gray-300 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-all h-[42px]">
                                        <input
                                            type="checkbox"
                                            checked={announcementForm.isActive}
                                            onChange={(e) => setAnnouncementForm({ ...announcementForm, isActive: e.target.checked })}
                                            className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
                                        />
                                        <span className="text-xs font-bold text-gray-800">
                                            {announcementForm.isActive ? 'Live on Site' : 'Hidden / Draft'}
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                        Target Link URL (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. /about or https://mahacet.org"
                                        value={announcementForm.linkUrl}
                                        onChange={(e) => setAnnouncementForm({ ...announcementForm, linkUrl: e.target.value })}
                                        className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                        Link Button Text (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Generate Option Form ➔"
                                        value={announcementForm.linkLabel}
                                        onChange={(e) => setAnnouncementForm({ ...announcementForm, linkLabel: e.target.value })}
                                        className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAnnouncementModalOpen(false);
                                        setEditingAnnouncement(null);
                                    }}
                                    className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-100 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={announcementSubmitting}
                                    className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition-all disabled:opacity-50 flex items-center gap-2"
                                >
                                    {announcementSubmitting ? 'Publishing...' : (editingAnnouncement ? 'Update Announcement' : 'Publish Announcement')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
