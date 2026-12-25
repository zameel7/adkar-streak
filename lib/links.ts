import { Platform } from "react-native";

export const WEBSITE_URL = "https://adkar.zameel7.me";
export const PRIVACY_POLICY_URL = `${WEBSITE_URL}/privacy`;

const PLAY_STORE_URL =
    "https://play.google.com/store/apps/details?id=com.zameel7.adkarstreak";

// TODO: use the App Store link on iOS once the listing has an id.
export const SHARE_URL = Platform.OS === "ios" ? WEBSITE_URL : PLAY_STORE_URL;
