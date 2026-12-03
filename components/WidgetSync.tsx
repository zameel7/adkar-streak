import { useSQLiteContext } from "expo-sqlite";
import { useContext, useEffect } from "react";
import { AppState } from "react-native";

import ThemeContext from "@/context/ThemeContext";
import { refreshWidgets } from "@/lib/widget";

/**
 * Keeps the Android home screen widgets current: on launch, whenever the app
 * theme changes, and when the app leaves the foreground (so a half-read
 * session shows up on the widget as soon as the user goes home).
 * Renders nothing; a no-op where widgets don't exist.
 */
export default function WidgetSync() {
    const db = useSQLiteContext();
    const { theme } = useContext(ThemeContext);

    useEffect(() => {
        refreshWidgets(db, { theme: theme === "dark" ? "dark" : "light" });
    }, [db, theme]);

    useEffect(() => {
        const sub = AppState.addEventListener("change", (state) => {
            if (state === "background") refreshWidgets(db);
        });
        return () => sub.remove();
    }, [db]);

    return null;
}
