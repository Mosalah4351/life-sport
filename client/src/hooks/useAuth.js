import { useSelector, useDispatch } from 'react-redux';
import {
  loginStart,
  loginSuccess,
  loginFailure,
  logout as logoutAction,
  clearError,
} from '../store/slices/authSlice';
import api from '../services/api';

export function useAuth() {
  const dispatch = useDispatch();
  const { user, token, isAuthenticated, loading, error } = useSelector(
    (state) => state.auth
  );

  const login = async (phone, password) => {
    dispatch(loginStart());
    try {
      const res = await api.post('/auth/login', { phone, password });
      dispatch(loginSuccess(res.data));
      return res.data;
    } catch (err) {
      const message =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Login failed';
      dispatch(loginFailure(message));
      throw err;
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Logout locally regardless of API response
    }
    dispatch(logoutAction());
  };

  return {
    user,
    token,
    isAuthenticated,
    loading,
    error,
    login,
    logout,
    clearError: () => dispatch(clearError()),
  };
}
