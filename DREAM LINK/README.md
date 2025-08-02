# DREAM LINK

A modern social chat app built with React featuring **100% local storage** - your data stays on your device!

## 🌟 **NEW: Local Storage Mode**

**DREAM LINK** now operates in **Local Storage Mode** where all your data (accounts, messages, media, settings) is stored locally on your device instead of centralized servers. This provides:

- **🔒 Complete Privacy**: Your data never leaves your device
- **⚡ Offline Functionality**: Works without internet connection
- **🚀 No Server Required**: No backend setup needed
- **💾 Full Data Control**: Export, import, backup your data anytime

## Features

### 🔐 **Authentication & Privacy**
- **Local User Accounts**: Create accounts stored only on your device
- **Secure Password Hashing**: Bcrypt encryption for passwords
- **Session Management**: Automatic login persistence
- **Profile Management**: Edit name, email, avatar, password

### 💬 **Chat Features**
- **Real-time Messaging**: Send and receive text messages
- **Message Persistence**: All chats saved locally
- **Message Reactions**: Add emoji reactions
- **Message Editing & Deletion**: Full message control
- **Read Receipts**: Track message read status
- **Unread Badges**: Visual indicators for unread messages

### 📱 **Media & Sharing**
- **Image Sharing**: Send photos and images
- **File Sharing**: Upload and share documents
- **Voice Messages**: Record and send audio
- **Media Preview**: View images and files in chat

### 🎨 **UI/UX Features**
- **Dark/Light Themes**: Toggle between themes
- **Custom Chat Backgrounds**: Multiple gradient options
- **Responsive Design**: Works on desktop and mobile
- **Red-themed Branding**: Consistent design language
- **Modern UI**: Clean, beautiful interface

### 📊 **Data Management**
- **Export Data**: Download all your data as JSON
- **Import Data**: Restore from backup files
- **Local Backups**: Create automatic backups
- **Storage Statistics**: Monitor data usage
- **Data Cleanup**: Clear all data when needed

### 👨‍💼 **Admin Features**
- **Message Moderation**: Delete inappropriate messages
- **User Management**: Block/unblock users
- **Content Control**: Maintain chat quality

## 🚀 **Getting Started**

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd dream-link
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the application**:
   ```bash
   npm start
   ```

4. **Open your browser** and navigate to `http://localhost:3000`

## 📁 **Data Storage**

All data is stored locally in your browser's localStorage:

- **Users**: `dreamLink_users` - User accounts and profiles
- **Chats**: `dreamLink_chats` - All conversations and messages
- **Settings**: `dreamLink_settings` - App preferences and themes
- **Media**: `dreamLink_media` - Shared images and files
- **Backups**: `dreamLink_backup_*` - Automatic backup files

## 🔧 **Data Management**

### Export Your Data
1. Go to Account Settings
2. Click "Data Manager"
3. Click "Export Data" to download a JSON file

### Import Data
1. Go to Data Manager
2. Click "Select File" and choose a backup JSON
3. Click "Import Data" to restore

### Create Backups
1. Go to Data Manager
2. Click "Create Backup" for automatic local backup

### Clear All Data
1. Go to Data Manager
2. Scroll to "Danger Zone"
3. Click "Clear All Data" (⚠️ **Irreversible**)

## 🛠 **Development**

### Project Structure
```
src/
├── App.js              # Main application component
├── SocialApp.js        # Chat interface
├── localStorage.js     # Local storage service
├── localAuth.js       # Local authentication
├── localChatService.js # Chat operations
├── DataManager.js     # Data management UI
└── index.css          # Styles
```

### Key Services
- **LocalStorageService**: Handles all data persistence
- **LocalAuthService**: Manages user authentication
- **LocalChatService**: Handles chat operations
- **DataManager**: UI for data export/import

## 🔒 **Privacy & Security**

- **No Server Communication**: All data stays on your device
- **Encrypted Passwords**: Bcrypt hashing for security
- **Local Session Management**: No external authentication
- **Data Export Control**: You control your data completely

## 🎯 **Future Features**

- **End-to-End Encryption**: Message encryption
- **Peer-to-Peer Chat**: Direct device communication
- **Offline Sync**: Data synchronization when online
- **Advanced Search**: Search through all messages
- **Custom Themes**: User-created themes
- **Voice/Video Calls**: WebRTC integration

## 📝 **License**

This project is licensed under the MIT License.

---

**DREAM LINK** - Your data, your device, your control! 🔐✨ 

npm run build 

const path = require('path');
const express = require('express');
const app = express();

// ... your existing middleware and routes ...

// Serve static files from the React app
app.use(express.static(path.join(__dirname, 'build')));

// The "catchall" handler: for any request that doesn't
// match one above, send back React's index.html file.
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// ... your existing server listen code ... 