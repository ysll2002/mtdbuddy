import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import RegisterView from '@/components/auth/RegisterView';
import { HOME_PATH, asAccountType } from '@/lib/account-type';
import { waitingSignup } from '@/lib/signup';

// Every "start free" button on the site points here. Someone already signed in
// was shown the form again and had to sign in a second time to get back.
export default async function Register() {
  const session = await auth();
  if (session?.user) redirect(HOME_PATH[asAccountType(session.user.accountType)]);
  return <RegisterView accountType="individual" waiting={await waitingSignup('individual')} />;
}
