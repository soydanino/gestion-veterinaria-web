'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import { Logo } from '@/components/ui/svg';

export default function Home() {
  const { status } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (status === 'authenticated') router.replace('/inicio');
    else if (status === 'anonymous') router.replace('/login');
  }, [status, router]);
  return <div className="boot"><Logo /></div>;
}
