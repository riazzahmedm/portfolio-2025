import InstallApp from '@/components/ui/InstallApp'
import HubDesk from '@/components/hub/HubDesk'
import { getHubData } from '@/lib/hub.server'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Riaz Ahmed',
  description: 'Portfolio, Shop, Movies, Blog, Art and Been there by Riaz Ahmed.',
  alternates: { canonical: '/hub' },
}

// The film count and newest story change slowly; an hour is fresh enough and keeps the front door fast.
export const revalidate = 3600

export default async function HubPage() {
  const data = await getHubData()
  return (
    <HubDesk data={data}>
      <InstallApp />
    </HubDesk>
  )
}
