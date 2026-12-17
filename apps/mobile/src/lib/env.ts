import Constants from 'expo-constants';

function devHost(): string {
    return Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
}

export const env = {
    apiUrl: process.env.EXPO_PUBLIC_MARKET_API_URL ?? `http://${devHost()}:4000`,
    wsUrl: process.env.EXPO_PUBLIC_MARKET_WS_URL ?? `ws://${devHost()}:4000/ws`
};
