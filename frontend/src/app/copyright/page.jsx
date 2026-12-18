import LegalPage from '../legal-page'

export default function CopyrightPage() {
  return (
    <LegalPage
      title="Copyright and Content Takedown"
      intro="QalbConverfy responds to good-faith copyright complaints and unlawful-content notices."
      sections={[
        {
          heading: 'Notice',
          content: 'Send a notice through the zeaipc.in grievance channel with the copyrighted work, the infringing URL or identifier, your contact information, a good-faith statement, and a statement that the information is accurate.',
        },
        {
          heading: 'Review',
          content: 'We may temporarily restrict the reported content while review is pending. Counter-notices and appeals are recorded and reviewed by an authorized moderator.',
        },
        {
          heading: 'Repeat infringement',
          content: 'Users may be warned, suspended, or permanently banned when repeat infringement or serious abuse is established.',
        },
      ]}
    />
  )
}
