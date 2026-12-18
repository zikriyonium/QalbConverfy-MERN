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
  and up to 60 public posts and loops. Private accounts return counts and
  profile summary only; blocked authenticated viewers receive `404`.
- `POST|DELETE /api/user/follow-by-username/:userName` — authenticated and
  rate-limited follow/unfollow or follow-request/cancel action. No user ID is
  included in the public profile payload.

## Safety and account

- `POST /api/safety/report`
- `POST|DELETE /api/safety/block/:targetUserId`
- `POST|DELETE /api/safety/mute/:targetUserId`
- `POST|DELETE /api/safety/restrict/:targetUserId`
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
- `POST /api/creator/subscriptions`
- `POST /api/creator/tips`
- `POST /api/creator/playlists`
- `GET /api/creator/analytics`
- `POST /api/creator/payouts`

## Health

- `GET /health/live`
- `GET /health/ready`
