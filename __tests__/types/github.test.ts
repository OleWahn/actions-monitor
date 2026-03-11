import {
  DeviceCodeResponse,
  AccessTokenResponse,
  DeviceFlowPollResult,
} from '../../types/github';

describe('Device Flow types', () => {
  describe('DeviceCodeResponse', () => {
    it('should have correct structure', () => {
      const response: DeviceCodeResponse = {
        device_code: 'ABC123',
        user_code: 'ABCD-1234',
        verification_uri: 'https://github.com/login/device',
        expires_in: 900,
        interval: 5,
      };

      expect(response.device_code).toBe('ABC123');
      expect(response.user_code).toBe('ABCD-1234');
      expect(response.verification_uri).toBe('https://github.com/login/device');
      expect(response.expires_in).toBe(900);
      expect(response.interval).toBe(5);
    });
  });

  describe('AccessTokenResponse', () => {
    it('should have correct structure', () => {
      const response: AccessTokenResponse = {
        access_token: 'ghu_16C7e42F292c6912E7710c838347Ae178B4a',
        token_type: 'bearer',
        scope: 'repo,gist',
      };

      expect(response.access_token).toBe('ghu_16C7e42F292c6912E7710c838347Ae178B4a');
      expect(response.token_type).toBe('bearer');
      expect(response.scope).toBe('repo,gist');
    });
  });

  describe('DeviceFlowPollResult', () => {
    it('should support pending status', () => {
      const result: DeviceFlowPollResult = { status: 'pending' };

      expect(result.status).toBe('pending');
      expect('newInterval' in result).toBe(false);
      expect('accessToken' in result).toBe(false);
      expect('error' in result).toBe(false);
    });

    it('should support slow_down status with newInterval', () => {
      const result: DeviceFlowPollResult = { status: 'slow_down', newInterval: 10 };

      expect(result.status).toBe('slow_down');
      if (result.status === 'slow_down') {
        expect(result.newInterval).toBe(10);
      }
    });

    it('should support success status with accessToken', () => {
      const result: DeviceFlowPollResult = {
        status: 'success',
        accessToken: 'ghu_16C7e42F292c6912E7710c838347Ae178B4a',
      };

      expect(result.status).toBe('success');
      if (result.status === 'success') {
        expect(result.accessToken).toBe('ghu_16C7e42F292c6912E7710c838347Ae178B4a');
      }
    });

    it('should support error status with error message', () => {
      const result: DeviceFlowPollResult = {
        status: 'error',
        error: 'Device flow expired',
      };

      expect(result.status).toBe('error');
      if (result.status === 'error') {
        expect(result.error).toBe('Device flow expired');
      }
    });

    it('should allow proper type narrowing', () => {
      const results: DeviceFlowPollResult[] = [
        { status: 'pending' },
        { status: 'slow_down', newInterval: 10 },
        { status: 'success', accessToken: 'token123' },
        { status: 'error', error: 'Failed' },
      ];

      results.forEach((result) => {
        switch (result.status) {
          case 'pending':
            expect(result.status).toBe('pending');
            break;
          case 'slow_down':
            expect(result.newInterval).toBeDefined();
            break;
          case 'success':
            expect(result.accessToken).toBeDefined();
            break;
          case 'error':
            expect(result.error).toBeDefined();
            break;
        }
      });
    });
  });
});
