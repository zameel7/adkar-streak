import { ThemedView } from "@/components/ThemedView";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import ThemeContext, { ThemeProvider } from "@/context/ThemeContext";
import { localDateString } from "@/lib/date";
import { registerForPushNotificationsAsync, schedulePushNotification } from "@/lib/notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Stack, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { SQLiteDatabase, SQLiteProvider } from "expo-sqlite";
import Ionicons from "@expo/vector-icons/Ionicons";
import { StatusBar } from "expo-status-bar";
import React, { Component, Suspense, useContext, useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import "react-native-reanimated";
import WidgetSync from "@/components/WidgetSync";

SplashScreen.preventAutoHideAsync();

// Root Error Boundary: catches uncaught JS errors and shows a recoverable screen instead of crashing
type ErrorBoundaryState = { hasError: boolean; error: Error | null };

class RootErrorBoundary extends Component<
    { children: React.ReactNode },
    ErrorBoundaryState
> {
    state: ErrorBoundaryState = { hasError: false, error: null };

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error("RootErrorBoundary caught an error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError && this.state.error) {
            return (
                <View style={styles.errorContainer}>
                    <Text style={styles.errorTitle}>Something went wrong</Text>
                    <Text style={styles.errorMessage}>
                        We encountered an unexpected error. Please try again.
                    </Text>
                    <TouchableOpacity
                        style={styles.errorButton}
                        onPress={() => this.setState({ hasError: false, error: null })}
                    >
                        <Text style={styles.errorButtonText}>Try again</Text>
                    </TouchableOpacity>
                </View>
            );
        }
        return this.props.children;
    }
}

const styles = StyleSheet.create({
    errorContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
        backgroundColor: "#fff",
    },
    errorTitle: {
        fontSize: 20,
        fontWeight: "600",
        marginBottom: 12,
        color: "#000",
    },
    errorMessage: {
        fontSize: 16,
        textAlign: "center",
        marginBottom: 24,
        color: "#333",
    },
    errorButton: {
        backgroundColor: "#2196F3",
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
    },
    errorButtonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
    },
});

// Move notification observer outside the main component to avoid hook issues
function useNotificationObserver() {
    const router = useRouter();

    useEffect(() => {
        let isMounted = true;

        function redirect(notification: Notifications.Notification) {
            const url = notification.request.content.data?.url;
            if (url && typeof url === 'string') {
                router.push(url as any);
            }
        }

        Notifications.getLastNotificationResponseAsync()
            .then((response) => {
                if (!isMounted || !response?.notification) {
                    return;
                }
                redirect(response.notification);
            })
            .catch((error) => {
                console.warn("getLastNotificationResponse failed:", error);
            });

        const subscription =
            Notifications.addNotificationResponseReceivedListener(
                (response) => {
                    redirect(response.notification);
                }
            );

        return () => {
            isMounted = false;
            subscription.remove();
        };
    }, [router]);
}


// Database initialization. Must stay at module scope: SQLiteProvider closes and
// reopens the database whenever the onInit reference changes, which would
// invalidate the connection held by screens (NullPointerException in prepareAsync).
async function insertMissingDays(db: SQLiteDatabase) {
    const DATABASE_VERSION = 1;

    // Run a single execAsync with retries. On Android + New Architecture,
    // the very first call into the native DB can sporadically reject with
    // a NullPointerException if the native handle hasn't fully settled.
    // Retrying with a short backoff is sufficient to recover.
    const execWithRetry = async (sql: string, label: string) => {
        const maxAttempts = 5;
        let lastErr: unknown;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                await db.execAsync(sql);
                return;
            } catch (err) {
                lastErr = err;
                const msg = String((err as Error)?.message ?? err);
                const isTransient =
                    msg.includes("NullPointerException") ||
                    msg.includes("has been rejected") ||
                    msg.includes("database connection");
                if (!isTransient || attempt === maxAttempts) break;
                await new Promise((r) => setTimeout(r, 150 * attempt));
            }
        }
        throw lastErr;
    };

    try {
        await execWithRetry(
            `PRAGMA journal_mode = WAL;
             PRAGMA busy_timeout = 10000;
             PRAGMA synchronous = NORMAL;
             PRAGMA temp_store = MEMORY;`,
            "pragmas"
        );

        // Always ensure the schema exists. Using IF NOT EXISTS makes this
        // idempotent, so we don't depend on user_version being correct
        // (in particular when an earlier init failed and left version 0
        // alongside a partially-created file).
        await execWithRetry(
            `CREATE TABLE IF NOT EXISTS adkarStreaks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                morning BOOLEAN NOT NULL DEFAULT FALSE,
                evening BOOLEAN NOT NULL DEFAULT FALSE,
                date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP UNIQUE
            );`,
            "schema"
        );

        const userVersion = await db.getFirstAsync<{ user_version: number }>(
            "PRAGMA user_version"
        );
        if ((userVersion?.user_version ?? 0) < DATABASE_VERSION) {
            await execWithRetry(
                `PRAGMA user_version = ${DATABASE_VERSION};`,
                "user_version"
            );
        }
    } catch (error) {
        console.error("Error initializing database:", error);
        // Do not re-throw: allow the app to render so it doesn't crash (e.g. on Android production)
    }
}

// Root navigator. Lives inside ThemeProvider so headers and the status bar
// follow the in-app light/dark setting.
function AppStack() {
    const { theme } = useContext(ThemeContext);
    const router = useRouter();
    const isDark = theme === "dark";
    // Opened from a notification or link, the adkar screen may be the only
    // screen in the stack; fall back to home instead of a dead back button.
    const backOrHome = (tintColor?: string) => (
        <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
            hitSlop={12}
            style={{ paddingRight: 16 }}
            accessibilityRole="button"
            accessibilityLabel="Back"
        >
            <Ionicons name="arrow-back" size={24} color={tintColor} />
        </TouchableOpacity>
    );
    const adkarHeader = {
        headerShown: true,
        headerBackTitle: "Home",
        headerLeft: ({ tintColor }: { tintColor?: string }) => backOrHome(tintColor),
        headerShadowVisible: false,
        headerStyle: { backgroundColor: isDark ? "#0e0e12" : "#ffffff" },
        headerTitleStyle: { color: isDark ? "#ffffff" : "#111111", fontWeight: "700" as const },
    };
    return (
        <>
            <StatusBar style={isDark ? "light" : "dark"} />
            <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
                <Stack.Screen name="index" />
                <Stack.Screen name="onboarding" />
                <Stack.Screen name="auth" />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="pwa" />
                <Stack.Screen
                    name="morning-adkar"
                    options={{ ...adkarHeader, title: "Morning Adkar", headerTintColor: "#0EA5E9" }}
                />
                <Stack.Screen
                    name="evening-adkar"
                    options={{ ...adkarHeader, title: "Evening Adkar", headerTintColor: isDark ? "#A78BFA" : "#5B21B6" }}
                />
            </Stack>
        </>
    );
}

// Root component that wraps everything with AuthProvider
const RootLayout = () => {
    return (
        <AuthProvider>
            <AuthenticatedApp />
        </AuthProvider>
    );
};

// Component that handles auth routing and renders the app
const AuthenticatedApp = () => {
    const { initialized } = useAuth();
    const today = localDateString();

    // Always call all hooks first
    useNotificationObserver();

    // Hide the splash on mount. Routing decisions (onboarded vs first-run) are
    // handled by app/index.tsx via Redirect, so we don't duplicate that logic
    // here.
    useEffect(() => {
        SplashScreen.hideAsync();
    }, []);

    useEffect(() => {
        if (!initialized) return;

        const updateStreakData = async () => {
            const streakData = await AsyncStorage.getItem("streakData");
            if (
                (streakData && JSON.parse(streakData).date !== today) ||
                !streakData
            ) {
                await AsyncStorage.setItem(
                    "streakData",
                    JSON.stringify({ date: today, morning: {}, evening: {} })
                );
            }
        };

        (async () => {
            try {
                const status = await registerForPushNotificationsAsync();
                if (status !== "granted") return;

                Notifications.setNotificationHandler({
                    handleNotification: async () => ({
                        shouldShowBanner: true,
                        shouldShowList: true,
                        shouldPlaySound: false,
                        shouldSetBadge: false,
                    }),
                });
                await schedulePushNotification();
            } catch (error) {
                console.error("Notification setup error:", error);
            }
        })();

        updateStreakData();
    }, [initialized, today]);


    // Always render the Stack - no conditional rendering of the navigator
    return (
        <Suspense
            fallback={
                <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#2196F3" />
                </ThemedView>
            }
        >
            <SQLiteProvider
                databaseName="adkar.db"
                onInit={insertMissingDays}
            >
                <ThemeProvider>
                    <WidgetSync />
                    <AppStack />
                </ThemeProvider>
            </SQLiteProvider>
        </Suspense>
    );
};

export default function AppWithErrorBoundary() {
    return (
        <RootErrorBoundary>
            <RootLayout />
        </RootErrorBoundary>
    );
}
