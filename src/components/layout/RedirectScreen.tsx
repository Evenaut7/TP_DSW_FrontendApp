import type { ComponentProps } from 'react';
import Navbar from '@/components/layout/Navbar';
import RedirectModal from '@/components/modals/RedirectModal';

type RedirectScreenProps = Omit<ComponentProps<typeof RedirectModal>, 'show'>;

/** Full page shown when there is nothing to see: patterned background plus a single way out. */
export default function RedirectScreen(props: RedirectScreenProps) {
  return (
    <div className="page-background">
      <Navbar />
      <RedirectModal show {...props} />
    </div>
  );
}
