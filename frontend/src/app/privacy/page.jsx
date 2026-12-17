import LegalPage from '../legal-page'

const sections = [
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
    heading: 'Cookies and security',
    content:
      'The service uses a secure session cookie to keep you signed in. We apply safeguards intended to protect accounts and data, but no internet service can guarantee absolute security.',
  },
  {
    heading: 'Retention and your choices',
    content:
      'Information is retained as needed to provide the service and meet legitimate operational or legal requirements. You can update profile information and should contact the service operator through zeaipc.in for privacy requests.',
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
