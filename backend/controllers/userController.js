const { clerkClient } = require('@clerk/express');
const User = require('../models/User');
const { isClerkConfigured } = require('../middleware/authMiddleware');

/**
 * Get the currently authenticated user's profile and permissions
 * GET /api/users/me
 */
exports.getCurrentUser = async (req, res) => {
  try {
    let user = req.user;

    // Refresh latest profile details from Clerk API when available
    if (isClerkConfigured() && clerkClient?.users) {
      try {
        const clerkProfile = await clerkClient.users.getUser(req.authUserId);
        const primaryEmail =
          clerkProfile.emailAddresses?.find(
            (e) => e.id === clerkProfile.primaryEmailAddressId
          )?.emailAddress ||
          clerkProfile.emailAddresses?.[0]?.emailAddress ||
          user.email;

        user.email = primaryEmail || user.email;
        user.firstName = clerkProfile.firstName || user.firstName;
        user.lastName = clerkProfile.lastName || user.lastName;
        user.fullName =
          [clerkProfile.firstName, clerkProfile.lastName].filter(Boolean).join(' ') ||
          clerkProfile.username ||
          primaryEmail ||
          user.fullName;
        user.imageUrl = clerkProfile.imageUrl || user.imageUrl;
        await user.save();
      } catch (err) {
        // Non-fatal if Clerk Management API is temporarily unreachable
      }
    }

    return res.json({
      success: true,
      data: {
        _id: user._id,
        clerkId: user.clerkId,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        imageUrl: user.imageUrl,
        role: user.role,
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt,
        permissions: User.getPermissionsForRole(user.role)
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * List all registered users (Admin only)
 * GET /api/users
 */
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: 1 }).lean();
    return res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Update a user's RBAC role (Admin only)
 * PATCH /api/users/:id/role
 */
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!User.VALID_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        error: `Invalid role '${role}'. Allowed roles: ${User.VALID_ROLES.join(', ')}.`
      });
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    // Prevent removing the last remaining active admin
    if (targetUser.role === 'admin' && role !== 'admin') {
      const activeAdmins = await User.countDocuments({ role: 'admin', isActive: true });
      if (activeAdmins <= 1) {
        return res.status(400).json({
          success: false,
          error: 'Cannot demote the last remaining active administrator.'
        });
      }
    }

    targetUser.role = role;
    await targetUser.save();

    // Sync role to Clerk user's publicMetadata so Clerk JWT / dashboard stays consistent
    if (isClerkConfigured() && clerkClient?.users) {
      try {
        await clerkClient.users.updateUserMetadata(targetUser.clerkId, {
          publicMetadata: { role }
        });
      } catch (err) {
        console.warn(`[Users] Failed to sync role to Clerk metadata: ${err.message}`);
      }
    }

    return res.json({
      success: true,
      message: `Updated role for ${targetUser.email || targetUser.clerkId} to '${role}'.`,
      data: targetUser
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Toggle a user's active status (Admin only)
 * PATCH /api/users/:id/status
 */
exports.updateUserStatus = async (req, res) => {
  try {
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, error: 'isActive boolean is required.' });
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    if (req.user && String(targetUser._id) === String(req.user._id) && !isActive) {
      return res.status(400).json({
        success: false,
        error: 'You cannot deactivate your own administrator account.'
      });
    }

    targetUser.isActive = isActive;
    await targetUser.save();

    return res.json({
      success: true,
      message: `User ${targetUser.email || targetUser.clerkId} is now ${isActive ? 'active' : 'deactivated'}.`,
      data: targetUser
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};
