import { Crown } from 'lucide-react';

export interface TeamMember {
  fullName: string;
  isOwner?: boolean;
}

export const KASA_TEAM_MEMBERS: readonly TeamMember[] = [
  { fullName: 'Văn Thị Kim Anh' },
  { fullName: 'Nguyễn Thảo Hà' },
  { fullName: 'Nguyễn Thị Hoàng' },
  { fullName: 'Phạm Thị Cẩm Hồng' },
  { fullName: 'Nguyễn Thiên Lý' },
  { fullName: 'Phan Ngọc Mai', isOwner: true },
  { fullName: 'Đường Yến Nhi' },
  { fullName: 'Nguyễn Khánh Tân' },
  { fullName: 'Phạm Ngọc Anh Thư' },
  { fullName: 'Trần Thị Mỹ Ý' },
];

const AVATAR_VARIANTS = [
  'bg-[#FFCED8] border-[#EFA8B8] text-[#2D1E24]',
  'bg-[#FFE8C4] border-[#F0CFA0] text-[#2D1E24]',
  'bg-[#FFDDDD] border-[#F0BEC4] text-[#2D1E24]',
  'bg-[#FFF4DE] border-[#E6D2B5] text-[#2D1E24]',
] as const;

/**
 * Generate uppercase Vietnamese initials from the first and last words of a full name.
 */
export function getVietnameseInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KS';

  const firstChar = Array.from(parts[0])[0]?.toLocaleUpperCase('vi-VN') ?? '';
  if (parts.length === 1) return firstChar || 'KS';

  const lastChar =
    Array.from(parts[parts.length - 1])[0]?.toLocaleUpperCase('vi-VN') ?? '';
  return `${firstChar}${lastChar}`;
}

export interface TeamMemberCardProps {
  fullName: string;
  index: number;
  isOwner?: boolean;
}

/**
 * Render a pastel-styled Kasa Shop team member card with initials avatar and role label.
 */
export function TeamMemberCard({
  fullName,
  index,
  isOwner = false,
}: TeamMemberCardProps) {
  const avatarVariant = AVATAR_VARIANTS[index % AVATAR_VARIANTS.length];
  const initials = getVietnameseInitials(fullName);

  return (
    <article
      className={`kasa-card flex flex-col items-center p-5 text-center transition-transform duration-150 hover:-translate-y-0.5 ${
        isOwner
          ? 'border-[#EFA8B8] bg-gradient-to-b from-[#FFFDF8] to-[#FFDDDD]/45 ring-1 ring-[#FFCED8]'
          : ''
      }`}
    >
      <div
        aria-hidden="true"
        className={`flex h-14 w-14 items-center justify-center rounded-full border-2 font-serif text-lg font-bold shadow-xs ${avatarVariant}`}
      >
        {initials}
      </div>
      <h3 className="mt-3.5 text-sm font-bold text-[#2D1E24] sm:text-base">
        {fullName}
      </h3>
      {isOwner ? (
        <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-[#EFA8B8] bg-[#FFCED8] px-2.5 py-0.5 text-xs font-semibold text-[#2D1E24]">
          <Crown className="h-3.5 w-3.5 text-[#B84A69]" aria-hidden="true" />
          Chủ trang web
        </span>
      ) : (
        <p className="mt-1.5 text-xs text-[#5C4750]">Thành viên Kasa Shop</p>
      )}
    </article>
  );
}
