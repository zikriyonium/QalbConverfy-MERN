import LegalPage from '../legal-page'

const sections = [
  {
    heading: 'Age eligibility',
    content:
      'Users must be at least 18 unless valid parental consent is obtained and recorded as required by applicable law. We may request age confirmation or suspend features until consent is resolved.',
  },
  {
    heading: 'Using QalbConverfy',
    content:
      'Use the service lawfully and respectfully. You are responsible for activity performed through your account and for keeping your sign-in credentials private.',
  },
  {
    heading: 'Content and permissions',
    content:
      'You retain responsibility for content you submit. You must have the rights and permissions needed to share it. You grant QalbConverfy permission to host, process, and display that content only as needed to operate the features you choose.',
  },
  {
    heading: 'YouTube content',
    content: (
      <>
        Connecting YouTube is optional. Imported YouTube videos remain hosted by YouTube and play only through the official YouTube player; QalbConverfy does not download or re-upload those video files. Your use of YouTube is also subject to{' '}
        <a className="underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a>.
      </>
    ),
  },
  {
    heading: 'Prohibited conduct',
    content:
      'Do not abuse, threaten, impersonate, harass, or unlawfully monitor others; distribute unlawful or rights-infringing material; attempt to access another account; or interfere with the security or availability of the service.',
  },
  {
    heading: 'Service availability and enforcement',
    content:
      'Features may change or be unavailable. We may restrict or suspend access when reasonably needed to protect users, comply with law, or address misuse.',
  },
  {
    heading: 'Disclaimer',
    content:
      'To the extent permitted by law, the service is provided as available without a guarantee that it will be uninterrupted or error-free. Nothing in these terms limits rights that cannot be limited under applicable law.',
  },
  {
    heading: 'Updates and contact',
    content:
      'These terms may be updated as the service changes. For questions or requests, contact the service operator through zeaipc.in.',
  },
]

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="These terms govern your use of QalbConverfy (Dil Se Judo), operated by ZEAIPC. By using the service, you agree to follow these terms and applicable law."
      sections={sections}
    />
  )
}
