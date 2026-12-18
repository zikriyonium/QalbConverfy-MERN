import LegalPage from '../legal-page'

export const metadata = {
  title: 'Privacy Policy | QalbConverfy',
  description: 'How QalbConverfy collects, uses, shares, protects and deletes personal information.',
  alternates: { canonical: '/pp' }
}

const sections = [
  {
    heading: 'Who operates QalbConverfy',
    content: (
      <p>
        QalbConverfy (also called “Dil Se Judo”) is operated by Zikr-E-Ameen Innovations &amp; Programming
        Corporation (ZEAIPC), India. For privacy questions, data requests or grievances, email{' '}
        <a className="underline" href="mailto:admin@zeaipc.info">admin@zeaipc.info</a>. You may also write to
        ZEAIPC, Reoti, Ballia, Uttar Pradesh – 277209, India. Please do not send passwords, one-time codes or
        Google access tokens in a support request.
      </p>
    )
  },
  {
    heading: 'Information we collect',
    content: (
      <>
        <p>Depending on the features you use, information may include:</p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Account details such as your name, username, email address, password hash, profile photo, bio, profession, optional gender, age confirmation and recorded consent choices.</li>
          <li>Content and activity you submit or create, including posts, photos, videos, stories, loops, captions, comments, likes, follows, saved items, messages, reactions, reports and account preferences.</li>
          <li>Information needed to operate the service, such as session-cookie data, security and moderation events, and basic request/device information that may be recorded by the service or its hosting providers.</li>
          <li>If you use Google sign-in, a Google account identifier and the verified email/name returned for sign-in. If you connect YouTube, channel and public-video metadata and an encrypted OAuth refresh token are used to maintain that optional connection.</li>
        </ul>
      </>
    )
  },
  {
    heading: 'How we use information',
    content:
      'We use information to create and secure accounts; show profiles and content according to public/private settings; provide posts, stories, loops, search, chat and notifications; maintain optional Google and YouTube connections; prevent spam, fraud and abuse; respond to support, privacy and legal requests; and operate, troubleshoot and improve the service. We do not sell personal information.'
  },
  {
    heading: 'Public, private and message visibility',
    content:
      'Information you put on a public profile or publish publicly can be viewed by people who are not signed in, and may be indexed or copied by others. A private account limits posts and other private content to approved followers, but basic profile information may remain visible. Direct messages are intended for the conversation participants; QalbConverfy does not currently provide end-to-end encryption, so do not treat messages as end-to-end encrypted or send information you need to keep confidential.'
  },
  {
    heading: 'Google sign-in and YouTube API Services',
    content: (
      <>
        <p>
          Google sign-in requests only the <code>openid</code>, <code>email</code> and <code>profile</code>
          scopes. We use the Google account identifier to associate sign-ins with your QalbConverfy account and
          the verified email and name to create or sign in to that account. We do not request access to Gmail,
          Google Drive, contacts or calendars.
        </p>
        <p className="mt-3">
          Connecting YouTube is optional and adds only the{' '}
          <code>https://www.googleapis.com/auth/youtube.readonly</code> scope. We use it to identify your
          connected channel and fetch public videos that you select to import. We store the channel identifier,
          title and thumbnail, plus selected public video IDs and metadata such as title, description, thumbnail,
          duration and publication date. We do not use this permission to upload, edit, rate or delete YouTube
          content. Playback is provided by YouTube's official player; video files are not downloaded or re-hosted
          by QalbConverfy.
        </p>
        <p className="mt-3">
          The YouTube refresh token is encrypted before storage; short-lived access tokens are used to call
          Google's APIs and are not stored in the database. Imported metadata is refreshed periodically and
          expires after 30 days without a successful refresh. Disconnect YouTube in account safety settings to
          revoke the token and delete the channel connection and imported metadata. You can also revoke access at{' '}
          <a className="underline" href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">
            Google Account permissions
          </a>.
        </p>
        <p className="mt-3">
          Our access, use and transfer of information received from Google APIs complies with the{' '}
          <a className="underline" href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">
            Google API Services User Data Policy
          </a>
          , including its Limited Use requirements. We use Google data only to provide the sign-in or YouTube
          features you request. We do not sell it, use it for advertising, or use it to train generalized AI or
          machine-learning models. It is processed only by service providers needed to operate these features,
          when you direct us to, or when law requires it. Read the{' '}
          <a className="underline" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            Google Privacy Policy
          </a>{' '}
          and the{' '}
          <a className="underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">
            YouTube Terms of Service
          </a>.
        </p>
      </>
    )
  },
  {
    heading: 'Service providers and sharing',
    content:
      'We share information only as needed to provide the service, follow your choices, protect users, or meet legal obligations. Our infrastructure may involve MongoDB Atlas for database hosting, Render and Vercel for application hosting, Upstash for Redis services, Cloudinary for media storage and delivery, Brevo for email delivery, and Google for sign-in and YouTube features. These providers process information to deliver their services under their own terms and privacy practices. Content is also shown to other users according to your audience and privacy settings.'
  },
  {
    heading: 'Cookies and security',
    content:
      'A necessary HTTP-only session cookie keeps you signed in; in production it is configured for secure transport. We use password hashing and encrypt stored YouTube refresh tokens. We apply reasonable safeguards, but no online service or transmission method can be guaranteed completely secure.'
  },
  {
    heading: 'Retention and deletion',
    content:
      'We keep account and content information while needed to provide the service and until you delete it or your account, subject to safety, dispute-resolution, backup and legal needs. YouTube metadata is refreshed or removed within 30 days, and is deleted when you disconnect YouTube or delete your account. Some limited records may remain for a period in protected backups or where retention is legally necessary.'
  },
  {
    heading: 'Your choices and privacy requests',
    content:
      'You can manage profile visibility and notification preferences in the service, disconnect YouTube to revoke its token and remove imported YouTube data, and use Account Safety settings to export, deactivate or permanently delete your account and associated content. Account deletion also removes the linked Google identity and requests revocation of any YouTube connection. You may request access, correction or deletion of personal information, withdraw consent where applicable, or raise a grievance by emailing admin@zeaipc.info from an address you control and identifying your username and request. We may ask for reasonable verification before acting and may retain limited information in protected backups or where the law permits or requires it.'
  },
  {
    heading: 'Children and age',
    content:
      'QalbConverfy is intended for adults. Do not create or use an account if you are below the minimum age allowed by the law that applies to you. Where applicable law permits a minor to use the service only with verifiable parental or guardian consent, that consent must be obtained before the relevant use; we may restrict access while age or consent is unresolved.'
  },
  {
    heading: 'Changes to this policy',
    content:
      'We may update this policy when the service or applicable requirements change. The “Last updated” date identifies the current version. Material changes will be communicated through the service where appropriate.'
  }
]

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="This policy explains what information QalbConverfy handles, why it is used, how it may be shared, and the choices available to you."
      sections={sections}
      updated="December 19, 2026"
    />
  )
}
