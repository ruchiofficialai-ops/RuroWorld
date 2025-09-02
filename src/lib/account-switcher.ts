
'use client';

const ACCOUNT_SWITCHER_KEY = 'ruro-world-accounts';

export interface AccountInfo {
    uid: string;
    displayName: string;
    photoURL: string | null;
}

/**
 * Retrieves the list of stored accounts from localStorage.
 */
export function getAccounts(): AccountInfo[] {
    if (typeof window === 'undefined') return [];
    try {
        const stored = localStorage.getItem(ACCOUNT_SWITCHER_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch (e) {
        console.error("Failed to parse accounts from localStorage", e);
        return [];
    }
}

/**
 * Adds or updates an account in the localStorage list.
 * @param account The account to add or update.
 */
export function addAccount(account: AccountInfo): void {
    if (typeof window === 'undefined') return;
    try {
        const accounts = getAccounts();
        const existingIndex = accounts.findIndex(acc => acc.uid === account.uid);

        if (existingIndex > -1) {
            // Update existing account
            accounts[existingIndex] = account;
        } else {
            // Add new account
            accounts.push(account);
        }
        localStorage.setItem(ACCOUNT_SWITCHER_KEY, JSON.stringify(accounts));
    } catch (e) {
        console.error("Failed to save account to localStorage", e);
    }
}

/**
 * Removes an account from the localStorage list.
 * @param uid The UID of the account to remove.
 */
export function removeAccount(uid: string): void {
    if (typeof window === 'undefined') return;
    try {
        const accounts = getAccounts();
        const filteredAccounts = accounts.filter(acc => acc.uid !== uid);
        localStorage.setItem(ACCOUNT_SWITCHER_KEY, JSON.stringify(filteredAccounts));
    } catch(e) {
        console.error("Failed to remove account from localStorage", e);
    }
}
