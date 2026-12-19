import User from "../../models/user.model.js"

export const dropUniqueEmailIndex = async (collection = User.collection) => {
    let indexes
    try {
        indexes = await collection.indexes()
    } catch (error) {
        if (error?.code === 26 || error?.codeName === "NamespaceNotFound") {
            indexes = []
        } else {
            throw error
        }
    }

    const isEmailOnlyIndex = (index) =>
        index.key?.email === 1 && Object.keys(index.key).length === 1
    const emailIndex = indexes.find((index) =>
        index.unique === true && isEmailOnlyIndex(index)
    )
    if (emailIndex) {
        await collection.dropIndex(emailIndex.name)
    }

    const hasEmailIndex = indexes.some((index) => isEmailOnlyIndex(index) && !index.unique)
    if (!hasEmailIndex) {
        await collection.createIndex({ email: 1 }, { name: "email_1" })
    }
    return Boolean(emailIndex)
}
