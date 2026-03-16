export interface FriendSummary {
  activity: string | null;
  isOnline: boolean;
  lastSeenAt: string | null;
  userId: string;
  username: string;
}

export interface IncomingFriendRequestSummary {
  expiresAt: string;
  requestId: string;
  requesterUserId: string;
  status: 'accepted' | 'declined' | 'expired' | 'pending';
  username: string;
}

export interface OutgoingFriendRequestSummary {
  expiresAt: string;
  recipientUserId: string;
  requestId: string;
  status: 'accepted' | 'declined' | 'expired' | 'pending';
  username: string;
}

export interface FriendsSummaryPayload {
  friends: FriendSummary[];
  incomingRequests: IncomingFriendRequestSummary[];
  outgoingRequests: OutgoingFriendRequestSummary[];
}

export interface FriendSearchResult {
  userId: string;
  username: string;
}

export interface FriendRequestPayload {
  createdAt?: string;
  expiresAt: string;
  recipientUserId: string;
  requestId: string;
  requesterUserId: string;
  status: 'accepted' | 'declined' | 'expired' | 'pending';
  updatedAt?: string;
}

export interface FriendshipPayload {
  createdAt: string;
  friendshipId: string;
  userIdA: string;
  userIdB: string;
}

