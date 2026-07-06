import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import UserService from '../services/userService.js';

const router = express.Router();

// Get user profile
router.get('/profile', verifyAuth, async (req, res) => {
  try {
    const user = await UserService.getUserById(req.userId);

    res.json({
      success: true,
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        organization: user.organization,
        role: user.role,
        documentCount: user.documents?.length || 0,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user profile
router.patch('/profile', verifyAuth, async (req, res) => {
  try {
    const { name, organization } = req.body;

    if (!name && !organization) {
      return res.status(400).json({ error: 'At least one field must be updated' });
    }

    const user = await UserService.updateUserProfile(req.userId, {
      name,
      organization
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        organization: user.organization
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Change password
router.post('/change-password', verifyAuth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ error: 'Both old and new passwords are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters' });
    }

    const result = await UserService.changePassword(req.userId, oldPassword, newPassword);

    res.json({
      success: true,
      message: result.message
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete user account
router.delete('/account', verifyAuth, async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: 'Password is required to delete account' });
    }

    // Verify password before deletion
    const isValid = await UserService.verifyPassword(req.userId, password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    await UserService.deleteUser(req.userId);

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
