import React from 'react';
import ReactDOM from 'react-dom/client';
import { ClerkProvider } from "@clerk/react";
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import ClerkSetupNotice from './pages/ClerkSetupNotice.jsx';
import './index.css';

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const isClerkKeyConfigured =
  Boolean(PUBLISHABLE_KEY) &&
  !PUBLISHABLE_KEY.includes('your_publishable_key') &&
  PUBLISHABLE_KEY.startsWith('pk_');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isClerkKeyConfigured ? (
      <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
        <AuthProvider>
          <App />
        </AuthProvider>
      </ClerkProvider>
    ) : (
      <ClerkSetupNotice />
    )}
  </React.StrictMode>
);
