import { ThemedText } from '@/components/ThemedText'
import { useLayout } from '@/lib/layout'
import { useAuth } from '@/context/AuthContext'
import ThemeContext from '@/context/ThemeContext'
import Ionicons from '@expo/vector-icons/Ionicons'
import { CommonActions, useNavigation } from '@react-navigation/native'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import React, { useContext, useEffect, useState } from 'react'
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function AuthScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const { signIn, signUp, resetPassword, loading, session } = useAuth()
  const { theme } = useContext(ThemeContext)
  const { width, isLandscape } = useLayout()
  // Landscape tablets: branding on the left, the form on the right.
  const split = isLandscape && width >= 1000
  const navigation = useNavigation()

  // /auth is only meant to be opened on demand from Profile → Sign in. If the
  // user is already signed in OR landed here as a cold-start route (stale nav
  // state from an older build with the auth gate), bounce them to home before
  // the screen ever renders.
  const isColdStart = !router.canGoBack()

  // Single navigation path out of this screen: once a session exists (sign-in,
  // or sign-up with confirmation disabled) or on cold start, reset to tabs.
  useEffect(() => {
    if (session || isColdStart) {
      navigation.dispatch(
        CommonActions.reset({ index: 0, routes: [{ name: '(tabs)' as never }] })
      )
    }
  }, [session, isColdStart, navigation])

  if (session || isColdStart) {
    return null
  }

  const handleAuthentication = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields')
      return
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long')
      return
    }

    try {
      const result = isSignUp
        ? await signUp?.(email, password)
        : await signIn?.(email, password)
      const { error } = result ?? { error: { message: 'Auth not ready. Please try again.' } }

      if (error) {
        Alert.alert('Authentication Error', error.message ?? String(error))
        return
      }

      Keyboard.dismiss()

      if (isSignUp && (result as { needsConfirmation?: boolean })?.needsConfirmation) {
        Alert.alert(
          'Sign Up Successful',
          'Please check your email to verify your account before signing in.'
        )
        setIsSignUp(false)
        return
      }
      // Signed in: the session effect above navigates back to the tabs.
    } catch (e: any) {
      Alert.alert('Authentication Error', e?.message ?? 'Unexpected error. Please try again.')
    }
  }

  const handleForgotPassword = async () => {
    const trimmed = email.trim()
    if (!trimmed) {
      Alert.alert('Forgot password', 'Enter your email address above, then tap "Forgot password?" again.')
      return
    }
    const result = await resetPassword?.(trimmed)
    if (result?.error) {
      Alert.alert('Reset failed', result.error.message ?? String(result.error))
      return
    }
    Keyboard.dismiss()
    Alert.alert(
      'Check your email',
      'If an account exists for ' + trimmed + ', we\'ve sent a link to reset your password.'
    )
  }

  const goBackOrHome = () => {
    if (router.canGoBack()) {
      router.back()
    } else {
      navigation.dispatch(
        CommonActions.reset({ index: 0, routes: [{ name: '(tabs)' as never }] })
      )
    }
  }

  const brand = (
    <View style={styles.header}>
      <Image
        source={theme === 'dark' ? require('@/assets/images/icon-dark.png') : require('@/assets/images/icon.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <ThemedText style={styles.title}>Adkar Champ</ThemedText>
      <ThemedText style={styles.subtitle}>
        Track your daily Islamic remembrances
      </ThemedText>
    </View>
  )

  const quote = (
    <View style={styles.quote}>
      <ThemedText style={styles.quoteText}>
        &ldquo;Remember Allah often and He will remember you&rdquo;
      </ThemedText>
      <ThemedText style={styles.quoteAuthor}>
        - Hadith
      </ThemedText>
    </View>
  )

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <StatusBar
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />
      <LinearGradient
        colors={theme === 'dark' ? ['#1a1a2e', '#16213e'] : ['#ffffff', '#f8f9fa']}
        style={[styles.container, split && { flexDirection: 'row' }]}
      >
        {split && (
          <View style={[styles.brandPane, { backgroundColor: theme === 'dark' ? 'rgba(33,150,243,0.10)' : '#e8f3fd' }]}>
            {brand}
            {quote}
          </View>
        )}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {!split && brand}

            {/* Form */}
            <View style={styles.form}>
              <ThemedText style={styles.formTitle}>
                {isSignUp ? 'Create Account' : 'Welcome Back'}
              </ThemedText>

              {/* Email Input */}
              <View style={[
                styles.inputContainer,
                { borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : '#e0e0e0' }
              ]}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={theme === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#666'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[
                    styles.input,
                    { color: theme === 'dark' ? '#ffffff' : '#333' }
                  ]}
                  placeholder="Email address"
                  placeholderTextColor={theme === 'dark' ? 'rgba(255, 255, 255, 0.5)' : '#999'}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                />
              </View>

              {/* Password Input */}
              <View style={[
                styles.inputContainer,
                { borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : '#e0e0e0' }
              ]}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={theme === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#666'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[
                    styles.input,
                    { color: theme === 'dark' ? '#ffffff' : '#333' }
                  ]}
                  placeholder="Password"
                  placeholderTextColor={theme === 'dark' ? 'rgba(255, 255, 255, 0.5)' : '#999'}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeIcon}
                >
                  <Ionicons
                    name={showPassword ? "eye-outline" : "eye-off-outline"}
                    size={20}
                    color={theme === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#666'}
                  />
                </TouchableOpacity>
              </View>

              {!isSignUp && (
                <TouchableOpacity
                  onPress={handleForgotPassword}
                  disabled={loading}
                  style={styles.forgotContainer}
                  hitSlop={8}
                >
                  <ThemedText style={styles.toggleLink}>Forgot password?</ThemedText>
                </TouchableOpacity>
              )}

              {/* Auth Button */}
              <TouchableOpacity
                style={[styles.authButton, loading && styles.authButtonDisabled]}
                onPress={handleAuthentication}
                disabled={loading}
              >
                <LinearGradient
                  colors={['#2196F3', '#1976D2']}
                  style={styles.authButtonGradient}
                >
                  {loading ? (
                    <ThemedText style={styles.authButtonText}>Loading...</ThemedText>
                  ) : (
                    <ThemedText style={styles.authButtonText}>
                      {isSignUp ? 'Create Account' : 'Sign In'}
                    </ThemedText>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {/* Toggle Sign Up / Sign In */}
              <View style={styles.toggleContainer}>
                <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)}>
                  <ThemedText style={styles.toggleLink}>
                    {isSignUp ? 'Already have an account? Login' : 'Don\'t have an account? Sign Up'}
                  </ThemedText>
                </TouchableOpacity>
              </View>

              {/* Skip / continue without an account */}
              <View style={styles.skipContainer}>
                <TouchableOpacity onPress={goBackOrHome}>
                  <ThemedText style={styles.skipLink}>
                    Skip for now — use the app offline
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>

            {!split && quote}
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  brandPane: {
    flex: 1,
    justifyContent: 'center',
    gap: 48,
    padding: 48,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: 20,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 10,
  },
  logo: {
    width: 150,
    height: 150,
    marginBottom: 5,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
    color: '#2196F3',
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.8,
    textAlign: 'center',
    color: '#666',
  },
  form: {
    marginBottom: 40,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 32,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 56,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  eyeIcon: {
    padding: 4,
  },
  authButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  authButtonDisabled: {
    opacity: 0.6,
  },
  authButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  authButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 14,
  },
  forgotContainer: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 16,
  },
  toggleText: {
    fontSize: 16,
    marginRight: 8,
    opacity: 0.8,
  },
  toggleLink: {
    fontSize: 16,
    color: '#2196F3',
    // fontWeight: 'bold',
  },
  skipContainer: {
    alignItems: 'center',
    marginTop: 24,
  },
  skipLink: {
    fontSize: 15,
    opacity: 0.7,
  },
  quote: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  quoteText: {
    fontSize: 16,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 8,
    opacity: 0.8,
  },
  quoteAuthor: {
    fontSize: 14,
    opacity: 0.6,
  },
})