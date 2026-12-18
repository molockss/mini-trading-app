import Constants from 'expo-constants';

const TOOLS_BUTTON_WIDTH = 72;

export const TOOLS_BUTTON_CLEARANCE =
    Constants.executionEnvironment === 'storeClient' ? TOOLS_BUTTON_WIDTH : 0;
