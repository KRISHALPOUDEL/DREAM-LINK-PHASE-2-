// Local Chat Service for DREAM LINK
// Handles all chat operations locally without server dependency

import localStorageService from './localStorage';
import localAuthService from './localAuth';

class LocalChatService {
  constructor() {
    this.currentUser = null;
  }

  // Set current user
  setCurrentUser(user) {
    this.currentUser = user;
  }

  // Get all chats for current user
  getChats() {
    if (!this.currentUser) return [];
    
    const allChats = localStorageService.getChats();
    return allChats.filter(chat => 
      chat.members && chat.members.includes(this.currentUser.id)
    );
  }

  // Create a new chat
  createChat(chatData) {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    const newChat = localStorageService.createChat({
      ...chatData,
      members: [this.currentUser.id, ...(chatData.members || [])],
      createdBy: this.currentUser.id
    });
    
    return newChat;
  }

  // Update chat (pin, mute, etc.)
  updateChat(chatId, updates) {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    const chat = localStorageService.updateChat(chatId, updates);
    return chat;
  }

  // Add message to chat
  addMessage(chatId, messageData) {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    const message = localStorageService.addMessage(chatId, {
      ...messageData,
      senderId: this.currentUser.id,
      senderName: this.currentUser.name,
      senderAvatar: this.currentUser.avatar
    });
    
    return message;
  }

  // Update message
  updateMessage(chatId, messageId, updates) {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    const message = localStorageService.updateMessage(chatId, messageId, updates);
    return message;
  }

  // Delete message
  deleteMessage(chatId, messageId) {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    // Check if user is admin or message owner
    const chat = localStorageService.getChats().find(c => c.id === chatId);
    const message = chat?.messages?.find(m => m.id === messageId);
    
    if (!message) throw new Error('Message not found');
    
    if (message.senderId !== this.currentUser.id && this.currentUser.role !== 'admin') {
      throw new Error('Not authorized to delete this message');
    }
    
    return localStorageService.deleteMessage(chatId, messageId);
  }

  // Mark messages as read
  markMessagesAsRead(chatId, messageIds) {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    const chats = localStorageService.getChats();
    const chatIndex = chats.findIndex(c => c.id === chatId);
    
    if (chatIndex === -1) throw new Error('Chat not found');
    
    chats[chatIndex].messages = chats[chatIndex].messages.map(msg => {
      if (messageIds.includes(msg.id)) {
        if (!msg.readBy) msg.readBy = [];
        if (!msg.readBy.includes(this.currentUser.id)) {
          msg.readBy.push(this.currentUser.id);
        }
      }
      return msg;
    });
    
    localStorageService.saveChats(chats);
    return { success: true };
  }

  // Pin/unpin chat
  toggleChatPin(chatId, pin) {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    return this.updateChat(chatId, { pinned: pin });
  }

  // Mute/unmute chat
  toggleChatMute(chatId, mute) {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    return this.updateChat(chatId, { muted: mute });
  }

  // Block/unblock user
  toggleUserBlock(userId, block) {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    const users = localStorageService.getUsers();
    const currentUserIndex = users.findIndex(u => u.id === this.currentUser.id);
    
    if (currentUserIndex === -1) throw new Error('User not found');
    
    if (!users[currentUserIndex].blockedUsers) {
      users[currentUserIndex].blockedUsers = [];
    }
    
    if (block) {
      if (!users[currentUserIndex].blockedUsers.includes(userId)) {
        users[currentUserIndex].blockedUsers.push(userId);
      }
    } else {
      users[currentUserIndex].blockedUsers = users[currentUserIndex].blockedUsers.filter(id => id !== userId);
    }
    
    localStorageService.saveUsers(users);
    return { success: true, blockedUsers: users[currentUserIndex].blockedUsers };
  }

  // Get blocked users
  getBlockedUsers() {
    if (!this.currentUser) return [];
    
    const users = localStorageService.getUsers();
    const currentUser = users.find(u => u.id === this.currentUser.id);
    
    return currentUser?.blockedUsers || [];
  }

  // Admin functions
  adminDeleteMessage(chatId, messageId) {
    if (!this.currentUser || this.currentUser.role !== 'admin') {
      throw new Error('Admin privileges required');
    }
    
    return localStorageService.deleteMessage(chatId, messageId);
  }

  adminBlockUser(userId, block) {
    if (!this.currentUser || this.currentUser.role !== 'admin') {
      throw new Error('Admin privileges required');
    }
    
    const users = localStorageService.getUsers();
    const targetUserIndex = users.findIndex(u => u.id === userId);
    
    if (targetUserIndex === -1) throw new Error('User not found');
    
    users[targetUserIndex].blocked = block;
    localStorageService.saveUsers(users);
    
    return { success: true, user: users[targetUserIndex] };
  }

  // Get all users (for admin)
  getAllUsers() {
    if (!this.currentUser || this.currentUser.role !== 'admin') {
      throw new Error('Admin privileges required');
    }
    
    return localStorageService.getUsers().map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin,
      blocked: user.blocked || false
    }));
  }

  // Search messages
  searchMessages(query) {
    if (!this.currentUser) return [];
    
    const chats = this.getChats();
    const results = [];
    
    chats.forEach(chat => {
      chat.messages.forEach(message => {
        if (message.text && message.text.toLowerCase().includes(query.toLowerCase())) {
          results.push({
            chatId: chat.id,
            chatName: chat.name,
            message: message
          });
        }
      });
    });
    
    return results;
  }

  // Get chat statistics
  getChatStats() {
    if (!this.currentUser) return {};
    
    const chats = this.getChats();
    let totalMessages = 0;
    let totalUnread = 0;
    
    chats.forEach(chat => {
      totalMessages += chat.messages.length;
      totalUnread += chat.messages.filter(msg => 
        !msg.readBy || !msg.readBy.includes(this.currentUser.id)
      ).length;
    });
    
    return {
      totalChats: chats.length,
      totalMessages,
      totalUnread,
      pinnedChats: chats.filter(c => c.pinned).length,
      mutedChats: chats.filter(c => c.muted).length
    };
  }

  // Export chat data
  exportChatData() {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    const chats = this.getChats();
    const users = localStorageService.getUsers();
    
    return {
      chats,
      users: users.filter(u => chats.some(c => c.members.includes(u.id))),
      exportDate: new Date().toISOString(),
      exportedBy: this.currentUser.id
    };
  }

  // Import chat data
  importChatData(data) {
    if (!this.currentUser) throw new Error('User not authenticated');
    
    try {
      if (data.chats) {
        const existingChats = localStorageService.getChats();
        const newChats = data.chats.filter(chat => 
          !existingChats.find(ec => ec.id === chat.id)
        );
        
        if (newChats.length > 0) {
          const allChats = [...existingChats, ...newChats];
          localStorageService.saveChats(allChats);
        }
      }
      
      if (data.users) {
        const existingUsers = localStorageService.getUsers();
        const newUsers = data.users.filter(user => 
          !existingUsers.find(eu => eu.id === user.id)
        );
        
        if (newUsers.length > 0) {
          const allUsers = [...existingUsers, ...newUsers];
          localStorageService.saveUsers(allUsers);
        }
      }
      
      return { success: true, message: 'Chat data imported successfully' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}

// Create and export a singleton instance
const localChatService = new LocalChatService();
export default localChatService; 