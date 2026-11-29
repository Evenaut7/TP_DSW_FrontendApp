import { initials } from '@/utils/initials';

/** Circle with the user's initials. Decorative: the control around it carries the name. */
export default function UserAvatar({ name }: { name: string | null | undefined }) {
  return (
    <span
      aria-hidden="true"
      className="flex w-10 h-10 shrink-0 items-center justify-center rounded-full bg-white text-primary text-sm font-extrabold ring-2 ring-primary/30 dark:bg-slate-100"
    >
      {initials(name)}
    </span>
  );
}
