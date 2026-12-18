export const serializePublicProfile = ({ user, postCount, loopCount, posts, loops, viewerId }) => ({
    name: user.name,
    userName: user.userName,
    profileImage: user.profileImage || null,
    bio: user.bio || "",
    isPrivate: Boolean(user.isPrivate),
    counts: {
        posts: postCount,
        loops: loopCount,
        followers: user.followers?.length || 0,
        following: user.following?.length || 0
    },
    relationship: viewerId ? {
        isSelf: user._id.toString() === viewerId.toString(),
        following: user.followers?.some((id) => id.toString() === viewerId.toString()) || false,
        requested: user.followRequests?.some((id) => id.toString() === viewerId.toString()) || false
    } : null,
    posts: user.isPrivate ? [] : posts.map((post) => ({
        media: post.media,
        mediaType: post.mediaType,
        caption: post.caption || "",
        altText: post.mediaItems?.[0]?.altText || "",
        createdAt: post.createdAt
    })),
    loops: user.isPrivate ? [] : loops.map((loop) => ({
        media: loop.media,
        thumbnail: loop.thumbnails?.[0] || loop.media,
        caption: loop.caption || "",
        createdAt: loop.createdAt
    }))
})
