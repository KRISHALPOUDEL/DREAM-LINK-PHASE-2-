const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 4000;
const DATA_FILE = path.join(__dirname, 'chats.json');
const USERS_FILE = path.join(__dirname, 'users.json');
const JWT_SECRET = 'your_secret_key_here'; // Change this in production!

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Helper to read chat data
function readChats() {
  if (!fs.existsSync(DATA_FILE)) return [];
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}
// Helper to write chat data
function writeChats(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function readUsers() {
  if (!fs.existsSync(USERS_FILE)) return [];
  return JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
}
function writeUsers(data) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2));
}

// Middleware to check JWT
function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  const token = auth.split(' ')[1];
  try {
    const user = jwt.verify(token, JWT_SECRET);
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// Register endpoint
app.post('/api/register', (req, res) => {
  const { name, email, password, avatar } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
  const users = readUsers();
  if (users.find(u => u.email === email)) return res.status(400).json({ error: 'Email already exists' });
  const hash = bcrypt.hashSync(password, 10);
  const user = { id: Date.now(), name, email, password: hash, avatar: avatar || '😀' };
  users.push(user);
  writeUsers(users);
  res.json({ status: 'ok' });
});

// Login endpoint
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const users = readUsers();
  const user = users.find(u => u.email === email);
  if (!user) return res.status(400).json({ error: 'Invalid credentials' });
  if (!bcrypt.compareSync(password, user.password)) return res.status(400).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, email: user.email, name: user.name, avatar: user.avatar }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, avatar: user.avatar } });
});

// Get all chats (protected)
app.get('/api/chats', authMiddleware, (req, res) => {
  res.json(readChats());
});

// Replace all chats (protected)
app.post('/api/chats', authMiddleware, (req, res) => {
  writeChats(req.body);
  res.json({ status: 'ok' });
});

// Update user profile (name, email, avatar, password)
app.post('/api/update-profile', authMiddleware, (req, res) => {
  const { name, email, avatar, newPassword, currentPassword } = req.body;
  const users = readUsers();
  const userIdx = users.findIndex(u => u.id === req.user.id);
  if (userIdx === -1) return res.status(404).json({ error: 'User not found' });

  // Change email: check for duplicate
  if (email && email !== users[userIdx].email) {
    if (users.find(u => u.email === email)) return res.status(400).json({ error: 'Email already exists' });
    users[userIdx].email = email;
  }
  if (name) users[userIdx].name = name;
  if (avatar) users[userIdx].avatar = avatar;

  // Change password
  if (newPassword) {
    if (!currentPassword || !bcrypt.compareSync(currentPassword, users[userIdx].password)) {
      return res.status(400).json({ error: 'Current password incorrect' });
    }
    users[userIdx].password = bcrypt.hashSync(newPassword, 10);
  }

  writeUsers(users);
  // Return updated user info (no password)
  const updatedUser = { id: users[userIdx].id, name: users[userIdx].name, email: users[userIdx].email, avatar: users[userIdx].avatar };
  res.json({ status: 'ok', user: updatedUser });
});

// Pin/unpin or mute/unmute a chat
app.post('/api/chat-action', authMiddleware, (req, res) => {
  const { chatId, action } = req.body;
  let chats = readChats();
  const idx = chats.findIndex(c => c.id === chatId);
  if (idx === -1) return res.status(404).json({ error: 'Chat not found' });
  if (action === 'pin') chats[idx].pinned = true;
  if (action === 'unpin') chats[idx].pinned = false;
  if (action === 'mute') chats[idx].muted = true;
  if (action === 'unmute') chats[idx].muted = false;
  writeChats(chats);
  res.json({ status: 'ok', chat: chats[idx] });
});

// Block/unblock a user
app.post('/api/block-user', authMiddleware, (req, res) => {
  const { userId, action } = req.body;
  const users = readUsers();
  const meIdx = users.findIndex(u => u.id === req.user.id);
  if (meIdx === -1) return res.status(404).json({ error: 'User not found' });
  if (!users[meIdx].blockedUsers) users[meIdx].blockedUsers = [];
  if (action === 'block' && !users[meIdx].blockedUsers.includes(userId)) users[meIdx].blockedUsers.push(userId);
  if (action === 'unblock') users[meIdx].blockedUsers = users[meIdx].blockedUsers.filter(id => id !== userId);
  writeUsers(users);
  res.json({ status: 'ok', blockedUsers: users[meIdx].blockedUsers });
});

// Mark messages as read
app.post('/api/mark-read', authMiddleware, (req, res) => {
  const { chatId, messageIds } = req.body;
  let chats = readChats();
  const chatIdx = chats.findIndex(c => c.id === chatId);
  if (chatIdx === -1) return res.status(404).json({ error: 'Chat not found' });
  chats[chatIdx].messages = chats[chatIdx].messages.map(msg => {
    if (messageIds.includes(msg.id)) {
      if (!msg.readBy) msg.readBy = [];
      if (!msg.readBy.includes(req.user.id)) msg.readBy.push(req.user.id);
    }
    return msg;
  });
  writeChats(chats);
  res.json({ status: 'ok' });
});

// Helper to check admin
function isAdmin(userId) {
  const users = readUsers();
  const user = users.find(u => u.id === userId);
  return user && user.role === 'admin';
}

// Admin: delete message
app.post('/api/admin/delete-message', authMiddleware, (req, res) => {
  if (!isAdmin(req.user.id)) return res.status(403).json({ error: 'Not admin' });
  const { chatId, messageId } = req.body;
  let chats = readChats();
  const chatIdx = chats.findIndex(c => c.id === chatId);
  if (chatIdx === -1) return res.status(404).json({ error: 'Chat not found' });
  chats[chatIdx].messages = chats[chatIdx].messages.filter(m => m.id !== messageId);
  writeChats(chats);
  res.json({ status: 'ok' });
});

// Admin: block/unblock user
app.post('/api/admin/block-user', authMiddleware, (req, res) => {
  if (!isAdmin(req.user.id)) return res.status(403).json({ error: 'Not admin' });
  const { userId, action } = req.body;
  const users = readUsers();
  const targetIdx = users.findIndex(u => u.id === userId);
  if (targetIdx === -1) return res.status(404).json({ error: 'User not found' });
  if (action === 'block') users[targetIdx].blocked = true;
  if (action === 'unblock') users[targetIdx].blocked = false;
  writeUsers(users);
  res.json({ status: 'ok', user: users[targetIdx] });
});

app.listen(PORT, () => {
  console.log(`Chat backend running on http://localhost:${PORT}`);
}); 