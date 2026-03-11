import * as SecureStore from 'expo-secure-store';
import { storeToken, getToken, clearToken } from '../../services/authService';

jest.mock('expo-secure-store');

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('storeToken', () => {
    it('should store token in SecureStore', async () => {
      const token = 'ghp_test123';
      await storeToken(token);
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('github_token', token);
    });
  });

  describe('getToken', () => {
    it('should retrieve token from SecureStore', async () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('ghp_test123');
      const token = await getToken();
      expect(token).toBe('ghp_test123');
    });

    it('should return null if no token exists', async () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
      const token = await getToken();
      expect(token).toBeNull();
    });
  });

  describe('clearToken', () => {
    it('should delete token from SecureStore', async () => {
      await clearToken();
      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('github_token');
    });
  });
});
