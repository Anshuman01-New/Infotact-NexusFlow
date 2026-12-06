import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth, useUser } from "@clerk/react";
import api, { setAuthTokenGetter } from '../services/api';
import socketService from '../services/socket';

const DEFAULT_PERMISSIONS = {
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

const AuthContext = createContext({
  userProfile: null,
  role: 'viewer',
  permissions: DEFAULT_PERMISSIONS,
  loadingProfile: true,
  authError: null,
  hasRole: () => false,
  can: () => false,
  refreshProfile: async () => {}
});

export const AuthProvider = ({ children }) => {
  const { isLoaded, isSignedIn, getToken, userId } = useAuth();
  const { user: clerkUser } = useUser();

  const [userProfile, setUserProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Set token getter immediately during render so child effects never race ahead
  setAuthTokenGetter(getToken);
  socketService.setTokenGetter(getToken);

  // Also refresh references if getToken changes
  useEffect(() => {
    setAuthTokenGetter(getToken);
    socketService.setTokenGetter(getToken);
  }, [getToken]);

  const refreshProfile = useCallback(async () => {
    if (!isLoaded || !isSignedIn) {
      setUserProfile(null);
      setLoadingProfile(false);
      return;
    }

    try {
      setLoadingProfile(true);
      setAuthError(null);
      const res = await api.getCurrentUser();
      if (res && res.data) {
        setUserProfile(res.data);
      }
      // Connect WebSocket once authenticated
      socketService.connect(undefined, getToken);
    } catch (err) {
      console.error('[Auth] Failed to fetch user profile & RBAC role:', err);
      const serverMsg = err.response?.data?.error || err.message;
      setAuthError(serverMsg);
    } finally {
      setLoadingProfile(false);
    }
  }, [isLoaded, isSignedIn, getToken]);

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && userId) {
      refreshProfile();
    } else {
      setUserProfile(null);
      setAuthError(null);
      setLoadingProfile(false);
      socketService.disconnect();
    }
  }, [isLoaded, isSignedIn, userId, refreshProfile]);

  const role = userProfile?.role || 'viewer';
  const permissions = userProfile?.permissions || DEFAULT_PERMISSIONS;

  const hasRole = useCallback(
    (...roles) => roles.includes(role),
    [role]
  );

  const can = useCallback(
    (permissionKey) => Boolean(permissions[permissionKey]),
    [permissions]
  );

  return (
    <AuthContext.Provider
      value={{
        clerkUser,
        userProfile,
        role,
        permissions,
        loadingProfile,
        authError,
        hasRole,
        can,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useNexusAuth = () => useContext(AuthContext);
