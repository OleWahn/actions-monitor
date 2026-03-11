import { detectRunnerType, getMultiplier, calculateWeightedMinutes } from '../../utils/runnerMultipliers';
import { WorkflowRun } from '../../types/github';

describe('runnerMultipliers', () => {
  describe('detectRunnerType', () => {
    it('should detect ubuntu runner from labels', () => {
      expect(detectRunnerType(['ubuntu-latest'])).toBe('ubuntu');
      expect(detectRunnerType(['ubuntu-22.04'])).toBe('ubuntu');
      expect(detectRunnerType(['linux'])).toBe('ubuntu');
    });

    it('should detect windows runner from labels', () => {
      expect(detectRunnerType(['windows-latest'])).toBe('windows');
      expect(detectRunnerType(['windows-2022'])).toBe('windows');
    });

    it('should detect macos runner from labels', () => {
      expect(detectRunnerType(['macos-latest'])).toBe('macos');
      expect(detectRunnerType(['macos-13'])).toBe('macos');
    });

    it('should default to ubuntu for unknown labels', () => {
      expect(detectRunnerType(['unknown-runner'])).toBe('ubuntu');
      expect(detectRunnerType([])).toBe('ubuntu');
    });

    it('should handle mixed labels and pick first match', () => {
      expect(detectRunnerType(['self-hosted', 'ubuntu-latest'])).toBe('ubuntu');
    });
  });

  describe('getMultiplier', () => {
    it('should return correct multipliers', () => {
      expect(getMultiplier('ubuntu')).toBe(1);
      expect(getMultiplier('windows')).toBe(2);
      expect(getMultiplier('macos')).toBe(10);
    });
  });

  describe('calculateWeightedMinutes', () => {
    it('should calculate weighted minutes for ubuntu runner', () => {
      const run: Partial<WorkflowRun> = {
        run_started_at: '2026-03-11T10:00:00Z',
        updated_at: '2026-03-11T10:05:30Z', // 5.5 minutes
      };

      const result = calculateWeightedMinutes(
        run as WorkflowRun,
        ['ubuntu-latest']
      );

      expect(result).toBe(6); // 5.5 rounded up, multiplied by 1
    });

    it('should calculate weighted minutes for windows runner', () => {
      const run: Partial<WorkflowRun> = {
        run_started_at: '2026-03-11T10:00:00Z',
        updated_at: '2026-03-11T10:10:00Z', // 10 minutes
      };

      const result = calculateWeightedMinutes(
        run as WorkflowRun,
        ['windows-latest']
      );

      expect(result).toBe(20); // 10 * 2
    });

    it('should calculate weighted minutes for macos runner', () => {
      const run: Partial<WorkflowRun> = {
        run_started_at: '2026-03-11T10:00:00Z',
        updated_at: '2026-03-11T10:03:00Z', // 3 minutes
      };

      const result = calculateWeightedMinutes(
        run as WorkflowRun,
        ['macos-13']
      );

      expect(result).toBe(30); // 3 * 10
    });

    it('should handle runs with no labels', () => {
      const run: Partial<WorkflowRun> = {
        run_started_at: '2026-03-11T10:00:00Z',
        updated_at: '2026-03-11T10:05:00Z', // 5 minutes
      };

      const result = calculateWeightedMinutes(run as WorkflowRun, []);

      expect(result).toBe(5); // Default to ubuntu multiplier (1)
    });

    it('should round up partial minutes', () => {
      const run: Partial<WorkflowRun> = {
        run_started_at: '2026-03-11T10:00:00Z',
        updated_at: '2026-03-11T10:00:01Z', // 1 second
      };

      const result = calculateWeightedMinutes(
        run as WorkflowRun,
        ['ubuntu-latest']
      );

      expect(result).toBe(1); // Should round up to 1 minute
    });
  });
});
