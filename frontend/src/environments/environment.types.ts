export interface Environment {
  production: boolean;
  apiBaseUrl: string;
  cognito: {
    region: string;
    userPoolId: string;
    clientId: string;
    domain: string;
    redirectUri: string;
  };
  disableAuth: boolean;
  aiAllowDestructive: boolean;
  /** wss URL (prod) or dev proxy path; empty disables realtime and X-Client-Id. */
  realtimeUrl: string;
  /** The deploy run number and app commit, e.g. `123 (abc1234)`. */
  buildVersion: string;
  /** The day the app was built (`YYYY-MM-DD`); empty when it was not built for deploy. */
  builtOn: string;
}
