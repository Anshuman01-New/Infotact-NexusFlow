const mongoose = require('mongoose');

const VALID_ROLES = ['admin', 'operator', 'viewer'];

const UserSchema = new mongoose.Schema(
  {
    clerkId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: ''
    },
    firstName: {
      type: String,
      trim: true,
      default: ''
    },
    lastName: {
      type: String,
      trim: true,
      default: ''
    },
    fullName: {
      type: String,
      trim: true,
      default: ''
    },
    imageUrl: {
      type: String,
      default: ''
    },
    role: {
      type: String,
      enum: VALID_ROLES,
      default: 'viewer'
    },
    isActive: {
      type: Boolean,
      default: true
    },
    lastLoginAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

UserSchema.statics.VALID_ROLES = VALID_ROLES;

/**
 * Returns permission flags derived from a user role
 */
UserSchema.statics.getPermissionsForRole = function (role) {
  switch (role) {
    case 'admin':
      return {
        canViewDashboard: true,
        canManageUsers: true,
        canMutateWorkflows: true,
        canDeleteAnyWorkflow: true,
        canRegisterDevices: true,
        canDeleteDevices: true,
        canIngestTelemetry: true,
        canManageAlerts: true,
        canDeleteAlerts: true,
        canTestWebhooks: true
      };
    case 'operator':
      return {
        canViewDashboard: true,
        canManageUsers: false,
        canMutateWorkflows: true,
        canDeleteAnyWorkflow: false,
        canRegisterDevices: true,
        canDeleteDevices: false,
        canIngestTelemetry: true,
        canManageAlerts: true,
        canDeleteAlerts: false,
        canTestWebhooks: true
      };
    case 'viewer':
    default:
      return {
        canViewDashboard: true,
        canManageUsers: false,
        canMutateWorkflows: false,
        canDeleteAnyWorkflow: false,
        canRegisterDevices: false,
        canDeleteDevices: false,
        canIngestTelemetry: false,
        canManageAlerts: false,
        canDeleteAlerts: false,
        canTestWebhooks: false
      };
  }
};

module.exports = mongoose.model('User', UserSchema);
