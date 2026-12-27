import { Platform } from "react-native";

export const WEBSITE_URL = "https://adkar.zameel7.me";
export const PRIVACY_POLICY_URL = `${WEBSITE_URL}/privacy`;

const PLAY_STORE_URL =
    "https://play.google.com/store/apps/details?id=com.zameel7.adkarstreak";

const APP_STORE_URL = "https://apps.apple.com/app/id6851937934";

export const SHARE_URL = Platform.OS === "ios" ? APP_STORE_URL : PLAY_STORE_URL;
