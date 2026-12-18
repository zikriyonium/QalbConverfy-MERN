import LegalPage from '../legal-page'

const sections = [
  {
    heading: 'Age and consent',
    content:
      'QalbConverfy is intended for users aged 18 and above. Where a user is under 18 under applicable law, features involving parental consent must remain pending until valid consent is recorded.',
  },
  {
    heading: 'Information you provide',
    content:
      'When you create an account or use QalbConverfy, you may provide account details, profile information, messages, photos, videos, and other content. Do not share information you do not want other people to see.',
  },
  {
    heading: 'How information is used',
    content:
      'Information is used to operate and protect the service, display your profile and content, deliver social features and messages, and respond to support or account requests.',
  },
  {
    heading: 'Sharing and service providers',
    content:
      'Content is shared according to the features you use and the visibility shown in the product. Infrastructure, media-storage, and email providers may process information to provide those services. We do not sell personal information.',
  },
  {
    heading: 'Google and YouTube API Services',
    content: (
      <>
        If you choose to connect a YouTube channel, QalbConverfy uses Google OAuth and YouTube API Services to verify your channel and import only the public video metadata you select. We store an encrypted refresh token to keep the connection working; access tokens are used in memory and are not stored. Imported YouTube metadata is refreshed periodically and expires within 30 days if it is not refreshed. Disconnect in Account Safety to revoke access and delete imported metadata.         Disconnect sends Google a revocation request and deletes imported metadata; if revocation cannot be confirmed, revoke access manually at{' '}
        <a className="underline" href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">Google account permissions</a>.
        {' '}Google’s privacy information is at{' '}
        <a className="underline" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a>.
      </>
    ),
  },
  {
    heading: 'Cookies and security',
    content:
      'The service uses a secure session cookie to keep you signed in. We apply safeguards intended to protect accounts and data, but no internet service can guarantee absolute security.',
  },
  {
    heading: 'Retention and your choices',
    content:
      'Information is retained as needed to provide the service and meet legitimate operational or legal requirements. You can export account data, deactivate or delete the account through account safety settings, and submit privacy requests through the grievance channel below.',
  },
  {
    heading: 'Grievance officer and takedowns',
    content:
      'For privacy complaints, illegal-content notices, copyright requests, account appeals, or data deletion requests, contact the ZEAIPC grievance officer through zeaipc.in. Copyright notices must identify the work, the allegedly infringing location, contact details, and the required statement required by applicable law.',
  },
  {
    heading: 'India IT Rules and DPDP rights',
    content:
      'We process personal data for disclosed purposes with appropriate notice and consent choices. Account users may request access, correction, or erasure subject to legal exceptions, dispute a decision, and contact the designated grievance officer. Suspensions and removals include an appeal route where applicable.',
  },
  {
    heading: 'Changes',
    content:
      'This notice may be updated as the service changes. Continued use after an update means the revised notice applies to future use.',
  },
]

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="This notice explains how QalbConverfy handles information when you use the service. Use of the service is subject to the applicable privacy laws."
      sections={sections}
    />
  )
}
