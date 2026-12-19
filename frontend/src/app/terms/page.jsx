import LegalPage from '../legal-page'

export const metadata = {
  title: 'Terms of Service | QalbConverfy',
  description: 'Terms for using QalbConverfy, operated by ZEAIPC.',
  alternates: { canonical: '/terms' }
}

const sections = [
  {
    heading: 'The service and these terms',
    content:
      'QalbConverfy (“Dil Se Judo”) is a social platform operated by Zikr-E-Ameen Innovations & Programming Corporation (ZEAIPC), India. These terms apply when you visit or use QalbConverfy. The Privacy Policy explains how personal information is handled. If you do not agree, do not use the service.'
  },
  {
    heading: 'Eligibility and accounts',
    content:
      'You must meet the minimum age required by the law that applies to you. Where parental or guardian consent is legally required, obtain valid consent before using the relevant features. Provide accurate account information, keep your sign-in credentials private, and promptly secure your account if you believe it has been accessed without permission. You are responsible for activity performed through your account, except where applicable law provides otherwise.'
  },
  {
    heading: 'Your content and audience',
    content:
      'You retain rights you hold in the content you submit. You must have the rights and permissions needed to post it. You grant ZEAIPC a limited, non-exclusive, worldwide permission to host, store, process, reproduce and display that content only as necessary to operate, secure and provide the features you choose. Public content may be visible outside QalbConverfy; private-account content is limited by the product’s privacy controls, but no online service can prevent recipients from copying or resharing material they can access.'
  },
  {
    heading: 'Respectful and lawful use',
    content:
      'Do not use QalbConverfy to break the law, threaten or harass people, impersonate another person, violate privacy or intellectual-property rights, distribute harmful or unlawful material, access another account, send spam, or interfere with the security or availability of the service. Do not attempt to bypass privacy, rate-limit or safety controls.'
  },
  {
    heading: 'Reports, moderation and account actions',
    content:
      'Use available reporting and blocking controls to raise safety concerns. We may review reports and restrict or remove content, suspend or close accounts, or limit features when reasonably necessary to protect users, enforce these terms, prevent abuse, or comply with law. Where available, you may use the in-service appeal process or contact admin@zeaipc.info.'
  },
  {
    heading: 'Google and YouTube features',
    content: (
      <>
        <p>
          Google sign-in is optional and requests only the OpenID Connect <code>openid</code>, <code>email</code>
          and <code>profile</code> scopes to identify you and create or access your QalbConverfy account.
          Connecting YouTube is a separate, optional action that requests only{' '}
          <code>https://www.googleapis.com/auth/youtube.readonly</code>. We need read-only access to verify the
          channel you select, preview its uploads, and display public videos you choose to import on your
          QalbConverfy profile. It does not let QalbConverfy upload, edit, rate or delete your YouTube content.
          The channel/video metadata we access, store, display and delete is described in the{' '}
          <a className="underline" href="/pp#google-youtube-data">Privacy Policy</a>.
        </p>
        <p className="mt-3">
          You can disconnect YouTube in account safety settings or revoke QalbConverfy access from your{' '}
          <a className="underline" href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">
            Google Account permissions
          </a>. YouTube videos remain hosted and played by YouTube's official player; QalbConverfy does not
          download or re-upload them. Your use of YouTube is subject to the{' '}
          <a className="underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">
            YouTube Terms of Service
          </a>{' '}
          and Google's{' '}
          <a className="underline" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </a>.
        </p>
      </>
    )
  },
  {
    heading: 'Availability and changes',
    content:
      'We may change, suspend or discontinue features to maintain or improve the service, address safety concerns, or comply with law. We will not promise uninterrupted availability, but mandatory consumer rights remain unaffected.'
  },
  {
    heading: 'Disclaimers and liability',
    content:
      'To the extent permitted by applicable law, the service is provided on an “as available” basis and without a guarantee that it will always be uninterrupted or error-free. Nothing in these terms excludes liability or rights that cannot be excluded or limited by law.'
  },
  {
    heading: 'Updates and contact',
    content:
      'We may update these terms as QalbConverfy changes. We will publish the current version and date here. If we materially change how Google user data is used, we will update the Privacy Policy and provide an in-product notice before the changed use begins. Questions, account requests or grievances may be sent to admin@zeaipc.info or to ZEAIPC, Reoti, Ballia, Uttar Pradesh – 277209, India.'
  }
]

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="These terms govern your use of QalbConverfy (Dil Se Judo), operated by ZEAIPC. They describe the basic rules for using the service and its social features."
      sections={sections}
    />
  )
}
