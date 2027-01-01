import RegisterView from '@/components/auth/RegisterView';
import { waitingSignup } from '@/lib/signup';

export default async function AgentRegister() {
  return <RegisterView accountType="agent" waiting={await waitingSignup('agent')} />;
}
