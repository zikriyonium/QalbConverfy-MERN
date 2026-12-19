# QalbConverfy API overview

All mutating API routes require Zod validation, authentication where shown, and
rate limiting appropriate to the operation. Auth uses a secure HTTP-only
cookie. Errors use generic or actionable JSON messages without exposing
passwords, OTPs, or internal stack traces.

## Authentication

- `POST /api/auth/signup`
- `POST /api/auth/signin`
- `POST /api/auth/sendVerificationOtp`
- `POST /api/auth/verifyEmail`
- `POST /api/auth/sendOtp`
- `POST /api/auth/verifyOtp`
- `POST /api/auth/resetPassword`
- `POST /api/auth/signout`
- `GET /api/auth/google/start` — Google login/signup via OAuth authorization
  code flow, PKCE, one-time state, and verified Google email.
- `GET /api/auth/google/callback` — exact callback URI configured in Google
  Cloud Console; never expose tokens in the response.

## YouTube channel

- `GET /api/youtube/status` — authenticated connection status.
- `POST /api/youtube/connect` — authenticated, rate-limited; password accounts
  must confirm their QalbConverfy password before separate YouTube consent.
- `GET /api/youtube/videos/preview?pageToken=...` — lists public uploads from
  the connected user's own channel.
- `POST /api/youtube/videos/import` — imports up to 50 selected public video
  metadata records after verifying channel ownership with YouTube.
- `GET /api/youtube/videos/imported` — imported public metadata with private
  cache controls and ETag support.
- `POST /api/youtube/sync` — refreshes only the current user's imported videos.
- `DELETE /api/youtube/disconnect` — revokes Google access and deletes the
  connection and imported metadata.

Video playback uses the official YouTube IFrame player. The integration does
not download or re-upload YouTube video files. Imported metadata expires within
30 days without a successful refresh. Automatic refresh runs in-process and is
best-effort while a Render Free service is awake.

## Posts, discovery, and social

- `GET /api/post/getAll`
- `POST /api/post/upload`
- `POST|DELETE /api/post/like/:postId`
- `POST|DELETE /api/post/saved/:postId`
- `POST|PATCH|DELETE /api/post/:postId`
- `POST /api/post/:postId/comments/:commentId/replies`
- `POST /api/post/:postId/poll/vote`
- `GET /api/post/trending`
- `GET /api/post/explore`

## Public profiles

- `GET /api/public/users/:userName` — case-insensitive, rate-limited, and
  available without login. Returns only name, username, profile image, bio,
  privacy state, counts, relationship booleans for an authenticated viewer,
  and up to 60 public posts, loops, and selected YouTube video metadata.
  Private accounts return counts and profile summary only; blocked
  authenticated viewers receive `404`.
- `POST|DELETE /api/user/follow-by-username/:userName` — authenticated and
  rate-limited follow/unfollow or follow-request/cancel action. No user ID is
  included in the public profile payload.

## Safety and account

- `POST /api/safety/report`
- `POST|DELETE /api/safety/block/:targetUserId`
- `POST|DELETE /api/safety/mute/:targetUserId`
- `POST|DELETE /api/safety/restrict/:targetUserId`
- `GET /api/safety/relationships` — authenticated safe summaries of your
  blocked, muted, and restricted accounts.
- `POST /api/safety/appeal`
- `GET /api/safety/admin/reports`
- `PATCH /api/safety/admin/reports/:reportId`
- `POST /api/user/consent`
- `PATCH /api/user/privacy`
- `GET /api/user/export`
- `POST /api/user/deactivate`
- `DELETE /api/user/account`

## Chat and creator

- `POST /api/message/send/:receiverId`
- `PATCH|DELETE /api/message/:messageId`
- `POST /api/message/:messageId/reactions`
- `POST /api/message/:messageId/seen`
- `POST /api/message/groups`
- Group creation is supported, but there are no group-message history or send
  endpoints yet.
- `POST /api/creator/subscriptions`
- `GET /api/creator/subscriptions/:creatorId` — current account's subscription
  status for that creator.
- `POST /api/creator/tips`
- `POST /api/creator/playlists`
- `GET /api/creator/analytics`
- `POST /api/creator/payouts`
- Tips and payout requests are recorded as pending only; the API does not
  process payments or transfers.

## Health

- `GET /health/live`
- `GET /health/ready`
