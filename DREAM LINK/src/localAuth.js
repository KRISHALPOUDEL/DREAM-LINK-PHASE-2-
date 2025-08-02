// Local Authentication Service for DREAM LINK
// Handles user authentication locally without server dependency

import bcryptjs from 'bcryptjs';
import localStorageService from './localStorage';

class LocalAuthService {
  constructor() {
    this.currentUser = null;
    this.isAuthenticated = false;
    this.loadCurrentUser();
  }

  // Load current user from localStorage
  loadCurrentUser() {
    const currentUserData = localStorage.getItem('dreamLink_currentUser');
    if (currentUserData) {
      try {
        this.currentUser = JSON.parse(currentUserData);
        this.isAuthenticated = true;
      } catch (error) {
        console.error('Failed to load current user:', error);
        this.logout();
      }
    }
  }

  // Register a new user
  async register(userData) {
    try {
      const { name, email, password, avatar } = userData;
      
      if (!name || !email || !password) {
        throw new Error('Missing required fields');
      }

      // Check if user already exists
      const existingUser = localStorageService.findUserByEmail(email);
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Hash password
      const saltRounds = 10;
      const hashedPassword = await bcryptjs.hash(password, saltRounds);

      // Create user
      const newUser = localStorageService.createUser({
        name,
        email,
        password: hashedPassword,
        avatar: avatar || '😀',
        role: 'user'
      });

      // Auto-login after registration
      this.currentUser = {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        avatar: newUser.avatar,
        role: newUser.role
      };
      this.isAuthenticated = true;
      localStorage.setItem('dreamLink_currentUser', JSON.stringify(this.currentUser));

      return {
        success: true,
        user: this.currentUser,
        message: 'Registration successful'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  // Login user
  async login(credentials) {
    try {
      const { email, password } = credentials;
      
      if (!email || !password) {
        throw new Error('Email and password are required');
      }

      // Find user by email
      const user = localStorageService.findUserByEmail(email);
      if (!user) {
        throw new Error('Invalid email or password');
      }

      // Verify password
      const isPasswordValid = await bcryptjs.compare(password, user.password);
      if (!isPasswordValid) {
        throw new Error('Invalid email or password');
      }

      // Check if user is blocked
      if (user.blocked) {
        throw new Error('Account has been blocked');
      }

      // Update last login
      localStorageService.updateUser(user.id, { lastLogin: new Date().toISOString() });

      // Set current user
      this.currentUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role
      };
      this.isAuthenticated = true;
      localStorage.setItem('dreamLink_currentUser', JSON.stringify(this.currentUser));

      return {
        success: true,
        user: this.currentUser,
        message: 'Login successful'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  // Logout user
  logout() {
    this.currentUser = null;
    this.isAuthenticated = false;
    localStorage.removeItem('dreamLink_currentUser');
  }

  // Get current user
  getCurrentUser() {
    return this.currentUser;
  }

  // Check if user is authenticated
  isUserAuthenticated() {
    return this.isAuthenticated && this.currentUser !== null;
  }

  // Update user profile
  async updateProfile(updates) {
    try {
      if (!this.isUserAuthenticated()) {
        throw new Error('User not authenticated');
      }

      const { name, email, avatar, newPassword, currentPassword } = updates;
      const user = localStorageService.findUserById(this.currentUser.id);
      
      if (!user) {
        throw new Error('User not found');
      }

      const updateData = {};

      // Update basic info
      if (name) updateData.name = name;
      if (avatar) updateData.avatar = avatar;

      // Update email if provided
      if (email && email !== user.email) {
        const existingUser = localStorageService.findUserByEmail(email);
        if (existingUser && existingUser.id !== user.id) {
          throw new Error('Email already exists');
        }
        updateData.email = email;
      }

      // Update password if provided
      if (newPassword) {
        if (!currentPassword) {
          throw new Error('Current password is required');
        }
        
        const isCurrentPasswordValid = await bcryptjs.compare(currentPassword, user.password);
        if (!isCurrentPasswordValid) {
          throw new Error('Current password is incorrect');
        }

        const saltRounds = 10;
        updateData.password = await bcryptjs.hash(newPassword, saltRounds);
      }

      // Update user
      const updatedUser = localStorageService.updateUser(user.id, updateData);
      if (!updatedUser) {
        throw new Error('Failed to update user');
      }

      // Update current user session
      this.currentUser = {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        avatar: updatedUser.avatar,
        role: updatedUser.role
      };
      localStorage.setItem('dreamLink_currentUser', JSON.stringify(this.currentUser));

      return {
        success: true,
        user: this.currentUser,
        message: 'Profile updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  // Change password
  async changePassword(currentPassword, newPassword) {
    try {
      if (!this.isUserAuthenticated()) {
        throw new Error('User not authenticated');
      }

      const user = localStorageService.findUserById(this.currentUser.id);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await bcryptjs.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        throw new Error('Current password is incorrect');
      }

      // Hash new password
      const saltRounds = 10;
      const hashedNewPassword = await bcryptjs.hash(newPassword, saltRounds);

      // Update password
      localStorageService.updateUser(user.id, { password: hashedNewPassword });

      return {
        success: true,
        message: 'Password changed successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  // Delete account
  async deleteAccount(password) {
    try {
      if (!this.isUserAuthenticated()) {
        throw new Error('User not authenticated');
      }

      const user = localStorageService.findUserById(this.currentUser.id);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify password
      const isPasswordValid = await bcryptjs.compare(password, user.password);
      if (!isPasswordValid) {
        throw new Error('Password is incorrect');
      }

      // Remove user from users list
      const users = localStorageService.getUsers();
      const updatedUsers = users.filter(u => u.id !== user.id);
      localStorageService.saveUsers(updatedUsers);

      // Logout
      this.logout();

      return {
        success: true,
        message: 'Account deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  // Get all users (for admin purposes)
  getAllUsers() {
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

  // Block/unblock user (admin function)
  toggleUserBlock(userId, block) {
    try {
      if (!this.isUserAuthenticated() || this.currentUser.role !== 'admin') {
        throw new Error('Admin privileges required');
      }

      const updatedUser = localStorageService.updateUser(userId, { blocked: block });
      if (!updatedUser) {
        throw new Error('User not found');
      }

      return {
        success: true,
        user: updatedUser,
        message: `User ${block ? 'blocked' : 'unblocked'} successfully`
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }

  // Check if user is admin
  isAdmin() {
    return this.isUserAuthenticated() && this.currentUser.role === 'admin';
  }
}

// Create and export a singleton instance
const localAuthService = new LocalAuthService();
export default localAuthService; 