export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';

export interface TeamInvitation {
  id: number;
  teamId: number;
  teamName: string;
  invitedUserId: number;
  invitedUserName: string;
  invitedUserEmail: string;
  invitedById: number;
  invitedByName: string;
  status: InvitationStatus;
  createdAt: string;
  respondedAt: string | null;
}
