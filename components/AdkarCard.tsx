import ThemeContext from "@/context/ThemeContext";
import { getTodayProgress, recordCompletionIfDone, setItemRead, type AdkarType } from "@/lib/streak";
import { refreshWidgets } from "@/lib/widget";
import Ionicons from "@expo/vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useContext, useEffect, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
// Use the gesture-handler ScrollView so vertical scrolling cooperates with
// the carousel's horizontal pan gesture on Android. RN's stock ScrollView
// loses gesture arbitration to the parent and won't scroll vertically.
import { ScrollView } from "react-native-gesture-handler";
import { ThemedText } from "./ThemedText";

type Adkar = {
    title: string;
    adkar: string[];
    translation: string[];
    repeat: string;
    repeatCount: number;
};

const AdkarCard = ({
    item,
    index,
    type,
    total,
    height,
    width,
    setIndex,
    onAdkarCompleted,
    onStreakUpdated,
    onReadChange,
}: {
    item: Adkar;
    index: number;
    type: AdkarType;
    total: number;
    height: number;
    width: number;
    setIndex: (index: number) => void;
    onAdkarCompleted?: () => void;
    onStreakUpdated?: () => void;
    onReadChange?: () => void;
}) => {
    const { theme } = useContext(ThemeContext);
    const db = useSQLiteContext();

    const [read, setRead] = useState(false);
    // Default to true so a fresh install (no AsyncStorage value yet) shows
    // translations, matching the Settings screen's default-on toggle.
    const [translation, setTranslation] = useState(true);

    const checkRead = useCallback(async () => {
        try {
            const progress = await getTodayProgress();
            setRead(!!progress[type][index]);
        } catch (error) {
            console.error('Error checking read status', error);
        }
    }, [index, type]);

    useEffect(() => {
        (async () => {
            try {
                const translationData = await AsyncStorage.getItem("translations");
                if (translationData !== null) {
                    setTranslation(JSON.parse(translationData));
                }
                // else: keep default (true)
            } catch (error) {
                console.error('Error checking translation setting', error);
            }
        })();
    }, []);

    useEffect(() => {
        checkRead();
    }, [checkRead]);

    const handleMarkRead = async () => {
        try {
            const nextRead = !read;
            const progress = await setItemRead(type, index, nextRead);
            setRead(nextRead);
            onReadChange?.();

            if (nextRead && onAdkarCompleted) {
                onAdkarCompleted();
            }

            const newlyCompleted = await recordCompletionIfDone(db, type, total, progress);
            if (newlyCompleted) onStreakUpdated?.();
            refreshWidgets(db);
        } catch (error) {
            console.error('Error in handleMarkRead', error);
        }
    };

    // Reading pane of a tablet: larger text, centred in the pane.
    const isWide = width >= 640;
    const isDark = theme === 'dark';
    const text = isDark ? '#ffffff' : '#111111';
    const muted = isDark ? '#9aa0a6' : '#6b7280';
    const subtle = isDark ? '#1a1a20' : '#f4f4f7';
    const hairline = isDark ? '#26262d' : '#ececef';
    const accent = '#2196F3';

    return (
        <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
                ...(isWide && { flexGrow: 1, justifyContent: 'center' as const }),
                // Wide windows leave room for the arrows beside the text.
                paddingHorizontal: isWide ? Math.max(72, (width - 760) / 2) : 24,
                paddingTop: isWide ? 32 : 16,
                // Leave room for the floating counter button (72px + 30 bottom + breathing).
                paddingBottom: 140,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
        >
            {/* Header: counter eyebrow + check toggle */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <ThemedText style={{
                    fontSize: 12,
                    fontWeight: '700',
                    letterSpacing: 1.2,
                    textTransform: 'uppercase',
                    color: muted,
                }}>
                    {index + 1} / {total}
                </ThemedText>
                <TouchableOpacity onPress={handleMarkRead} hitSlop={10}>
                    <View style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: read ? accent : 'transparent',
                        borderWidth: read ? 0 : 1.5,
                        borderColor: hairline,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                        {read ? (
                            <Ionicons name="checkmark" size={18} color="#ffffff" />
                        ) : null}
                    </View>
                </TouchableOpacity>
            </View>

            <ThemedText style={{
                fontSize: isWide ? 28 : 22,
                lineHeight: isWide ? 36 : undefined,
                fontWeight: '700',
                color: text,
                letterSpacing: -0.3,
                marginBottom: 18,
            }}>
                {item.title}
            </ThemedText>

            {/* Adkar entries */}
            {item.adkar.map((adkar, adkarIndex) => {
                const isLast = adkarIndex === item.adkar.length - 1;
                return (
                    <View
                        key={adkarIndex}
                        style={{
                            paddingBottom: 18,
                            marginBottom: isLast ? 0 : 18,
                            borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                            borderBottomColor: hairline,
                        }}
                    >
                        {/* Arabic */}
                        <ThemedText style={{
                            fontSize: isWide ? 34 : 24,
                            lineHeight: isWide ? 58 : 40,
                            textAlign: 'center',
                            fontWeight: '500',
                            letterSpacing: 1,
                            color: text,
                            marginBottom: 14,
                        }}>
                            {adkar}
                        </ThemedText>

                        {/* Repeat tag */}
                        <View style={{
                            alignSelf: 'center',
                            backgroundColor: subtle,
                            paddingHorizontal: 12,
                            paddingVertical: 5,
                            borderRadius: 999,
                            marginBottom: translation && item.translation[adkarIndex] ? 14 : 0,
                        }}>
                            <ThemedText style={{
                                textAlign: 'center',
                                fontWeight: '600',
                                fontSize: 11,
                                color: muted,
                                letterSpacing: 0.5,
                                textTransform: 'uppercase',
                            }}>
                                Repeat · {item.repeat}
                            </ThemedText>
                        </View>

                        {/* Translation */}
                        {translation && item.translation[adkarIndex] ? (
                            <ThemedText style={{
                                fontSize: isWide ? 19 : 15,
                                lineHeight: isWide ? 30 : 23,
                                textAlign: 'center',
                                fontStyle: 'italic',
                                color: muted,
                            }}>
                                {item.translation[adkarIndex]}
                            </ThemedText>
                        ) : null}
                    </View>
                );
            })}
        </ScrollView>
    );
};

export default AdkarCard;
