import React, { useState, useEffect } from 'react';
import SocialApp from './SocialApp';
import { Smile } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import localAuthService from './localAuth';
import localStorageService from './localStorage';
import DataManager from './DataManager';

const defaultUser = {
  name: 'Your Name',
  email: '',
  phone: '',
  avatar: '😀',
};

function Login({ onLogin, onShowSignup }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await localAuthService.login({ email, password });
      if (result.success) {
        onLogin(result.user);
      } else {
        setError(result.message);
      }
    } catch (error) {
      setError('Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900">
      <div className="bg-gray-800 p-8 rounded-lg shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-6 bg-gradient-to-r from-red-500 to-red-700 bg-clip-text text-transparent">DREAM LINK</h2>
        <p className="text-center text-gray-400 mb-6">Local Storage Mode - Your data stays on your device</p>
        
        {error && (
          <div className="mb-4 p-3 bg-red-600 text-white rounded text-center">
            {error}
          </div>
        )}
        
        <input
          type="email"
          placeholder="Email"
          className="w-full mb-3 px-4 py-2 rounded bg-gray-700 text-white focus:outline-none"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          className="w-full mb-6 px-4 py-2 rounded bg-gray-700 text-white focus:outline-none"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />
        <button
          className="w-full py-2 bg-gradient-to-r from-red-500 to-red-700 text-white rounded font-semibold hover:from-red-600 hover:to-red-800 transition-all disabled:opacity-50"
          onClick={handleLogin}
          disabled={isLoading}
        >
          {isLoading ? 'Logging In...' : 'Log In'}
        </button>
        <p className="text-gray-400 text-center mt-4">
          Don&apos;t have an account? <span className="text-red-400 cursor-pointer" onClick={onShowSignup}>Sign Up</span>
        </p>
      </div>
    </div>
  );
}

function Signup({ onSignup, onShowLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSignup = async () => {
    if (!name || !email || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await localAuthService.register({ name, email, password, avatar: '😀' });
      if (result.success) {
        onSignup(result.user);
      } else {
        setError(result.message);
      }
    } catch (error) {
      setError('Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900">
      <div className="bg-gray-800 p-8 rounded-lg shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-6 bg-gradient-to-r from-red-500 to-red-700 bg-clip-text text-transparent">DREAM LINK</h2>
        <p className="text-center text-gray-400 mb-6">Create your local account</p>
        
        {error && (
          <div className="mb-4 p-3 bg-red-600 text-white rounded text-center">
            {error}
          </div>
        )}
        
        <input
          type="text"
          placeholder="Name"
          className="w-full mb-3 px-4 py-2 rounded bg-gray-700 text-white focus:outline-none"
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <input
          type="email"
          placeholder="Email"
          className="w-full mb-3 px-4 py-2 rounded bg-gray-700 text-white focus:outline-none"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          className="w-full mb-3 px-4 py-2 rounded bg-gray-700 text-white focus:outline-none"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />
        <input
          type="password"
          placeholder="Confirm Password"
          className="w-full mb-6 px-4 py-2 rounded bg-gray-700 text-white focus:outline-none"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
        />
        <button
          className="w-full py-2 bg-gradient-to-r from-red-500 to-red-700 text-white rounded font-semibold hover:from-red-600 hover:to-red-800 transition-all disabled:opacity-50"
          onClick={handleSignup}
          disabled={isLoading}
        >
          {isLoading ? 'Creating Account...' : 'Sign Up'}
        </button>
        <p className="text-gray-400 text-center mt-4">
          Already have an account? <span className="text-red-400 cursor-pointer" onClick={onShowLogin}>Log In</span>
        </p>
      </div>
    </div>
  );
}

function Account({ user, onEdit, onLogout, theme, setTheme, onShowDataManager }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(user);
  const [imgPreview, setImgPreview] = useState(user.avatar.startsWith('data:') ? user.avatar : '');
  const [newPassword, setNewPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFile = e => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = ev => {
        setImgPreview(ev.target.result);
        setForm(f => ({ ...f, avatar: ev.target.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    setError(''); setSuccess('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:4000/api/update-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          avatar: form.avatar,
          newPassword: newPassword || undefined,
          currentPassword: newPassword ? currentPassword : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      setSuccess('Profile updated!');
      setEditing(false);
      setNewPassword('');
      setCurrentPassword('');
      onEdit(data.user);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="p-8 max-w-lg mx-auto">
      <h2 className="text-2xl font-bold mb-6 bg-gradient-to-r from-red-500 to-red-700 bg-clip-text text-transparent">Account</h2>
      {error && <div className="mb-2 text-red-400">{error}</div>}
      {success && <div className="mb-2 text-green-400">{success}</div>}
      <div className="flex items-center space-x-4 mb-6">
        {imgPreview ? (
          <img src={imgPreview} alt="avatar" className="w-16 h-16 rounded-full object-cover" />
        ) : (
          <span className="text-5xl">{form.avatar}</span>
        )}
        {editing && (
          <>
            <input
              type="file"
              accept="image/*"
              className="block text-sm text-gray-400"
              onChange={handleFile}
            />
            <input
              className="text-2xl bg-gray-700 text-white rounded px-2 py-1"
              value={form.avatar}
              onChange={e => { setForm(f => ({ ...f, avatar: e.target.value })); setImgPreview(''); }}
              maxLength={2}
              placeholder="Or emoji"
            />
          </>
        )}
      </div>
      <div className="mb-4">
        <label className="block text-gray-400 mb-1">Name</label>
        {editing ? (
          <input
            className="w-full px-3 py-2 rounded bg-gray-700 text-white"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          />
        ) : (
          <div className="text-lg text-white">{user.name}</div>
        )}
      </div>
      <div className="mb-4">
        <label className="block text-gray-400 mb-1">Email</label>
        {editing ? (
          <input
            className="w-full px-3 py-2 rounded bg-gray-700 text-white"
            value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
          />
        ) : (
          <div className="text-lg text-white">{user.email}</div>
        )}
      </div>
      <div className="mb-4">
        <label className="block text-gray-400 mb-1">Phone</label>
        {editing ? (
          <input
            className="w-full px-3 py-2 rounded bg-gray-700 text-white"
            value={form.phone || ''}
            onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
            disabled
          />
        ) : (
          <div className="text-lg text-white">{user.phone}</div>
        )}
      </div>
      {editing && (
        <>
          <div className="mb-4">
            <label className="block text-gray-400 mb-1">New Password</label>
            <input
              type="password"
              className="w-full px-3 py-2 rounded bg-gray-700 text-white"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current password"
            />
          </div>
          {newPassword && (
            <div className="mb-4">
              <label className="block text-gray-400 mb-1">Current Password (required to change password)</label>
              <input
                type="password"
                className="w-full px-3 py-2 rounded bg-gray-700 text-white"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
              />
            </div>
          )}
        </>
      )}
      <div className="mb-4">
        <label className="block text-gray-400 mb-1">Theme</label>
        <select
          className="w-full px-3 py-2 rounded bg-gray-700 text-white"
          value={theme}
          onChange={e => setTheme(e.target.value)}
          disabled={!editing}
        >
          <option value="dark">Normal (Dark)</option>
          <option value="light">Normal (Light)</option>
          <option value="love">Love</option>
        </select>
      </div>
      <div className="flex space-x-2">
        {editing ? (
          <>
            <button
              className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-700 text-white rounded hover:from-red-600 hover:to-red-800"
              onClick={handleSave}
            >Save</button>
            <button
              className="px-4 py-2 bg-gray-600 text-white rounded"
              onClick={() => { setForm(user); setImgPreview(user.avatar.startsWith('data:') ? user.avatar : ''); setEditing(false); setNewPassword(''); setCurrentPassword(''); setError(''); setSuccess(''); }}
            >Cancel</button>
          </>
        ) : (
          <button
            className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-700 text-white rounded hover:from-red-600 hover:to-red-800"
            onClick={() => setEditing(true)}
          >Edit</button>
        )}
        <button
          className="px-4 py-2 bg-blue-600 text-white rounded"
          onClick={onShowDataManager}
        >Data Manager</button>
        <button
          className="px-4 py-2 bg-gray-700 text-white rounded"
          onClick={onLogout}
        >Logout</button>
      </div>
    </div>
  );
}

const firebaseConfig = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_FIREBASE_AUTH_DOMAIN',
  projectId: 'YOUR_FIREBASE_PROJECT_ID',
  messagingSenderId: 'YOUR_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'YOUR_FIREBASE_APP_ID',
};

export default function App() {
  const [user, setUser] = useState(null);
  const [showSignup, setShowSignup] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [showDataManager, setShowDataManager] = useState(false);
  const [theme, setTheme] = useState('dark');

  // Check for existing user session on app load
  useEffect(() => {
    const currentUser = localAuthService.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
  }, []);

  // Load settings on app load
  useEffect(() => {
    const settings = localStorageService.getSettings();
    if (settings.theme) {
      setTheme(settings.theme);
    }
  }, []);

  const handleLogout = () => {
    localAuthService.logout();
    setUser(null);
    setShowSignup(false);
    setShowAccount(false);
  };

  const handleUserUpdate = (updatedUser) => {
    setUser(updatedUser);
  };

  if (!user) {
    return showSignup ? (
      <Signup 
        onSignup={handleUserUpdate} 
        onShowLogin={() => setShowSignup(false)} 
      />
    ) : (
      <Login 
        onLogin={handleUserUpdate} 
        onShowSignup={() => setShowSignup(true)} 
      />
    );
  }

  if (showAccount) {
    return <Account user={user} onEdit={setUser} onLogout={() => { setUser(null); setShowAccount(false); }} theme={theme} setTheme={setTheme} />;
  }

  return (
    <>
      <img src="/logo.png" alt="Dream Link Logo" style={{ width: 150, height: "auto", display: "block", margin: "32px auto" }} />
      <SocialApp user={user} onShowAccount={() => setShowAccount(true)} theme={theme} />
    </>
  );
} 