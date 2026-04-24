import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import { colors, typography, spacing, radius } from '../theme';

export default function AuthScreen() {
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    const { error } =
      mode === 'signIn'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    if (error) setError(error.message);
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={s.inner}>
        <Text style={s.logo}>shiftly</Text>
        <Text style={s.sub}>session tracking for gig workers</Text>

        <View style={s.form}>
          <TextInput
            style={s.input}
            placeholder="Email"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={s.input}
            placeholder="Password"
            placeholderTextColor={colors.mutedForeground}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          {error ? <Text style={s.error}>{error}</Text> : null}

          <TouchableOpacity style={s.button} onPress={handleSubmit} disabled={loading} activeOpacity={0.8}>
            {loading
              ? <ActivityIndicator color={colors.background} />
              : <Text style={s.buttonText}>{mode === 'signIn' ? 'Sign in' : 'Create account'}</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => { setMode(mode === 'signIn' ? 'signUp' : 'signIn'); setError(''); }}>
            <Text style={s.toggle}>
              {mode === 'signIn' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  inner: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  logo: {
    fontSize: 36, fontWeight: '700', color: colors.primary,
    textAlign: 'center', marginBottom: spacing.xs,
  },
  sub: {
    fontSize: typography.size.sm, color: colors.mutedForeground,
    textAlign: 'center', marginBottom: spacing.xl * 1.5,
  },
  form: { gap: spacing.sm },
  input: {
    backgroundColor: colors.surface, color: colors.foreground,
    borderRadius: radius.lg, padding: spacing.md,
    fontSize: typography.size.base,
  },
  error: { color: colors.destructive, fontSize: typography.size.sm, textAlign: 'center' },
  button: {
    backgroundColor: colors.primary, borderRadius: radius.lg,
    padding: spacing.md, alignItems: 'center', marginTop: spacing.xs,
  },
  buttonText: { color: colors.background, fontWeight: '600', fontSize: typography.size.base },
  toggle: {
    color: colors.primary, textAlign: 'center',
    fontSize: typography.size.sm, marginTop: spacing.xs,
  },
});
