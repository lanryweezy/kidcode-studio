import { StateCreator } from 'zustand';
import { StoreState } from '../useStore';
import { UserProfile } from '../../types';
import { getUserProfile, saveUserProfile } from '../../services/userService';

const PARENTAL_AI_KEY = 'kidcode_parental_ai_enabled';

const readInitialAiEnabled = (): boolean => {
    try {
        const stored = localStorage.getItem(PARENTAL_AI_KEY);
        return stored === null ? true : stored !== 'false';
    } catch {
        return true;
    }
};

export interface UserSlice {
    userProfile: UserProfile;
    aiEnabled: boolean;
    setUserProfile: (profile: UserProfile) => void;
    setAiEnabled: (enabled: boolean) => void;
    addCoins: (amount: number) => void;
    spendCoins: (amount: number) => boolean;
}

export const createUserSlice: StateCreator<StoreState, [], [], UserSlice> = (set, get) => ({
    userProfile: getUserProfile(),
    aiEnabled: readInitialAiEnabled(),
    setUserProfile: (userProfile) => {
        saveUserProfile(userProfile);
        set({ userProfile });
    },
    setAiEnabled: (enabled) => {
        try {
            localStorage.setItem(PARENTAL_AI_KEY, String(enabled));
        } catch {
            // ignore storage failures in restricted contexts
        }
        set({ aiEnabled: enabled });
    },
    addCoins: (amount) => set((state) => {
        const nextProfile = { ...state.userProfile, coins: (state.userProfile?.coins ?? 0) + amount };
        saveUserProfile(nextProfile);
        return { userProfile: nextProfile };
    }),
    spendCoins: (amount) => {
        const { userProfile } = get();
        const currentCoins = userProfile?.coins ?? 0;
        if (currentCoins >= amount) {
            const nextProfile = { ...userProfile, coins: currentCoins - amount };
            saveUserProfile(nextProfile);
            set({ userProfile: nextProfile });
            return true;
        }
        return false;
    },
});
