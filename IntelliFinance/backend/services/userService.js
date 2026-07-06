import User from '../models/User.js';
import bcrypt from 'bcrypt';

export class UserService {
  // Create new user
  static async createUser(userData) {
    try {
      const { email, name, password, organization } = userData;

      // Check if user exists
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        throw new Error('User already exists with this email');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      const user = new User({
        email: email.toLowerCase(),
        name,
        password: hashedPassword,
        organization: organization || null,
        role: 'user'
      });

      await user.save();

      // Return user without password
      const userObject = user.toObject();
      delete userObject.password;
      return userObject;
    } catch (error) {
      throw new Error(`Failed to create user: ${error.message}`);
    }
  }

  // Get user by ID
  static async getUserById(userId) {
    try {
      const user = await User.findById(userId).select('-password').populate('documents');
      if (!user) {
        throw new Error('User not found');
      }
      return user;
    } catch (error) {
      throw new Error(`Failed to retrieve user: ${error.message}`);
    }
  }

  // Get user by email
  static async getUserByEmail(email) {
    try {
      const user = await User.findOne({ email: email.toLowerCase() });
      return user;
    } catch (error) {
      throw new Error(`Failed to retrieve user: ${error.message}`);
    }
  }

  // Update user profile
  static async updateUserProfile(userId, updateData) {
    try {
      const { name, organization } = updateData;

      const user = await User.findByIdAndUpdate(
        userId,
        {
          ...(name && { name }),
          ...(organization && { organization })
        },
        { new: true, runValidators: true }
      ).select('-password');

      if (!user) {
        throw new Error('User not found');
      }

      return user;
    } catch (error) {
      throw new Error(`Failed to update user: ${error.message}`);
    }
  }

  // Verify password
  static async verifyPassword(userId, password) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const isValid = await bcrypt.compare(password, user.password);
      return isValid;
    } catch (error) {
      throw new Error(`Password verification failed: ${error.message}`);
    }
  }

  // Change password
  static async changePassword(userId, oldPassword, newPassword) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const isValid = await bcrypt.compare(oldPassword, user.password);
      if (!isValid) {
        throw new Error('Invalid current password');
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      user.password = hashedPassword;
      await user.save();

      return { success: true, message: 'Password changed successfully' };
    } catch (error) {
      throw new Error(`Failed to change password: ${error.message}`);
    }
  }

  // Add document to user
  static async addDocumentToUser(userId, documentId) {
    try {
      const user = await User.findByIdAndUpdate(
        userId,
        { $push: { documents: documentId } },
        { new: true }
      );

      if (!user) {
        throw new Error('User not found');
      }

      return user;
    } catch (error) {
      throw new Error(`Failed to add document: ${error.message}`);
    }
  }

  // Remove document from user
  static async removeDocumentFromUser(userId, documentId) {
    try {
      const user = await User.findByIdAndUpdate(
        userId,
        { $pull: { documents: documentId } },
        { new: true }
      );

      if (!user) {
        throw new Error('User not found');
      }

      return user;
    } catch (error) {
      throw new Error(`Failed to remove document: ${error.message}`);
    }
  }

  // Delete user and related documents
  static async deleteUser(userId) {
    try {
      const user = await User.findByIdAndDelete(userId);

      if (!user) {
        throw new Error('User not found');
      }

      // Note: In production, you'd also delete associated documents and files
      // This is handled by cascade delete or cleanup job

      return { success: true, userId };
    } catch (error) {
      throw new Error(`Failed to delete user: ${error.message}`);
    }
  }
}

export default UserService;
