import type { Href } from 'expo-router';

// Expo typed-routes bug on Windows: folder index routes are typed '/onboarding/index'
// (it strips '/index' before converting '\' to '/'), but the real URL is '/onboarding'.
export const ONBOARDING_ROUTE = '/onboarding' as Href;
export const HOME_ROUTE = '/' as Href;
