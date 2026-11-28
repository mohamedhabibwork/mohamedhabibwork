/// <reference types="vite/client" />

interface ImportMetaEnv {
	readonly VITE_SITE_URL?: string;
	readonly VITE_GOOGLE_SITE_VERIFICATION?: string;
	readonly VITE_BING_SITE_VERIFICATION?: string;
	readonly VITE_GA_MEASUREMENT_ID?: string;
	readonly VITE_TURNSTILE_SITEKEY?: string;
	readonly VITE_OPEN_ANALYTICS_URL?: string;
	readonly VITE_OPEN_ANALYTICS_KEY?: string;
	readonly VITE_FIREBASE_API_KEY?: string;
	readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
	readonly VITE_FIREBASE_PROJECT_ID?: string;
	readonly VITE_FIREBASE_STORAGE_BUCKET?: string;
	readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
	readonly VITE_FIREBASE_APP_ID?: string;
	readonly VITE_FIREBASE_MEASUREMENT_ID?: string;
	readonly VITE_FIREBASE_VAPID_KEY?: string;
}
