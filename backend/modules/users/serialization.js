export const serializeAuthenticatedUser = (user) => {
    const serialized = user.toJSON()
    const consent = user.consent

    serialized.consent = {
        ageConfirmed: Boolean(consent?.ageConfirmed),
        termsAcceptedAt: consent?.termsAcceptedAt || null,
        privacyAcceptedAt: consent?.privacyAcceptedAt || null,
        parentalConsentRequired: Boolean(consent?.parentalConsentRequired),
        parentalConsentStatus: consent?.parentalConsentStatus || "not-required"
    }

    return serialized
}
