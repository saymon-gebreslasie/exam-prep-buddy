import AdminRoute from '../components/AdminRoute'
import AdminDashboard from '../components/AdminDashboard'

export default function AdminPage() {
  return (
    <AdminRoute>
      <header className="border-b-2 border-[var(--ink)]">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
          <p className="flex items-center gap-3 text-lg font-extrabold">
            Exam Prep Buddy
            <span className="rounded-full bg-[var(--gold)] px-3 py-0.5 text-xs font-bold text-[#1b1500]">Admin</span>
          </p>
          <a href="/" className="text-sm font-bold underline underline-offset-4">Back to site</a>
        </div>
      </header>
      <main><AdminDashboard /></main>
    </AdminRoute>
  )
}
