// The phone's own window for a fingerprint, face or PIN. Pocket only hears yes or no.
import { authenticateAsync, getEnrolledLevelAsync, SecurityLevel } from 'expo-local-authentication';

/** False only when the phone surely has no fingerprint, face, PIN or pattern. */
export const phoneHasLock = async () => (await getEnrolledLevelAsync()) !== SecurityLevel.NONE;

/** The phone's PIN is always offered too, because the device fallback is left on. */
export const askPhone = async (title: string) => (await authenticateAsync({ promptMessage: title, requireConfirmation: false })).success;
