import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useDashStore } from '../store/dashStore';

export default function DashScreen() {
  const { isActive, startTime, startDash, endDash } = useDashStore();

  return (
    <View style={styles.container}>
      <Text style={styles.status}>
        {isActive ? 'Dashing...' : 'Ready to Dash'}
      </Text>
      {isActive && startTime && (
        <Text style={styles.startTime}>
          Started at {startTime.toLocaleTimeString()}
        </Text>
      )}
      <TouchableOpacity
        style={[styles.button, isActive ? styles.endButton : styles.startButton]}
        onPress={isActive ? endDash : startDash}
      >
        <Text style={styles.buttonText}>
          {isActive ? 'End Dash' : 'Start Dash'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111' },
  status: { fontSize: 28, fontWeight: '600', color: '#fff', marginBottom: 12 },
  startTime: { fontSize: 14, color: '#9fa7b3', marginBottom: 40 },
  button: { width: 180, height: 180, borderRadius: 90, alignItems: 'center', justifyContent: 'center' },
  startButton: { backgroundColor: '#639922' },
  endButton: { backgroundColor: '#a32d2d' },
  buttonText: { fontSize: 22, fontWeight: '600', color: '#fff' },
});
