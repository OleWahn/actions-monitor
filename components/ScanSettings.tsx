import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';

interface ScanSettingsProps {
  runLimit: number;
  onRunLimitChange: (limit: number) => void;
  onScan: () => void;
  disabled?: boolean;
}

export default function ScanSettings({ runLimit, onRunLimitChange, onScan, disabled }: ScanSettingsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.setting}>
        <Text style={styles.label}>Workflow runs per repo:</Text>
        <TextInput
          style={styles.input}
          value={runLimit.toString()}
          onChangeText={(text) => {
            const num = parseInt(text) || 100;
            onRunLimitChange(Math.min(Math.max(num, 1), 1000));
          }}
          keyboardType="number-pad"
          placeholder="100"
          placeholderTextColor="#484f58"
        />
      </View>

      <TouchableOpacity
        style={[styles.button, disabled && styles.buttonDisabled]}
        onPress={onScan}
        disabled={disabled}
      >
        <Text style={styles.buttonText}>Start Scan</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#161b22',
    borderRadius: 6,
    margin: 16
  },
  setting: {
    marginBottom: 16
  },
  label: {
    fontSize: 14,
    color: '#c9d1d9',
    marginBottom: 8
  },
  input: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 6,
    padding: 12,
    color: '#c9d1d9',
    fontSize: 16
  },
  button: {
    backgroundColor: '#238636',
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center'
  },
  buttonDisabled: {
    backgroundColor: '#21262d',
    opacity: 0.5
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  }
});
