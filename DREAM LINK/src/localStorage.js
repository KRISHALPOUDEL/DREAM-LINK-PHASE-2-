// Local Storage Service for DREAM LINK
// Handles all user data locally on the device

class LocalStorageService {
  constructor() {
    this.initializeStorage();
  }

  // Initialize storage structure
  initializeStorage() {
    if (!localStorage.getItem('dreamLink_users')) {
      localStorage.setItem('dreamLink_users', JSON.stringify([]));
    }
    if (!localStorage.getItem('dreamLink_chats')) {
      localStorage.setItem('dreamLink_chats', JSON.stringify([]));
    }
    if (!localStorage.getItem('dreamLink_settings')) {
      localStorage.setItem('dreamLink_settings', JSON.stringify({
        theme: 'dark',
        chatBackground: 'bg-gradient-to-br from-gray-900 to-gray-800',
        notifications: true,
        soundEnabled: true
      }));
    }
    if (!localStorage.getItem('dreamLink_media')) {
      localStorage.setItem('dreamLink_media', JSON.stringify({}));
    }
  }

  // User Management
  createUser(userData) {
    const users = this.getUsers();
    const newUser = {
      id: Date.now(),
      ...userData,
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString()
    };
    users.push(newUser);
    this.saveUsers(users);
    return newUser;
  }

  getUsers() {
    return JSON.parse(localStorage.getItem('dreamLink_users') || '[]');
  }

  saveUsers(users) {
    localStorage.setItem('dreamLink_users', JSON.stringify(users));
  }

  findUserByEmail(email) {
    const users = this.getUsers();
    return users.find(user => user.email === email);
  }

  findUserById(id) {
    const users = this.getUsers();
    return users.find(user => user.id === id);
  }

  updateUser(userId, updates) {
    const users = this.getUsers();
    const userIndex = users.findIndex(user => user.id === userId);
    if (userIndex !== -1) {
      users[userIndex] = { ...users[userIndex], ...updates, lastUpdated: new Date().toISOString() };
      this.saveUsers(users);
      return users[userIndex];
    }
    return null;
  }

  // Chat Management
  getChats() {
    return JSON.parse(localStorage.getItem('dreamLink_chats') || '[]');
  }

  saveChats(chats) {
    localStorage.setItem('dreamLink_chats', JSON.stringify(chats));
  }

  createChat(chatData) {
    const chats = this.getChats();
    const newChat = {
      id: Date.now(),
      ...chatData,
      createdAt: new Date().toISOString(),
      messages: [],
      pinned: false,
      muted: false
    };
    chats.push(newChat);
    this.saveChats(chats);
    return newChat;
  }

  updateChat(chatId, updates) {
    const chats = this.getChats();
    const chatIndex = chats.findIndex(chat => chat.id === chatId);
    if (chatIndex !== -1) {
      chats[chatIndex] = { ...chats[chatIndex], ...updates, lastUpdated: new Date().toISOString() };
      this.saveChats(chats);
      return chats[chatIndex];
    }
    return null;
  }

  addMessage(chatId, message) {
    const chats = this.getChats();
    const chatIndex = chats.findIndex(chat => chat.id === chatId);
    if (chatIndex !== -1) {
      const newMessage = {
        id: Date.now(),
        ...message,
        timestamp: new Date().toISOString(),
        readBy: []
      };
      chats[chatIndex].messages.push(newMessage);
      chats[chatIndex].lastMessage = newMessage;
      chats[chatIndex].lastUpdated = new Date().toISOString();
      this.saveChats(chats);
      return newMessage;
    }
    return null;
  }

  updateMessage(chatId, messageId, updates) {
    const chats = this.getChats();
    const chatIndex = chats.findIndex(chat => chat.id === chatId);
    if (chatIndex !== -1) {
      const messageIndex = chats[chatIndex].messages.findIndex(msg => msg.id === messageId);
      if (messageIndex !== -1) {
        chats[chatIndex].messages[messageIndex] = {
          ...chats[chatIndex].messages[messageIndex],
          ...updates,
          lastEdited: new Date().toISOString()
        };
        this.saveChats(chats);
        return chats[chatIndex].messages[messageIndex];
      }
    }
    return null;
  }

  deleteMessage(chatId, messageId) {
    const chats = this.getChats();
    const chatIndex = chats.findIndex(chat => chat.id === chatId);
    if (chatIndex !== -1) {
      chats[chatIndex].messages = chats[chatIndex].messages.filter(msg => msg.id !== messageId);
      this.saveChats(chats);
      return true;
    }
    return false;
  }

  // Media Management
  saveMedia(mediaId, mediaData) {
    const media = this.getMedia();
    media[mediaId] = {
      ...mediaData,
      savedAt: new Date().toISOString()
    };
    this.saveMediaData(media);
  }

  getMedia() {
    return JSON.parse(localStorage.getItem('dreamLink_media') || '{}');
  }

  saveMediaData(media) {
    localStorage.setItem('dreamLink_media', JSON.stringify(media));
  }

  getMediaById(mediaId) {
    const media = this.getMedia();
    return media[mediaId];
  }

  // Settings Management
  getSettings() {
    return JSON.parse(localStorage.getItem('dreamLink_settings') || '{}');
  }

  saveSettings(settings) {
    localStorage.setItem('dreamLink_settings', JSON.stringify({
      ...this.getSettings(),
      ...settings,
      lastUpdated: new Date().toISOString()
    }));
  }

  // Data Export/Import
  exportAllData() {
    return {
      users: this.getUsers(),
      chats: this.getChats(),
      settings: this.getSettings(),
      media: this.getMedia(),
      exportDate: new Date().toISOString(),
      version: '1.0.0'
    };
  }

  importData(data) {
    try {
      if (data.users) {
        localStorage.setItem('dreamLink_users', JSON.stringify(data.users));
      }
      if (data.chats) {
        localStorage.setItem('dreamLink_chats', JSON.stringify(data.chats));
      }
      if (data.settings) {
        localStorage.setItem('dreamLink_settings', JSON.stringify(data.settings));
      }
      if (data.media) {
        localStorage.setItem('dreamLink_media', JSON.stringify(data.media));
      }
      return { success: true, message: 'Data imported successfully' };
    } catch (error) {
      return { success: false, message: 'Failed to import data: ' + error.message };
    }
  }

  // Data Backup
  createBackup() {
    const backup = this.exportAllData();
    const backupKey = `dreamLink_backup_${Date.now()}`;
    localStorage.setItem(backupKey, JSON.stringify(backup));
    return backupKey;
  }

  getBackups() {
    const backups = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('dreamLink_backup_')) {
        try {
          const backup = JSON.parse(localStorage.getItem(key));
          backups.push({
            key,
            date: backup.exportDate,
            timestamp: parseInt(key.split('_')[2])
          });
        } catch (e) {
          // Skip invalid backups
        }
      }
    }
    return backups.sort((a, b) => b.timestamp - a.timestamp);
  }

  restoreBackup(backupKey) {
    try {
      const backup = JSON.parse(localStorage.getItem(backupKey));
      return this.importData(backup);
    } catch (error) {
      return { success: false, message: 'Failed to restore backup: ' + error.message };
    }
  }

  // Data Cleanup
  clearAllData() {
    const keys = ['dreamLink_users', 'dreamLink_chats', 'dreamLink_settings', 'dreamLink_media'];
    keys.forEach(key => localStorage.removeItem(key));
    
    // Remove all backups
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith('dreamLink_backup_')) {
        localStorage.removeItem(key);
      }
    }
  }

  // Storage Statistics
  getStorageStats() {
    const users = this.getUsers();
    const chats = this.getChats();
    const media = this.getMedia();
    
    let totalMessages = 0;
    chats.forEach(chat => {
      totalMessages += chat.messages.length;
    });

    return {
      users: users.length,
      chats: chats.length,
      messages: totalMessages,
      mediaFiles: Object.keys(media).length,
      totalStorageSize: this.getStorageSize()
    };
  }

  getStorageSize() {
    let totalSize = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key) && key.startsWith('dreamLink_')) {
        totalSize += localStorage[key].length;
      }
    }
    return totalSize;
  }
}

// Create and export a singleton instance
const localStorageService = new LocalStorageService();
export default localStorageService; 