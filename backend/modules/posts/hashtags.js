export const parseHashtags = (value = "") => [
    ...new Set((value.match(/#[a-zA-Z0-9_]+/g) || [])
        .map((hashtag) => hashtag.slice(1).toLowerCase()))
]
