const { clerkMiddleware, getAuth, clerkClient, verifyToken } = require('@clerk/express');
const User = require('../models/User');

/**
 * Checks whether Clerk keys are configured in environment variables.
 */
function isClerkConfigured() {
  const pk = process.env.CLERK_PUBLISHABLE_KEY || '';
  const sk = process.env.CLERK_SECRET_KEY || '';
  return (
    Boolean(pk && sk) &&
    !pk.includes('your_publishable_key') &&
    !sk.includes('your_secret_key')
  );
}

/**
 * Mounts @clerk/express clerkMiddleware only when Clerk keys are configured.
 * Prevents startup/request crashes before keys are placed in backend/.env.
 */
function initClerkMiddleware() {
  let activeMiddleware = null;

  return (req, res, next) => {
    if (!isClerkConfigured()) {
      return next();
    }
    if (!activeMiddleware) {
      activeMiddleware = clerkMiddleware();
    }
    return activeMiddleware(req, res, next);
  };
}

/**
 * Synchronizes or provisions a User document in MongoDB for an authenticated Clerk userId.
 * The first user provisioned in the database is automatically granted the 'admin' role.
 */
async function syncOrFetchUser(clerkId, sessionClaims = {}, clerkApiClient = clerkClient) {
  let user = await User.findOne({ clerkId });

  let clerkProfile = null;
  if (!user && clerkApiClient && clerkApiClient.users && isClerkConfigured()) {
    try {
      clerkProfile = await clerkApiClient.users.getUser(clerkId);
    } catch (err) {
      console.warn(`[Auth] Could not fetch Clerk user profile for ${clerkId}: ${err.message}`);
    }
  }

  const metadataRole =
    clerkProfile?.publicMetadata?.role ||
    sessionClaims?.metadata?.role ||
    sessionClaims?.publicMetadata?.role;

  const validMetadataRole = User.VALID_ROLES.includes(metadataRole) ? metadataRole : null;

  if (!user) {
    const primaryEmail =
      clerkProfile?.emailAddresses?.find(
        (e) => e.id === clerkProfile.primaryEmailAddressId
      )?.emailAddress ||
      clerkProfile?.emailAddresses?.[0]?.emailAddress ||
      sessionClaims?.email ||
      '';

    const firstName = clerkProfile?.firstName || sessionClaims?.firstName || '';
    const lastName = clerkProfile?.lastName || sessionClaims?.lastName || '';
    const fullName =
      [firstName, lastName].filter(Boolean).join(' ') ||
      clerkProfile?.username ||
      primaryEmail ||
      clerkId;
    const imageUrl = clerkProfile?.imageUrl || sessionClaims?.imageUrl || '';

    const existingCount = await User.countDocuments();
    const assignedRole = validMetadataRole || (existingCount === 0 ? 'admin' : 'viewer');

    user = await User.create({
      clerkId,
      email: primaryEmail,
      firstName,
      lastName,
      fullName,
      imageUrl,
      role: assignedRole,
      lastLoginAt: new Date()
    });

    console.log(`[Auth] Provisioned new user ${user.email || clerkId} with role '${user.role}'.`);
  } else {
    let needsSave = false;

    // Keep Clerk publicMetadata.role in sync if explicitly configured on Clerk dashboard
    if (validMetadataRole && user.role !== validMetadataRole) {
      user.role = validMetadataRole;
      needsSave = true;
    }

    // Throttle lastLoginAt updates to once per 60 seconds
    if (!user.lastLoginAt || Date.now() - new Date(user.lastLoginAt).getTime() > 60000) {
      user.lastLoginAt = new Date();
      needsSave = true;
    }

    if (needsSave) {
      await user.save();
    }
  }

  return user;
}

/**
 * Factory to build auth/RBAC Express middlewares with injectable dependencies (for unit testing).
 */
function createAuthMiddlewares(deps = {}) {
  const resolveAuth = deps.getAuth || getAuth;
  const checkConfigured = deps.isClerkConfigured || isClerkConfigured;
  const resolveUser = deps.syncOrFetchUser || syncOrFetchUser;

  /**
   * Requires a valid authenticated Clerk session and active MongoDB user profile.
   */
  const requireAuth = async (req, res, next) => {
    try {
      if (!checkConfigured()) {
        return res.status(503).json({
          success: false,
          code: 'CLERK_NOT_CONFIGURED',
          error: 'Clerk authentication is not configured. Set CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY in backend/.env.'
        });
      }

      const auth = resolveAuth(req);
      if (!auth || !auth.userId) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required. Please sign in with Clerk.'
        });
      }

      const user = await resolveUser(auth.userId, auth.sessionClaims);
      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          error: 'Your account has been deactivated by an administrator.'
        });
      }

      req.authUserId = auth.userId;
      req.user = user;
      return next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        error: `Authentication failed: ${error.message}`
      });
    }
  };

  /**
   * Role-Based Access Control (RBAC) authorization middleware.
   */
  const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required.'
        });
      }

      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          error: `Authorization denied. Required role: ${allowedRoles.join(' or ')}. Your current role is '${req.user.role}'.`,
          requiredRoles: allowedRoles,
          currentRole: req.user.role
        });
      }

      return next();
    };
  };

  /**
   * Allows telemetry ingestion from either:
   * 1. IoT devices / simulators presenting a valid x-api-key header matching INGESTION_API_KEY
   * 2. Authenticated Clerk users with 'admin' or 'operator' role
   */
  const requireIngestAuth = async (req, res, next) => {
    const apiKeyHeader = req.headers['x-api-key'];
    const configuredKey = process.env.INGESTION_API_KEY;

    if (apiKeyHeader && configuredKey && apiKeyHeader === configuredKey) {
      req.ingestSource = 'device-api-key';
      return next();
    }

    return requireAuth(req, res, () => {
      return requireRole('admin', 'operator')(req, res, next);
    });
  };

  return { requireAuth, requireRole, requireIngestAuth };
}

const defaultMiddlewares = createAuthMiddlewares();

/**
 * Verifies a Clerk session JWT for Socket.IO connections.
 */
async function verifySocketToken(token) {
  if (!isClerkConfigured()) {
    return { authenticated: false, reason: 'CLERK_NOT_CONFIGURED' };
  }
  if (!token) {
    return { authenticated: false, reason: 'MISSING_TOKEN' };
  }

  try {
    const payload = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY
    });
    if (!payload || !payload.sub) {
      return { authenticated: false, reason: 'INVALID_TOKEN' };
    }
    const user = await syncOrFetchUser(payload.sub, payload);
    if (!user.isActive) {
      return { authenticated: false, reason: 'USER_DEACTIVATED' };
    }
    return { authenticated: true, user };
  } catch (err) {
    return { authenticated: false, reason: err.message };
  }
}

module.exports = {
  isClerkConfigured,
  initClerkMiddleware,
  syncOrFetchUser,
  createAuthMiddlewares,
  verifySocketToken,
  requireAuth: defaultMiddlewares.requireAuth,
  requireRole: defaultMiddlewares.requireRole,
  requireIngestAuth: defaultMiddlewares.requireIngestAuth
};
