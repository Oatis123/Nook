import { Tabs } from '@/design/components/Tabs'
import { InvitesPanel } from '@/features/admin/InvitesPanel'
import { UsersPanel } from '@/features/admin/UsersPanel'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function AdminPage() {
  useDocumentTitle('Admin')
  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="h2 mb-6 text-text">
        Admin <span className="hl-coral">console</span>
      </h1>
      <Tabs
        items={[
          { value: 'invites', label: 'Invites', content: <InvitesPanel /> },
          { value: 'users', label: 'Users', content: <UsersPanel /> },
        ]}
      />
    </div>
  )
}
