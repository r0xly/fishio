// Build-time environment variables injected by webpack's DefinePlugin.
// See client/webpack.config.js — values come from the root .env file.
declare const process: {
    env: {
        WS_URL: string;
        DISPLAY_NAME: string;
    };
};