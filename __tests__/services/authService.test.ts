import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import {
  storeToken,
  getToken,
  clearToken,
  initiateDeviceFlow,
  pollForAccessToken
} from '../../services/authService';

jest.mock('expo-secure-store');
jest.mock('expo-constants', () => ({
  expoConfig: {
    extra: {
      githubOAuthClientId: 'test_client_id'
    }
  }
}));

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

  describe('Device Flow', () => {
    beforeEach(() => {
      global.fetch = jest.fn();
    });

    describe('initiateDeviceFlow', () => {
      it('should initiate device flow', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
          ok: true,
          json: async () => ({
            device_code: 'test_device',
            user_code: 'ABCD-1234',
            verification_uri: 'https://github.com/login/device',
            expires_in: 900,
            interval: 5
          })
        });

        const result = await initiateDeviceFlow();
        expect(result.user_code).toBe('ABCD-1234');
        expect(result.device_code).toBe('test_device');
        expect(result.verification_uri).toBe('https://github.com/login/device');
        expect(result.expires_in).toBe(900);
        expect(result.interval).toBe(5);
      });

      it('should throw error on HTTP failure', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
          ok: false,
          status: 500
        });

        await expect(initiateDeviceFlow()).rejects.toThrow('Device flow failed: 500');
      });

      it('should throw error if client ID is not configured', async () => {
        const originalConfig = Constants.expoConfig;
        (Constants as any).expoConfig = { extra: {} };

        await expect(initiateDeviceFlow()).rejects.toThrow('GitHub OAuth Client ID not configured');

        (Constants as any).expoConfig = originalConfig;
      });
    });

    describe('pollForAccessToken', () => {
      it('should handle authorization pending', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
          ok: true,
          json: async () => ({ error: 'authorization_pending' })
        });

        const result = await pollForAccessToken('test_device');
        expect(result.status).toBe('pending');
      });

      it('should handle slow_down', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
          ok: true,
          json: async () => ({ error: 'slow_down' })
        });

        const result = await pollForAccessToken('test_device');
        expect(result.status).toBe('slow_down');
        if (result.status === 'slow_down') {
          expect(result.newInterval).toBe(10);
        }
      });

      it('should handle expired_token', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
          ok: true,
          json: async () => ({ error: 'expired_token' })
        });

        const result = await pollForAccessToken('test_device');
        expect(result.status).toBe('error');
        if (result.status === 'error') {
          expect(result.error).toBe('Code expired. Please try again.');
        }
      });

      it('should handle access_denied', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
          ok: true,
          json: async () => ({ error: 'access_denied' })
        });

        const result = await pollForAccessToken('test_device');
        expect(result.status).toBe('error');
        if (result.status === 'error') {
          expect(result.error).toBe('Authorization denied.');
        }
      });

      it('should return access token on success', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
          ok: true,
          json: async () => ({
            access_token: 'gho_test123',
            token_type: 'bearer',
            scope: 'repo read:org'
          })
        });

        const result = await pollForAccessToken('test_device');
        expect(result.status).toBe('success');
        if (result.status === 'success') {
          expect(result.accessToken).toBe('gho_test123');
        }
      });

      it('should handle HTTP errors', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
          ok: false,
          status: 503
        });

        const result = await pollForAccessToken('test_device');
        expect(result.status).toBe('error');
        if (result.status === 'error') {
          expect(result.error).toBe('HTTP 503');
        }
      });

      it('should handle unknown errors', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
          ok: true,
          json: async () => ({ error: 'unknown_error' })
        });

        const result = await pollForAccessToken('test_device');
        expect(result.status).toBe('error');
        if (result.status === 'error') {
          expect(result.error).toBe('unknown_error');
        }
      });

      it('should handle missing access token in success response', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
          ok: true,
          json: async () => ({
            token_type: 'bearer',
            scope: 'repo'
          })
        });

        const result = await pollForAccessToken('test_device');
        expect(result.status).toBe('error');
        if (result.status === 'error') {
          expect(result.error).toBe('No access token in response');
        }
      });

      it('should throw error if client ID is not configured', async () => {
        const originalConfig = Constants.expoConfig;
        (Constants as any).expoConfig = { extra: {} };

        await expect(pollForAccessToken('test_device')).rejects.toThrow('GitHub OAuth Client ID not configured');

        (Constants as any).expoConfig = originalConfig;
      });
    });
  });
});
