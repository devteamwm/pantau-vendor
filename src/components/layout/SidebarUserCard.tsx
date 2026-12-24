import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getInitials, ROLE_LABELS } from '@/lib/user';
import type { UserProfile } from '@/types/procurement';

interface SidebarUserCardProps {
  user: UserProfile;
}

export function SidebarUserCard({ user }: SidebarUserCardProps) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="size-12">
        <AvatarFallback className="bg-primary text-lg font-medium text-primary-foreground">
          {getInitials(user.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-primary">{user.name}</p>
        <p className="text-xs text-muted-foreground">{ROLE_LABELS[user.role]}</p>
      </div>
    </div>
  );
}