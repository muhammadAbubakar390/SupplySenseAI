import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ROLE_DEFINITIONS,
  adminCreateUser,
  assignUserRole,
  authenticateUser,
  confirmSalesImport,
  createCategory,
  createInitialState,
  createProduct,
  createSupplier,
  hasPermission,
  linkSupplierProduct,
  logoutSession,
  recordStockDispatchOrAdjustment,
  recordStockReceipt,
  registerUser,
  removeSupplierProductLink,
  updateProduct,
  updateReservedOrIncoming,
  updateSupplier,
  updateUserProfile,
} from '../services/supplySenseEngine';

const STORAGE_KEY = 'supplysense_ai_workspace_state_v2';

const AppContext = createContext(null);

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.products)) {
      return createInitialState();
    }
    parsed.users = parsed.users.map((u) =>
      u.fullName === 'Laiba Tariq' ? { ...u, fullName: 'Ms Laiba' } : u
    );
    if (Array.isArray(parsed.stockMovements)) {
      parsed.stockMovements = parsed.stockMovements.map((m) =>
        m.performedBy === 'Laiba Tariq' ? { ...m, performedBy: 'Ms Laiba' } : m
      );
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function AppProvider({ children }) {
  const [state, setState] = useState(loadPersistedState);
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const currentUser = useMemo(() => {
    const sess = state.activeSession;
    if (!sess || state.revokedTokens.includes(sess.token)) return null;
    const u = state.users.find((item) => item.id === sess.userId);
    return u && u.isActive ? u : null;
  }, [state]);

  const token = currentUser ? state.activeSession?.token : null;

  const can = (permission) => hasPermission(currentUser, permission);

  const actions = {
    login: (email, password) => {
      const res = authenticateUser(state, email, password);
      setState(res.state);
      return res.user;
    },
    register: (payload) => {
      const res = registerUser(state, payload);
      setState(res.state);
      return res.user;
    },
    createUserByAdmin: (payload) => {
      const res = adminCreateUser(state, token, payload);
      setState(res.state);
      return res.user;
    },
    logout: () => {
      setState((prev) => logoutSession(prev, prev.activeSession?.token));
    },
    updateProfile: (payload) => {
      const res = updateUserProfile(state, token, payload);
      setState(res.state);
      return res.user;
    },
    assignRole: (targetUserId, newRole, isActive) => {
      const next = assignUserRole(state, token, targetUserId, newRole, isActive);
      setState(next);
    },
    addCategory: (payload) => {
      const res = createCategory(state, token, payload);
      setState(res.state);
      return res.category;
    },
    addProduct: (payload) => {
      const res = createProduct(state, token, payload);
      setState(res.state);
      return res.product;
    },
    editProduct: (productId, payload) => {
      const res = updateProduct(state, token, productId, payload);
      setState(res.state);
      return res.product;
    },
    addSupplier: (payload) => {
      const res = createSupplier(state, token, payload);
      setState(res.state);
      return res.supplier;
    },
    editSupplier: (supplierId, payload) => {
      const res = updateSupplier(state, token, supplierId, payload);
      setState(res.state);
      return res.supplier;
    },
    saveSupplierProductLink: (payload) => {
      const res = linkSupplierProduct(state, token, payload);
      setState(res.state);
      return res.link;
    },
    deleteSupplierProductLink: (linkId) => {
      const next = removeSupplierProductLink(state, token, linkId);
      setState(next);
    },
    recordReceipt: (payload) => {
      const res = recordStockReceipt(state, token, payload);
      setState(res.state);
      return res;
    },
    recordDispatchOrAdjustment: (payload) => {
      const res = recordStockDispatchOrAdjustment(state, token, payload);
      setState(res.state);
      return res;
    },
    updateStockAllocation: (payload) => {
      const res = updateReservedOrIncoming(state, token, payload);
      setState(res.state);
      return res;
    },
    confirmSalesUpload: (payload) => {
      const res = confirmSalesImport(state, token, payload);
      setState(res.state);
      return res;
    },
  };

  return (
    <AppContext.Provider
      value={{
        state,
        currentUser,
        roleMeta: currentUser ? ROLE_DEFINITIONS[currentUser.role] : null,
        can,
        globalSearch,
        setGlobalSearch,
        ...actions,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
