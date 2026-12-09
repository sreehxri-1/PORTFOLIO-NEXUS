import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { LOCAL_PORTFOLIO_DATA } from '../data/portfolioData';
import {
  fetchAllPortfolioData,
  saveProfile,
  upsertCollectionItem,
  deleteCollectionItem,
  publishAllPendingCertificates,
  uploadStorageAsset,
  deleteStorageAsset,
  submitContactMessage,
  updateContactMessageStatus,
  resetLocalPortfolioData,
} from '../services/portfolioService';

const PortfolioContext = createContext(null);
const IS_LOCAL_DEV = import.meta.env.DEV;

export function PortfolioProvider({ children }) {
  const [data, setData] = useState(LOCAL_PORTFOLIO_DATA);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState('');
  const [dataMode, setDataMode] = useState(isSupabaseConfigured ? 'supabase' : 'local');
  const [session, setSession] = useState(null);
  const [localAdminSignedIn, setLocalAdminSignedIn] = useState(() => {
    if (!IS_LOCAL_DEV || isSupabaseConfigured) return false;
    try {
      return sessionStorage.getItem('nexus_local_admin_auth') === 'true';
    } catch {
      return false;
    }
  });
  const [activeZone, setActiveZone] = useState('tech-lab');
  const [selectedProjectSlug, setSelectedProjectSlug] = useState(null);
  const [parkViewMode, setParkViewMode] = useState('3d');
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const refreshData = useCallback(async (includeMessages = false) => {
    setLoading(true);
    setBackendError('');
    try {
      const result = await fetchAllPortfolioData(includeMessages);
      setData(result.data);
      setDataMode(result.mode);
      if (result.error) {
        setBackendError(result.error);
      }
    } catch (err) {
      setDataMode('error');
      setBackendError(err.message || 'Failed to load portfolio data from Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function init() {
      let currentSession = null;
      if (isSupabaseConfigured && supabase) {
        const { data: authData } = await supabase.auth.getSession();
        currentSession = authData?.session || null;
        if (mounted) setSession(currentSession);
      }
      await refreshData(Boolean(currentSession));
    }

    init();

    if (isSupabaseConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, nextSession) => {
        setSession(nextSession);
        refreshData(Boolean(nextSession));
      });
      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    }

    return () => {
      mounted = false;
    };
  }, [refreshData]);

  const navigateToSection = useCallback((sectionId) => {
    setActiveZone(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const signInAdmin = useCallback(async (usernameOrEmail, password) => {
    const cleanIdentity = String(usernameOrEmail || '').trim();
    const cleanPass = String(password || '');

    if (!isSupabaseConfigured || !supabase) {
      if (!IS_LOCAL_DEV) {
        throw new Error(
          'Production admin access requires Supabase Auth. Local demo authentication is disabled in production.'
        );
      }
      if (cleanIdentity !== 'admin' || cleanPass !== '1717') {
        throw new Error('Invalid local development credentials.');
      }
      try {
        sessionStorage.setItem('nexus_local_admin_auth', 'true');
      } catch {
        // Ignore storage errors
      }
      setLocalAdminSignedIn(true);
      await refreshData(true);
      return { local: true };
    }

    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: cleanIdentity,
      password: cleanPass,
    });
    if (error) throw error;
    return authData;
  }, [refreshData]);

  const signOutAdmin = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      try {
        sessionStorage.removeItem('nexus_local_admin_auth');
      } catch {
        // Ignore storage errors
      }
      setLocalAdminSignedIn(false);
      return;
    }
    await supabase.auth.signOut();
  }, []);

  const updateProfile = useCallback(
    async (payload) => {
      const saved = await saveProfile(payload);
      await refreshData(true);
      return saved;
    },
    [refreshData]
  );

  const saveRecord = useCallback(
    async (table, item) => {
      const saved = await upsertCollectionItem(table, item);
      await refreshData(true);
      return saved;
    },
    [refreshData]
  );

  const removeRecord = useCallback(
    async (table, id) => {
      await deleteCollectionItem(table, id);
      await refreshData(true);
    },
    [refreshData]
  );

  const publishPendingCertificates = useCallback(async () => {
    await publishAllPendingCertificates();
    await refreshData(true);
  }, [refreshData]);

  const uploadAsset = useCallback(
    async (file, options) => {
      const asset = await uploadStorageAsset(file, options);
      await refreshData(true);
      return asset;
    },
    [refreshData]
  );

  const removeAsset = useCallback(
    async (asset) => {
      await deleteStorageAsset(asset);
      await refreshData(true);
    },
    [refreshData]
  );

  const sendContact = useCallback(
    async (payload) => {
      const saved = await submitContactMessage(payload);
      if (session || localAdminSignedIn) {
        await refreshData(true);
      }
      return saved;
    },
    [session, localAdminSignedIn, refreshData]
  );

  const setMessageStatus = useCallback(
    async (id, status) => {
      await updateContactMessageStatus(id, status);
      await refreshData(true);
    },
    [refreshData]
  );

  const restoreLocalPortfolio = useCallback(async () => {
    const fresh = resetLocalPortfolioData();
    setData(fresh);
  }, []);

  const isAuthenticated = isSupabaseConfigured
    ? Boolean(session)
    : Boolean(IS_LOCAL_DEV && localAdminSignedIn);

  return (
    <PortfolioContext.Provider
      value={{
        data,
        loading,
        backendError,
        dataMode,
        isSupabaseConfigured,
        isLocalDev: IS_LOCAL_DEV,
        session,
        isAuthenticated,
        activeZone,
        setActiveZone,
        navigateToSection,
        selectedProjectSlug,
        setSelectedProjectSlug,
        parkViewMode,
        setParkViewMode,
        reducedMotion,
        refreshData,
        signInAdmin,
        signOutAdmin,
        updateProfile,
        saveRecord,
        removeRecord,
        publishPendingCertificates,
        uploadAsset,
        removeAsset,
        sendContact,
        setMessageStatus,
        restoreLocalPortfolio,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return ctx;
}
