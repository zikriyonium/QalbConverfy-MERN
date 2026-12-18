const STORAGE_KEY = 'qalbconverfy:account-hints'
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{1,30}$/

const readStoredUsernames = () => {
    try {
        const value = window.localStorage.getItem(STORAGE_KEY)
        const usernames = value ? JSON.parse(value) : []
        if (!Array.isArray(usernames)) return []
        return usernames.filter((username) => typeof username === 'string' && USERNAME_PATTERN.test(username)).slice(0, 5)
    } catch {
        return null
    }
}

export const readSavedAccounts = () => {
    const usernames = readStoredUsernames()
    return {
        usernames: usernames || [],
        storageAvailable: usernames !== null
    }
}

export const rememberAccount = (userName) => {
    if (typeof userName !== 'string' || !USERNAME_PATTERN.test(userName)) {
        return { usernames: readSavedAccounts().usernames, storageAvailable: false }
    }

    const previous = readStoredUsernames()
    if (previous === null) return { usernames: [], storageAvailable: false }

    const usernames = [userName, ...previous.filter((item) => item.toLowerCase() !== userName.toLowerCase())].slice(0, 5)
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(usernames))
        return { usernames, storageAvailable: true }
    } catch {
        return { usernames: previous, storageAvailable: false }
    }
}

export const forgetAccount = (userName) => {
    const previous = readStoredUsernames()
    if (previous === null) return { usernames: [], storageAvailable: false }
    const usernames = previous.filter((item) => item.toLowerCase() !== userName.toLowerCase())
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(usernames))
        return { usernames, storageAvailable: true }
    } catch {
        return { usernames: previous, storageAvailable: false }
    }
}
