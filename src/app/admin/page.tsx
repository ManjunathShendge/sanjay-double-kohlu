import type { Metadata } from 'next'
import { Suspense } from 'react'

import { DashboardView } from '@/features/admin/components/dashboard/dashboard-view'
import { requireAdmin } from '@/features/admin/server/auth'
import { dashboardRange, getDashboard } from '@/features/admin/server/dashboard'

export const metadata: Metadata = { title: 'Overview' }

export default function AdminOverviewPage({ searchParams }: PageProps<'/admin'>) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  )
}

async function Overview({ searchParams }: Pick<PageProps<'/admin'>, 'searchParams'>) {
  const admin = await requireAdmin('Overview')
  const { range } = await searchParams
  const data = await getDashboard(dashboardRange(range))
  return <DashboardView data={data} adminName={admin.name} now={new Date()} />
}

/** Mirrors the dashboard grid so nothing jumps when the figures arrive. */
function OverviewSkeleton() {
  const block = 'animate-pulse rounded-2xl border border-line/80 bg-surface'
  return (
    <div role="status" aria-label="Loading the overview" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-5 pb-2">
        <div className="space-y-3">
          <div className="h-4 w-40 animate-pulse rounded bg-parchment" />
          <div className="h-10 w-72 animate-pulse rounded bg-parchment" />
        </div>
        <div className="h-11 w-64 animate-pulse rounded-xl bg-parchment" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className={`${block} h-38`} />)}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className={`${block} h-96`} />
        <div className={`${block} h-96`} />
      </div>
    </div>
  )
}
