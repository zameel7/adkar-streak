import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";

export type WidgetKind = "now" | "week" | "dhikr" | "tasbih";

type NativeAdkarWidget = {
    setSnapshot(json: string): void;
    canPinWidgets(): boolean;
    requestPinWidget(kind: WidgetKind): boolean;
};

// Null on web, iOS, Jest and Expo Go: every call below becomes a no-op.
const native =
    Platform.OS === "android" ? requireOptionalNativeModule<NativeAdkarWidget>("AdkarWidget") : null;

export const isWidgetModuleAvailable = native != null;

export function setWidgetSnapshot(json: string): void {
    native?.setSnapshot(json);
}

export function canPinWidgets(): boolean {
    return native?.canPinWidgets() ?? false;
}

export function requestPinWidget(kind: WidgetKind): boolean {
    return native?.requestPinWidget(kind) ?? false;
}
