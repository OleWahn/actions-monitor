import { getCurrentBillingPeriod, getQuotaForPeriod } from '../../utils/billingPeriod';

describe('billingPeriod', () => {
  describe('getCurrentBillingPeriod', () => {
    it('should return first and last day of current month', () => {
      const { start, end } = getCurrentBillingPeriod();

      const now = new Date();
      const expectedStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const expectedEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

      expect(start.getTime()).toBe(expectedStart.getTime());
      expect(end.getTime()).toBe(expectedEnd.getTime());
    });

    it('should handle December correctly (year transition)', () => {
      // Mock current date to December
      jest.useFakeTimers();
      jest.setSystemTime(new Date(2024, 11, 15)); // Dec 15, 2024

      const { start, end } = getCurrentBillingPeriod();

      expect(start.getFullYear()).toBe(2024);
      expect(start.getMonth()).toBe(11); // December (0-indexed)
      expect(start.getDate()).toBe(1);

      expect(end.getFullYear()).toBe(2024);
      expect(end.getMonth()).toBe(11); // December
      expect(end.getDate()).toBe(31);

      jest.useRealTimers();
    });
  });

  describe('getQuotaForPeriod', () => {
    it('should return 2000 minutes for MVP', () => {
      const quota = getQuotaForPeriod();
      expect(quota).toBe(2000);
    });
  });
});
