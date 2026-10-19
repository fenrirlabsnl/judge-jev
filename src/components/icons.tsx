import type { CollectionIcon } from "@/lib/schema";

/** Small line icons, drawn on a 24px grid in the current text colour. */
const Icon = ({ size = 16, children }: { size?: number; children: React.ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const ChecklistIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="m8.5 8 1.5 1.5 2.5-2.5M14.5 9H16M8.5 14.5l1.5 1.5 2.5-2.5M14.5 15.5H16" /></Icon>
);

export const BookIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" /></Icon>
);

export const FolderIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M4 7a2 2 0 0 1 2-2h3.5l2 2H18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /></Icon>
);

export const BriefcaseIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M16 20V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v15" /></Icon>
);

export const UsersIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><circle cx="9" cy="8" r="4" /><path d="M2 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M16 3.5a4 4 0 0 1 0 8M22 21v-1a5 5 0 0 0-3-4.6" /></Icon>
);

export const ShieldIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M12 21s-8-3.5-8-10V5l8-3 8 3v6c0 6.5-8 10-8 10z" /></Icon>
);

export const StarIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z" /></Icon>
);

export const XIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M18 6 6 18M6 6l12 12" /></Icon>
);

export const EllipsisIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></Icon>
);

export const PencilIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></Icon>
);

export const FileTextIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></Icon>
);

export const EyeIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Icon>
);

export const SendIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" /></Icon>
);

export const GavelIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="m14.5 12.5-8 8a2.1 2.1 0 1 1-3-3l8-8M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8" /></Icon>
);

export const SettingsIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.8l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.8v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></Icon>
);

export const SearchIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Icon>
);

export const PlusIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M12 5v14M5 12h14" /></Icon>
);

export const ChevronDownIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="m6 9 6 6 6-6" /></Icon>
);

export const ChevronsUpDownIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="m7 15 5 5 5-5M7 9l5-5 5 5" /></Icon>
);

export const CheckIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M20 6 9 17l-5-5" /></Icon>
);

export const ArrowLeftIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M19 12H5m7 7-7-7 7-7" /></Icon>
);

export const ArrowRightIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M5 12h14m-7-7 7 7-7 7" /></Icon>
);

export const TrashIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></Icon>
);

export const ListChoiceIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><circle cx="6" cy="7" r="2" /><circle cx="6" cy="17" r="2" /><path d="M11 7h9M11 17h9" /></Icon>
);

export const ScaleIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><path d="M5 20v-4M10 20v-8M15 20v-12M20 20V4" /></Icon>
);

export const YesNoIcon = ({ size }: { size?: number }) => (
  <Icon size={size}><circle cx="12" cy="12" r="9" /><path d="m8.5 12 2.5 2.5 4.5-5" /></Icon>
);

/** The icon for each collection icon name. */
export const COLLECTION_ICON = {
  book: BookIcon,
  folder: FolderIcon,
  briefcase: BriefcaseIcon,
  users: UsersIcon,
  shield: ShieldIcon,
  star: StarIcon,
} satisfies Record<CollectionIcon, unknown>;
