/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Route the frontend shell into dedicated pages with dashboard-first lobby actions and auth-aware navigation. */
import React, {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { RegisterPage } from "./components/RegisterPage/RegisterPage";
import { FriendsPanel } from "./components/friends/FriendsPanel";
import { FriendsDirectMessagesPage } from "./pages/FriendsDirectMessagesPage";
import { LobbyPage } from "./pages/LobbyPage";
import { MatchmakingPage } from "./pages/MatchmakingPage";
import { RankedQueuePage } from "./pages/RankedQueuePage";
import { CompetitiveLeaderboardPage } from "./pages/CompetitiveLeaderboardPage";
import { MatchPage } from "./pages/MatchPage";
import { ProfilePage } from "./pages/ProfilePage";
import { PrematchPowerupLoadoutPage } from "./pages/PrematchPowerupLoadoutPage";
import { PrivateLobbyInvitePage } from "./pages/PrivateLobbyInvitePage";
import { LoginPage } from "./pages/auth/LoginPage";
import { GuestEntryPage } from "./pages/guest/GuestEntryPage";
import { SinglePlayerPracticePage } from "./pages/practice/SinglePlayerPracticePage";
import { TurnSubmissionPanel } from "./components/TurnSubmissionPanel/TurnSubmissionPanel";
import { ResumedMatchTerminalPanel } from "./components/gameplay/ResumedMatchTerminalPanel";
import { NotificationToasts } from './components/notifications/NotificationToasts';
import { NotificationsTray } from './components/notifications/NotificationsTray';
import {
  acceptLobbyInvite,
  createLobbyInvites,
  getLobbyInviteFriends,
  getReceivedLobbyInvites,
} from "./services/lobbyInviteApi";
import {
  acceptSpectateInvite,
  getReceivedSpectateInvites,
} from "./services/spectateInviteClient";
import {
  getPrivateLobbyState,
  leavePrivateLobby,
  requestPrivateLobbyRematch,
} from "./services/privateLobbyService";
import { loginPlayer, logoutPlayer } from "./services/authClient";
import {
  getCurrentMatch,
  reconnectToCurrentMatch,
  type CurrentMatchSummary,
} from "./services/currentMatchApi";
import {
  getAppNotificationFeed,
  type AppNotificationItem,
} from "./services/notificationsClient";
import {
  connectNotificationWebSocket,
  type AppNotificationRealtimeEvent,
} from "./services/notificationWebSocket";
import type { ProfileSessionContext } from "./services/profileApiClient";
import type { GuestMode } from "./services/guest/guestSessionApiClient";
import {
  retryGuestSessionStart,
  startGuestSession,
} from "./services/guest/guestSessionApiClient";
import { joinMatch, type MatchJoinResult } from "./services/matchJoin";
import type { MatchSessionContext } from "./services/connectionValidationApi";
import type { PrivateLobbySummary } from "./types/lobby";
import type { PublicLobbyAssignment } from "./types/publicLobby";
import "./app.css";

type AppRouteKind =
  | "chats"
  | "friends"
  | "guest"
  | "home"
  | "leaderboard"
  | "login"
  | "match"
  | "practice"
  | "profile"
  | "private_invite"
  | "private_lobby"
  | "public_lobby"
  | "ranked_queue"
  | "register";

interface AppRouteState {
  autoCreatePrivateLobby: boolean;
  currentPlayerId?: string | null;
  friendId?: string | null;
  guestMode: GuestMode;
  inviteCode: string | null;
  kind: AppRouteKind;
  matchId?: string | null;
  matchMode?: "private" | "public" | null;
  matchStatus?: "active" | "forming" | "paused" | null;
  participantId?: string | null;
  message: string | null;
  practiceAttemptId?: string | null;
  redirectTo: string | null;
  turnId?: string | null;
}

type ResumedMatchState = CurrentMatchSummary;

const guestModeSet: ReadonlySet<GuestMode> = new Set([
  "casual",
  "practice",
  "private_lobby",
  "ranked",
]);

function readNotificationFriendUserId(notification: AppNotificationItem) {
  return 'friendUserId' in notification ? notification.friendUserId : null;
}

function areNotificationListsEqual(
  left: AppNotificationItem[],
  right: AppNotificationItem[]
) {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  return left.every((notification, index) => {
    const otherNotification = right[index];
    return (
      notification.actionLabel === otherNotification.actionLabel &&
      notification.createdAt === otherNotification.createdAt &&
      readNotificationFriendUserId(notification) ===
        readNotificationFriendUserId(otherNotification) &&
      notification.id === otherNotification.id &&
      notification.kind === otherNotification.kind &&
      notification.message === otherNotification.message &&
      notification.title === otherNotification.title
    );
  });
}

function readCurrentLocation() {
  if (typeof window === "undefined") {
    return {
      pathname: "/",
      search: "",
    };
  }

  return {
    pathname: window.location.pathname,
    search: window.location.search,
  };
}

function readCurrentPathWithSearch() {
  const { pathname, search } = readCurrentLocation();
  return `${pathname}${search}`;
}

function createProfileSessionSignature(
  sessionContext: ProfileSessionContext | null,
) {
  if (!sessionContext) {
    return "none";
  }

  if (sessionContext.playerType === "registered_user") {
    return `registered:${sessionContext.sessionId}`;
  }

  return `guest:${sessionContext.guestSessionId}`;
}

function readInviteCode(pathname: string) {
  const inviteMatch = pathname.match(/^\/lobbies\/join\/([^/]+)$/i);
  if (!inviteMatch) {
    return null;
  }

  try {
    return decodeURIComponent(inviteMatch[1]);
  } catch {
    return inviteMatch[1];
  }
}

function readGuestMode(rawGuestMode: string | null): GuestMode {
  if (!rawGuestMode) {
    return "ranked";
  }

  if (guestModeSet.has(rawGuestMode as GuestMode)) {
    return rawGuestMode as GuestMode;
  }

  return "ranked";
}

function sanitizeRedirectTarget(rawRedirect: string | null) {
  if (!rawRedirect) {
    return "/";
  }

  if (typeof window === "undefined") {
    return rawRedirect.startsWith("/") ? rawRedirect : "/";
  }

  try {
    const parsedTarget = new URL(rawRedirect, window.location.origin);
    if (parsedTarget.origin !== window.location.origin) {
      return "/";
    }

    return `${parsedTarget.pathname}${parsedTarget.search}${parsedTarget.hash}`;
  } catch {
    return "/";
  }
}

const REMEMBER_ME_TOKEN_STORAGE_KEY = "remember-me-token";
const PROFILE_SESSION_STORAGE_KEY = "profile-session-context";

interface StoredProfileSessionPayload {
  registeredGreetingName: string | null;
  sessionContext: ProfileSessionContext;
  version: 1;
}

function readRememberMeTokenFromStorage(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const token = window.localStorage.getItem(REMEMBER_ME_TOKEN_STORAGE_KEY);
    return token && token.length > 0 ? token : null;
  } catch {
    return null;
  }
}

function persistRememberMeTokenToStorage(token: string | null) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (token) {
      window.localStorage.setItem(REMEMBER_ME_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(REMEMBER_ME_TOKEN_STORAGE_KEY);
    }
  } catch {
    // best effort, ignore storage failures
  }
}

function readStoredProfileSessionPayload(): StoredProfileSessionPayload | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const rawPayload = window.localStorage.getItem(PROFILE_SESSION_STORAGE_KEY);
    if (!rawPayload) {
      return null;
    }

    const parsedPayload = JSON.parse(rawPayload) as Partial<StoredProfileSessionPayload>;
    if (parsedPayload.version !== 1 || !parsedPayload.sessionContext) {
      return null;
    }

    if (parsedPayload.sessionContext.playerType === "registered_user") {
      if (
        typeof parsedPayload.sessionContext.sessionId !== "string" ||
        parsedPayload.sessionContext.sessionId.trim().length === 0
      ) {
        return null;
      }
    } else if (parsedPayload.sessionContext.playerType === "guest_user") {
      if (
        typeof parsedPayload.sessionContext.guestSessionId !== "string" ||
        parsedPayload.sessionContext.guestSessionId.trim().length === 0
      ) {
        return null;
      }
    } else {
      return null;
    }

    return {
      registeredGreetingName:
        typeof parsedPayload.registeredGreetingName === "string"
          ? parsedPayload.registeredGreetingName
          : null,
      sessionContext: parsedPayload.sessionContext,
      version: 1,
    };
  } catch {
    return null;
  }
}

function persistProfileSessionToStorage(
  sessionContext: ProfileSessionContext | null,
  registeredGreetingName: string | null,
) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (!sessionContext) {
      window.localStorage.removeItem(PROFILE_SESSION_STORAGE_KEY);
      return;
    }

    const payload: StoredProfileSessionPayload = {
      registeredGreetingName:
        sessionContext.playerType === "registered_user"
          ? registeredGreetingName
          : null,
      sessionContext,
      version: 1,
    };
    window.localStorage.setItem(
      PROFILE_SESSION_STORAGE_KEY,
      JSON.stringify(payload),
    );
  } catch {
    // best effort, ignore storage failures
  }
}

function buildRoutePath(
  pathname: string,
  options?: { message?: string; redirectTo?: string },
) {
  const params = new URLSearchParams();
  if (options?.message) {
    params.set("message", options.message);
  }
  if (options?.redirectTo) {
    params.set("redirect", options.redirectTo);
  }

  const query = params.toString();
  return query.length > 0 ? `${pathname}?${query}` : pathname;
}

function buildGuestRoutePath({
  message,
  mode,
  redirectTo,
}: {
  message?: string;
  mode: GuestMode;
  redirectTo?: string;
}) {
  const params = new URLSearchParams({
    mode,
  });

  if (message) {
    params.set("message", message);
  }
  if (redirectTo) {
    params.set("redirect", redirectTo);
  }

  return `/guest?${params.toString()}`;
}

function buildPracticeRoutePath(practiceAttemptId?: string | null) {
  if (!practiceAttemptId || practiceAttemptId.trim().length === 0) {
    return "/practice/single-player";
  }

  const params = new URLSearchParams({
    attempt: practiceAttemptId.trim(),
  });
  return `/practice/single-player?${params.toString()}`;
}

function buildMatchRoutePath({
  currentPlayerId,
  matchId,
  matchMode,
  matchStatus,
  participantId,
  turnId,
}: {
  currentPlayerId?: string | null;
  matchId: string;
  matchMode: "private" | "public";
  matchStatus?: "active" | "forming" | "paused" | null;
  participantId: string;
  turnId?: string | null;
}) {
  const params = new URLSearchParams({
    participantId,
  });

  if (currentPlayerId) {
    params.set("currentPlayerId", currentPlayerId);
  }

  if (matchStatus) {
    params.set("status", matchStatus);
  }

  if (turnId) {
    params.set("turnId", turnId);
  }

  return `/matches/${matchMode}/${encodeURIComponent(matchId)}?${params.toString()}`;
}

function readMatchStatus(
  rawMatchStatus: string | null,
): "active" | "forming" | "paused" {
  if (rawMatchStatus === "forming" || rawMatchStatus === "paused") {
    return rawMatchStatus;
  }

  return "active";
}

function readMatchRouteState(
  pathname: string,
  search: string,
): AppRouteState | null {
  const matchRoute = pathname.match(/^\/matches\/(private|public)\/([^/]+)$/i);
  if (!matchRoute) {
    return null;
  }

  const [, rawMatchMode, rawMatchId] = matchRoute;
  const params = new URLSearchParams(search);
  const matchMode =
    rawMatchMode.toLowerCase() === "private" ? "private" : "public";

  let matchId = rawMatchId;
  try {
    matchId = decodeURIComponent(rawMatchId);
  } catch {
    matchId = rawMatchId;
  }

  return {
    autoCreatePrivateLobby: false,
    currentPlayerId: params.get("currentPlayerId"),
    guestMode: "ranked",
    friendId: null,
    inviteCode: null,
    kind: "match",
    matchId,
    matchMode,
    matchStatus: readMatchStatus(params.get("status")),
    message: params.get("message"),
    participantId: params.get("participantId"),
    redirectTo: null,
    turnId: params.get("turnId"),
  };
}

function readRouteState(): AppRouteState {
  const { pathname, search } = readCurrentLocation();
  const params = new URLSearchParams(search);
  const normalizedPathname = pathname.replace(/\/+$/, "") || "/";

  const matchRouteState = readMatchRouteState(normalizedPathname, search);
  if (matchRouteState) {
    return matchRouteState;
  }

  if (/^\/login$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: false,
      guestMode: "ranked",
      inviteCode: null,
      kind: "login",
      message: params.get("message"),
      redirectTo: params.get("redirect"),
    };
  }

  if (/^\/register$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: false,
      guestMode: "ranked",
      inviteCode: null,
      kind: "register",
      message: params.get("message"),
      redirectTo: params.get("redirect"),
    };
  }

  if (/^\/guest$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: false,
      guestMode: readGuestMode(params.get("mode")),
      inviteCode: null,
      kind: "guest",
      message: params.get("message"),
      redirectTo: params.get("redirect"),
    };
  }

  if (/^\/lobbies\/public$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: false,
      guestMode: "ranked",
      inviteCode: null,
      kind: "public_lobby",
      message: params.get("message"),
      redirectTo: null,
      friendId: null,
    };
  }

  if (/^\/lobbies\/private$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: params.get("autocreate") === "1",
      guestMode: "private_lobby",
      inviteCode: null,
      kind: "private_lobby",
      message: params.get("message"),
      redirectTo: null,
      friendId: null,
    };
  }

  if (/^\/matchmaking\/ranked$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: false,
      guestMode: "ranked",
      inviteCode: null,
      kind: "ranked_queue",
      message: params.get("message"),
      redirectTo: null,
      friendId: null,
    };
  }

  if (/^\/leaderboards\/competitive$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: false,
      guestMode: "ranked",
      inviteCode: null,
      kind: "leaderboard",
      message: params.get("message"),
      redirectTo: null,
      friendId: null,
    };
  }

  if (/^\/practice\/single-player$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: false,
      guestMode: "practice",
      inviteCode: null,
      kind: "practice",
      message: params.get("message"),
      practiceAttemptId: params.get("attempt"),
      redirectTo: null,
      friendId: null,
    };
  }

  if (/^\/profile$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: false,
      guestMode: "ranked",
      inviteCode: null,
      kind: "profile",
      message: params.get("message"),
      redirectTo: null,
      friendId: null,
    };
  }

  if (/^\/friends$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: false,
      guestMode: "ranked",
      inviteCode: null,
      kind: "friends",
      message: params.get("message"),
      redirectTo: null,
      friendId: null,
    };
  }

  if (/^\/chats$/i.test(normalizedPathname)) {
    return {
      autoCreatePrivateLobby: false,
    guestMode: "ranked",
      friendId: params.get('friend'),
      inviteCode: null,
      kind: "chats",
      message: params.get("message"),
      redirectTo: null,
    };
  }

  const inviteCode = readInviteCode(normalizedPathname);
  if (inviteCode) {
    return {
      autoCreatePrivateLobby: false,
      guestMode: "private_lobby",
      inviteCode,
      kind: "private_invite",
      message: params.get("message"),
      redirectTo: null,
      friendId: null,
    };
  }

  return {
    autoCreatePrivateLobby: false,
    guestMode: "ranked",
    friendId: null,
    inviteCode: null,
    kind: "home",
    message: params.get("message"),
    redirectTo: null,
  };
}

export function App() {
  const [profileSessionContext, setProfileSessionContext] =
    useState<ProfileSessionContext | null>(
      () => readStoredProfileSessionPayload()?.sessionContext ?? null,
    );
  const [registeredGreetingName, setRegisteredGreetingName] = useState<
    string | null
  >(() => readStoredProfileSessionPayload()?.registeredGreetingName ?? null);
  const [routeState, setRouteState] = useState<AppRouteState>(() =>
    readRouteState(),
  );
  const [dashboardNotice, setDashboardNotice] = useState<string | null>(null);
  const [dismissedNotificationIds, setDismissedNotificationIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<AppNotificationItem[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toastNotifications, setToastNotifications] = useState<AppNotificationItem[]>([]);
  const [privateCodeInput, setPrivateCodeInput] = useState("");
  const [isJoiningPrivateMatch, setIsJoiningPrivateMatch] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [lastPrivateInviteCode, setLastPrivateInviteCode] = useState<
    string | null
  >(null);
  const [resumedMatch, setResumedMatch] = useState<ResumedMatchState | null>(
    null,
  );
  //   const [resumedPrivateLobby, setResumedPrivateLobby] =
  //     useState<PrivateLobbySummary | null>(null);
  const [activePublicMatch, setActivePublicMatch] = useState<{
    matchId: string;
    participantId: string;
    turnId: string;
  } | null>(null);
  const [resumedPrivateLobby, setResumedPrivateLobby] =
    useState<PrivateLobbySummary | null>(null);
  const [supportLobbyState, setSupportLobbyState] =
    useState<PrivateLobbySummary | null>(null);
  const [privateMatchJoinResult, setPrivateMatchJoinResult] =
    useState<MatchJoinResult | null>(null);
  const lastResumeSessionSignatureRef = useRef("none");
  const hasHydratedNotificationsRef = useRef(false);
  const knownNotificationIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    // If opening an invite link on this initial load and have a stored guest session,
    // clear it so a fresh one gets created. Registered sessions persist across navigations.
    if (routeState.kind === "private_invite" && profileSessionContext?.playerType === "guest_user") {
      setProfileSessionContext(null);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (profileSessionContext) {
      return;
    }

    const rememberMeToken = readRememberMeTokenFromStorage();
    if (!rememberMeToken) {
      return;
    }

    let cancelled = false;

    const restoreSession = async () => {
      try {
        const result = await loginPlayer({ rememberMeToken });
        if (cancelled) {
          return;
        }

        if (result.kind === "success") {
          startTransition(() => {
            setDashboardNotice(null);
            setProfileSessionContext({
              accountId: result.accountId,
              playerType: "registered_user",
              sessionId: result.sessionId,
            });
            setRegisteredGreetingName(result.username);
          });
          persistRememberMeTokenToStorage(result.rememberMeToken ?? null);
          return;
        }

        persistRememberMeTokenToStorage(null);
      } catch {
        persistRememberMeTokenToStorage(null);
      }
    };

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, [profileSessionContext]);

  useEffect(() => {
    persistProfileSessionToStorage(
      profileSessionContext,
      registeredGreetingName,
    );
  }, [profileSessionContext, registeredGreetingName]);

  const isRegisteredSession =
    profileSessionContext?.playerType === "registered_user";
  const currentNoticeMessage = routeState.message ?? dashboardNotice;
  const visibleNotifications = useMemo(
    () =>
      notifications.filter((notification) => !dismissedNotificationIds.includes(notification.id)),
    [dismissedNotificationIds, notifications]
  );

  const dismissNotification = useCallback((notificationId: string) => {
    setDismissedNotificationIds((currentIds) =>
      currentIds.includes(notificationId) ? currentIds : [...currentIds, notificationId]
    );
  }, []);

  const closeToastNotification = useCallback((notificationId: string) => {
    setToastNotifications((currentToasts) =>
      currentToasts.filter((notification) => notification.id !== notificationId)
    );
  }, []);

  const dismissDirectMessageNotificationsForFriend = useCallback((friendUserId: string) => {
    setDismissedNotificationIds((currentIds) => {
      const nextIds = new Set(currentIds);
      notifications
        .filter(
          (notification) =>
            notification.kind === 'direct_message' &&
            notification.friendUserId === friendUserId
        )
        .forEach((notification) => {
          nextIds.add(notification.id);
        });
      return [...nextIds];
    });
  }, [notifications]);

  const handleNotificationAction = useCallback((item: AppNotificationItem) => {
    dismissNotification(item.id);
    closeToastNotification(item.id);
    setNotificationsOpen(false);

    if (item.kind === 'direct_message') {
      navigateTo(`/chats?friend=${encodeURIComponent(item.friendUserId)}`);
      return;
    }

    navigateTo('/friends');
  }, [closeToastNotification, dismissNotification]);

  const handleNotificationDismiss = useCallback((item: AppNotificationItem) => {
    dismissNotification(item.id);
    closeToastNotification(item.id);
  }, [closeToastNotification, dismissNotification]);

  const handleToastDismiss = useCallback((item: AppNotificationItem) => {
    closeToastNotification(item.id);
  }, [closeToastNotification]);

  const handleRealtimeNotificationEvent = useCallback((event: AppNotificationRealtimeEvent): void => {
    // Convert real-time notification events to AppNotificationItems
    let notificationItem: AppNotificationItem | null = null;

    if (event.eventType === 'notification.friend_request.received') {
      const payload = event.payload as {
        requestId?: string;
        requesterUserId?: string;
        requesterUsername?: string;
        expiresAt?: string;
      };
      if (payload.requestId && payload.requesterUserId && payload.requesterUsername) {
        notificationItem = {
          actionLabel: 'Open friends' as const,
          createdAt: event.publishedAt,
          id: `friend-request:${payload.requestId}`,
          kind: 'friend_request' as const,
          message: `${payload.requesterUsername} sent you a friend request.`,
          title: 'Friend request'
        };
      }
    } else if (event.eventType === 'notification.direct_message.received') {
      const payload = event.payload as {
        messageId?: string;
        senderId?: string;
        threadId?: string;
        content?: string;
        createdAt?: string;
      };
      if (payload.messageId && payload.senderId && payload.content) {
        notificationItem = {
          actionLabel: 'Open chat' as const,
          createdAt: event.publishedAt,
          friendUserId: payload.senderId,
          id: `direct-message:${payload.messageId}`,
          kind: 'direct_message' as const,
          message: payload.content.length > 72
            ? `${payload.content.slice(0, 69)}...`
            : payload.content,
          title: 'New message'
        };
      }
    } else if (event.eventType === 'notification.spectate_invite.received') {
      const payload = event.payload as {
        inviteId?: string;
        senderDisplayName?: string;
      };
      if (payload.inviteId && payload.senderDisplayName) {
        notificationItem = {
          actionLabel: 'Open friends' as const,
          createdAt: event.publishedAt,
          id: `spectate-invite:${payload.inviteId}`,
          kind: 'spectate_invite' as const,
          message: `${payload.senderDisplayName} invited you to spectate a live match.`,
          title: 'Spectate invite'
        };
      }
    }

    if (notificationItem) {
      // Add the new notification to the list
      setNotifications((current) => {
        // Check if this notification already exists in the list
        if (current.some((n) => n.id === notificationItem!.id)) {
          return current;
        }
        return [notificationItem!, ...current];
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let refreshTimeoutId: number | null = null;

    async function loadNotifications() {
      try {
        const feed = await getAppNotificationFeed({
          sessionContext: profileSessionContext
        });
        if (cancelled) {
          return;
        }

        setNotifications((currentNotifications) =>
          areNotificationListsEqual(currentNotifications, feed.items)
            ? currentNotifications
            : feed.items
        );
      } catch {
        if (cancelled) {
          return;
        }
      } finally {
        if (!cancelled) {
          refreshTimeoutId = window.setTimeout(() => {
            void loadNotifications();
          }, 10000);
        }
      }
    }

    void loadNotifications();

    return () => {
      cancelled = true;
      if (refreshTimeoutId !== null) {
        window.clearTimeout(refreshTimeoutId);
      }
    };
  }, [profileSessionContext]);

  // Connect to real-time notification WebSocket
  useEffect(() => {
    if (!profileSessionContext || profileSessionContext.playerType !== 'registered_user') {
      return;
    }

    const client = connectNotificationWebSocket({
      sessionContext: profileSessionContext,
      onEvent: handleRealtimeNotificationEvent,
      onError: () => {
        // Log or handle connection errors silently
        // The WebSocket will auto-reconnect
      }
    });

    return () => {
      client.close();
    };
  }, [profileSessionContext, handleRealtimeNotificationEvent]);

  useEffect(() => {
    hasHydratedNotificationsRef.current = false;
    knownNotificationIdsRef.current = new Set();
    setToastNotifications((currentToasts) =>
      currentToasts.length === 0 ? currentToasts : []
    );
  }, [profileSessionContext]);

  useEffect(() => {
    setDismissedNotificationIds((currentIds) => {
      const nextIds = currentIds.filter((notificationId) =>
        notifications.some((notification) => notification.id === notificationId)
      );
      return nextIds.length === currentIds.length ? currentIds : nextIds;
    });
  }, [notifications]);

  useEffect(() => {
    const activeNotificationIds = new Set(notifications.map((notification) => notification.id));

    setToastNotifications((currentToasts) => {
      const nextToasts = currentToasts.filter(
        (notification) =>
          activeNotificationIds.has(notification.id) &&
          !dismissedNotificationIds.includes(notification.id)
      );
      return nextToasts.length === currentToasts.length ? currentToasts : nextToasts;
    });

    if (!hasHydratedNotificationsRef.current) {
      notifications.forEach((notification) => {
        knownNotificationIdsRef.current.add(notification.id);
      });
      hasHydratedNotificationsRef.current = true;
      return;
    }

    const newNotifications = notifications.filter(
      (notification) =>
        !knownNotificationIdsRef.current.has(notification.id) &&
        !dismissedNotificationIds.includes(notification.id)
    );

    notifications.forEach((notification) => {
      knownNotificationIdsRef.current.add(notification.id);
    });

    if (newNotifications.length === 0) {
      return;
    }

    setToastNotifications((currentToasts) => {
      const currentToastIds = new Set(currentToasts.map((notification) => notification.id));
      return [
        ...newNotifications.filter((notification) => !currentToastIds.has(notification.id)),
        ...currentToasts
      ];
    });
  }, [dismissedNotificationIds, notifications]);

  const toMatchSessionContext = useCallback(
    (
      sessionContext: ProfileSessionContext | null,
      participantId: string,
    ): MatchSessionContext | null => {
      if (!sessionContext) {
        return null;
      }

      if (sessionContext.playerType === "registered_user") {
        return {
          participantId,
          playerType: "registered_user",
          sessionId: sessionContext.sessionId,
        };
      }

      return {
        guestSessionId: sessionContext.guestSessionId,
        participantId,
        playerType: "guest_user",
      };
    },
    [],
  );
  const resumedMatchSessionContext = useMemo(
    () =>
      resumedMatch
        ? toMatchSessionContext(
            profileSessionContext,
            resumedMatch.participantId,
          )
        : null,
    [profileSessionContext, resumedMatch, toMatchSessionContext],
  );

  const activePrivateMatch =
    privateMatchJoinResult && privateMatchJoinResult.status === "accepted"
      ? privateMatchJoinResult
      : null;
  const activeMatchSessionContext = useMemo(
    () =>
      activePrivateMatch
        ? toMatchSessionContext(
            profileSessionContext,
            activePrivateMatch.playerSlotId,
          )
        : null,
    [activePrivateMatch, profileSessionContext, toMatchSessionContext],
  );
  const activePublicMatchSessionContext = useMemo(
    () =>
      activePublicMatch
        ? toMatchSessionContext(
            profileSessionContext,
            activePublicMatch.participantId,
          )
        : null,
    [activePublicMatch, profileSessionContext, toMatchSessionContext],
  );
  const privateMatchJoinMessage = privateMatchJoinResult
    ? privateMatchJoinResult.status === "accepted"
      ? privateMatchJoinResult.matchStatus === "active"
        ? `Joined match ${privateMatchJoinResult.matchId} (${privateMatchJoinResult.matchStatus}). Turn ${privateMatchJoinResult.turnId ?? "turn-1"} is active.`
        : `Joined match ${privateMatchJoinResult.matchId} (${privateMatchJoinResult.matchStatus}). Turn submissions are disabled until the match is active.`
      : privateMatchJoinResult.message
    : null;

  const navTabState = useMemo(
    () => ({
      chats: routeState.kind === "chats",
      friends: routeState.kind === "friends",
      leaderboard: routeState.kind === "leaderboard",
      profile: routeState.kind === "profile",
    }),
    [routeState.kind],
  );
  const isPrivateLobbyContext =
    routeState.kind === "private_lobby" || routeState.kind === "private_invite";
  const shouldUseMatchPrimaryStage =
    Boolean(activePrivateMatch && activeMatchSessionContext) &&
    isPrivateLobbyContext;
  const shouldUsePublicMatchPrimaryStage =
    Boolean(activePublicMatch && activePublicMatchSessionContext) &&
    routeState.kind === "public_lobby";
  const hasResumedPrivateMatch = Boolean(
    resumedMatch &&
    resumedMatchSessionContext &&
    resumedMatch.matchMode === "private_lobby",
  );
  const hasResumedTerminalMatch = Boolean(
    resumedMatch &&
    resumedMatchSessionContext &&
    resumedMatch.matchStatus === "completed",
  );

  function navigateTo(nextPath: string, options?: { replace?: boolean }) {
    if (typeof window === "undefined") {
      return;
    }

    const shouldReplace = options?.replace ?? false;
    const currentPath = readCurrentPathWithSearch();

    if (currentPath !== nextPath) {
      if (shouldReplace) {
        window.history.replaceState({}, "", nextPath);
      } else {
        window.history.pushState({}, "", nextPath);
      }
    }

    setRouteState(readRouteState());
  }

  function navigateHome() {
    navigateTo("/");
  }

  function navigateToInvite(inviteCodeToOpen: string) {
    navigateTo(`/lobbies/join/${encodeURIComponent(inviteCodeToOpen)}`);
  }

  function navigateToMatchRoute({
    currentPlayerId,
    matchId,
    matchMode,
    matchStatus,
    participantId,
    turnId,
  }: {
    currentPlayerId?: string | null;
    matchId: string;
    matchMode: "private" | "public";
    matchStatus?: "active" | "forming" | "paused" | null;
    participantId: string;
    turnId?: string | null;
  }) {
    navigateTo(
      buildMatchRoutePath({
        currentPlayerId,
        matchId,
        matchMode,
        matchStatus,
        participantId,
        turnId,
      }),
    );
  }

  function openLoginRoute({
    message,
    redirectTo,
  }: { message?: string; redirectTo?: string } = {}) {
    navigateTo(
      buildRoutePath("/login", {
        message,
        redirectTo,
      }),
    );
  }

  function openRegisterRoute({
    message,
    redirectTo,
  }: { message?: string; redirectTo?: string } = {}) {
    navigateTo(
      buildRoutePath("/register", {
        message,
        redirectTo,
      }),
    );
  }

  function openGuestRoute({
    message,
    mode,
    redirectTo,
  }: {
    message?: string;
    mode: GuestMode;
    redirectTo?: string;
  }) {
    navigateTo(
      buildGuestRoutePath({
        message,
        mode,
        redirectTo,
      }),
    );
  }

  function clearRegisteredSession() {
    persistRememberMeTokenToStorage(null);
    setProfileSessionContext((currentSessionContext) =>
      currentSessionContext?.playerType === "registered_user"
        ? null
        : currentSessionContext,
    );
    setRegisteredGreetingName(null);
    setLastPrivateInviteCode(null);
    setResumedMatch(null);
    setPrivateMatchJoinResult(null);
  }

  function clearGuestSession() {
    setProfileSessionContext((currentSessionContext) =>
      currentSessionContext?.playerType === "guest_user"
        ? null
        : currentSessionContext,
    );
    setLastPrivateInviteCode(null);
    setResumedMatch(null);
    // setResumedPrivateLobby(null);
    setPrivateMatchJoinResult(null);
  }

  async function handleRegisteredLogout() {
    if (
      !profileSessionContext ||
      profileSessionContext.playerType !== "registered_user"
    ) {
      clearRegisteredSession();
      return;
    }

    setIsLoggingOut(true);
    try {
      await logoutPlayer(profileSessionContext.sessionId);
      clearRegisteredSession();
      setDashboardNotice("You are now logged out.");
      navigateHome();
    } catch {
      setDashboardNotice("Logout failed. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function handleJoinPrivateMatch(inviteCodeToJoin: string) {
    if (!profileSessionContext) {
      setPrivateMatchJoinResult({
        message:
          "Start a guest session or sign in before joining a private match.",
        reason: "connection_failed",
        status: "rejected",
      });
      return;
    }

    setIsJoiningPrivateMatch(true);
    try {
      const result = await joinMatch({
        clientSessionId: `private-${Date.now().toString(36)}`,
        lobbyCode: inviteCodeToJoin,
        matchType: "private",
        sessionContext: profileSessionContext,
      });

      setPrivateMatchJoinResult(result);
      if (result.status === "accepted") {
        setResumedMatch(null);
        setLastPrivateInviteCode(inviteCodeToJoin);
        navigateToMatchRoute({
          currentPlayerId: result.currentPlayerId ?? null,
          matchId: result.matchId,
          matchMode: "private",
          matchStatus: result.matchStatus,
          participantId: result.playerSlotId,
          turnId: result.turnId ?? "turn-1",
        });
      }
    } finally {
      setIsJoiningPrivateMatch(false);
    }
  }

  async function handleLeavePrivateMatchAfterTimeout() {
    if (
      !profileSessionContext ||
      routeState.kind !== "match" ||
      routeState.matchMode !== "private" ||
      !routeState.matchId ||
      !routeState.participantId
    ) {
      setPrivateMatchJoinResult(null);
      setLastPrivateInviteCode(null);
      navigateHome();
      return;
    }

    const leaveResult = await leavePrivateLobby({
      lobbyId: routeState.matchId,
      participantId: routeState.participantId,
      sessionContext: profileSessionContext,
    });

    if (leaveResult.kind === "error") {
      setDashboardNotice(leaveResult.message);
      return;
    }

    setPrivateMatchJoinResult(null);
    setLastPrivateInviteCode(null);
    setDashboardNotice("Left the finished private match and returned home.");
    navigateHome();
  }

  async function handleRequestPrivateMatchRematch() {
    if (
      !profileSessionContext ||
      routeState.kind !== "match" ||
      routeState.matchMode !== "private"
    ) {
      setDashboardNotice(
        "Unable to request rematch because the private match context is unavailable.",
      );
      return;
    }

    if (!routeState.matchId) {
      setDashboardNotice(
        "Unable to request rematch because the private match context is unavailable.",
      );
      return;
    }

    const rematchResult = await requestPrivateLobbyRematch({
      lobbyId: routeState.matchId,
      sessionContext: profileSessionContext,
    });

    if (rematchResult.kind === "error") {
      setDashboardNotice(rematchResult.message);
      return;
    }

    setPrivateMatchJoinResult(null);
    setResumedMatch(null);
    const inviteCodeToOpen =
      rematchResult.lobby.inviteCode ?? routeState.inviteCode ?? lastPrivateInviteCode;
    const requesterParticipantId =
      typeof routeState.participantId === "string" ? routeState.participantId : null;
    const requesterIsHostAfterRematch =
      requesterParticipantId === rematchResult.lobby.hostParticipantId;

    if (profileSessionContext.playerType === "registered_user" && requesterIsHostAfterRematch) {
      setResumedPrivateLobby(rematchResult.lobby);
      setDashboardNotice(
        rematchResult.ownerTransferred
          ? "Rematch accepted. You are now the lobby owner. Set lobby options and create the next lobby."
          : "Rematch accepted. Set lobby options and create the next lobby before inviting players.",
      );
      navigateTo("/lobbies/private");
      return;
    }

    if (inviteCodeToOpen) {
      setDashboardNotice(
        "Rematch accepted. Returning you to the lobby while the host starts the next match.",
      );
      navigateToInvite(inviteCodeToOpen);
      return;
    }

    setDashboardNotice(
      "Rematch accepted, but no lobby invite code is available in this session. Ask the host for a fresh invite.",
    );
    navigateHome();
  }

  async function handleLeaveResumedMatch() {
    if (!profileSessionContext || !resumedMatch) {
      setResumedMatch(null);
      navigateHome();
      return;
    }

    if (resumedMatch.matchMode === "private_lobby") {
      const leaveResult = await leavePrivateLobby({
        lobbyId: resumedMatch.matchId,
        participantId: resumedMatch.participantId,
        sessionContext: profileSessionContext,
      });

      if (leaveResult.kind === "error") {
        setDashboardNotice(leaveResult.message);
        return;
      }
    }

    setResumedMatch(null);
    setDashboardNotice("Left the resumed match.");
    navigateHome();
  }

  async function handleRequestResumedPrivateMatchRematch() {
    if (
      !profileSessionContext ||
      !resumedMatch ||
      resumedMatch.matchMode !== "private_lobby"
    ) {
      setDashboardNotice(
        "Unable to request rematch because the resumed private match is unavailable.",
      );
      return;
    }

    const rematchResult = await requestPrivateLobbyRematch({
      lobbyId: resumedMatch.matchId,
      sessionContext: profileSessionContext,
    });

    if (rematchResult.kind === "error") {
      setDashboardNotice(rematchResult.message);
      return;
    }

    setResumedMatch(null);
    const inviteCodeToOpen = rematchResult.lobby.inviteCode ?? lastPrivateInviteCode;
    const requesterIsHostAfterRematch =
      resumedMatch.participantId === rematchResult.lobby.hostParticipantId;

    if (requesterIsHostAfterRematch) {
      setResumedPrivateLobby(rematchResult.lobby);
      setDashboardNotice("Rematch accepted. Returning you to the private lobby.");
      navigateTo("/lobbies/private");
      return;
    }

    if (inviteCodeToOpen) {
      setDashboardNotice(
        "Rematch accepted. Returning you to the lobby while the host starts the next match.",
      );
      navigateToInvite(inviteCodeToOpen);
      return;
    }

    setDashboardNotice(
      "Rematch accepted, but no lobby invite code is available in this session. Ask the host for a fresh invite.",
    );
    navigateHome();
  }

  function handleJoinPublicMatch(assignment: PublicLobbyAssignment) {
    setDashboardNotice(`Joined public match ${assignment.lobbyId}.`);
    setResumedMatch(null);
    setActivePublicMatch({
      matchId: assignment.lobbyId,
      participantId: assignment.participantId,
      turnId: "turn-1",
    });
    navigateToMatchRoute({
      matchId: assignment.lobbyId,
      matchMode: "public",
      matchStatus: "active",
      participantId: assignment.participantId,
      turnId: "turn-1",
    });
  }

  function handleRankedMatchReady({
    matchId,
    participantId,
  }: {
    matchId: string;
    participantId: string;
  }) {
    setDashboardNotice(`Ranked match ${matchId} is ready.`);
    setResumedMatch(null);
    setActivePublicMatch({
      matchId,
      participantId,
      turnId: "turn-1",
    });
    navigateToMatchRoute({
      matchId,
      matchMode: "public",
      matchStatus: "active",
      participantId,
      turnId: "turn-1",
    });
  }

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    function handleRouteChange() {
      setRouteState(readRouteState());
    }

    window.addEventListener("popstate", handleRouteChange);

    return () => {
      window.removeEventListener("popstate", handleRouteChange);
    };
  }, []);

  useEffect(() => {
    if (routeState.kind === "private_invite") {
      return;
    }

    const sessionSignature = createProfileSessionSignature(
      profileSessionContext,
    );
    if (sessionSignature === "none") {
      lastResumeSessionSignatureRef.current = "none";
      setResumedMatch(null);
      return;
    }

    if (lastResumeSessionSignatureRef.current === sessionSignature) {
      return;
    }

    lastResumeSessionSignatureRef.current = sessionSignature;
    let cancelled = false;
    let retryHandle: ReturnType<typeof setTimeout> | null = null;
    let restoreAttempts = 0;

    async function resumeCurrentMatch() {
      try {
        const currentMatch = await getCurrentMatch(profileSessionContext);
        if (cancelled || !currentMatch) {
          return;
        }

        let nextMatch = currentMatch;
        if (currentMatch.matchStatus !== "completed") {
          const reconnectResult = await reconnectToCurrentMatch({
            matchId: currentMatch.matchId,
            participantId: currentMatch.participantId,
            sessionContext: profileSessionContext!,
          });

          if (cancelled) {
            return;
          }

          if (reconnectResult.kind === "rejected") {
            if (
              reconnectResult.reconnectStatus === "rejected_match_not_active" ||
              reconnectResult.reconnectStatus === "rejected_timer_expired"
            ) {
              nextMatch = {
                ...currentMatch,
                matchStatus: "completed",
              };
            } else {
              setDashboardNotice(reconnectResult.message);
              return;
            }
          }
        }

        setPrivateMatchJoinResult(null);
        setActivePublicMatch(null);

        if (nextMatch.matchStatus === "completed") {
          let shouldRestoreCompletedMatch = false;

          if (nextMatch.matchMode === "private_lobby") {
            try {
              const lobbyState = await getPrivateLobbyState({
                lobbyId: nextMatch.matchId,
                participantId: nextMatch.participantId,
                sessionContext: profileSessionContext,
              });

              shouldRestoreCompletedMatch =
                lobbyState.kind === "success" &&
                lobbyState.lobby.status === "active";
            } catch {
              shouldRestoreCompletedMatch = false;
            }
          }

          if (shouldRestoreCompletedMatch) {
            setResumedMatch(nextMatch);
            setDashboardNotice(`Restored completed match ${nextMatch.matchId}.`);
          } else {
            setResumedMatch(null);
            setDashboardNotice(null);
          }
          return;
        }

        setResumedMatch(null);
        setDashboardNotice(`Rejoined match ${nextMatch.matchId}.`);
        navigateTo(
          buildMatchRoutePath({
            currentPlayerId: nextMatch.currentPlayerId,
            matchId: nextMatch.matchId,
            matchMode:
              nextMatch.matchMode === "private_lobby" ? "private" : "public",
            matchStatus: nextMatch.matchStatus,
            participantId: nextMatch.participantId,
            turnId: nextMatch.turnId,
          }),
          {
            replace: true,
          },
        );
      } catch {
        if (cancelled) {
          return;
        }

        restoreAttempts += 1;
        if (restoreAttempts === 1) {
          retryHandle = setTimeout(() => {
            if (!cancelled) {
              void resumeCurrentMatch();
            }
          }, 300);
          return;
        }

        setDashboardNotice("Unable to restore your last match session.");
      }
    }

    void resumeCurrentMatch();

    return () => {
      cancelled = true;
      if (retryHandle) {
        clearTimeout(retryHandle);
      }
    };
  }, [profileSessionContext, routeState.kind]);

  useEffect(() => {
    if (routeState.kind !== "private_invite") {
      return;
    }

    let cancelled = false;
    if (profileSessionContext) {
      return;
    }

    setDashboardNotice(
      "Starting a guest session so you can join this private lobby invite...",
    );

    async function startInviteGuestSession() {
      try {
        const startResult = await startGuestSession({
          mode: "private_lobby",
        });
        if (cancelled) {
          return;
        }

        if (startResult.kind === "success") {
          startTransition(() => {
            setProfileSessionContext({
              guestSessionId: startResult.guestSessionId,
              playerType: "guest_user",
            });
            setRegisteredGreetingName(null);
            setDashboardNotice(null);
          });
          return;
        }

        if (startResult.kind === "safe_retry") {
          const retryResult = await retryGuestSessionStart(
            startResult.guestSessionId,
          );
          if (cancelled) {
            return;
          }

          if (retryResult.kind === "success") {
            startTransition(() => {
              setProfileSessionContext({
                guestSessionId: retryResult.guestSessionId,
                playerType: "guest_user",
              });
              setRegisteredGreetingName(null);
              setDashboardNotice(null);
            });
            return;
          }

          setDashboardNotice(retryResult.message);
          return;
        }

        if (startResult.kind === "throttled") {
          setDashboardNotice(
            `${startResult.message} Retry in ${startResult.retryAfterSeconds} seconds.`,
          );
          return;
        }

        setDashboardNotice(startResult.message);
      } catch {
        if (!cancelled) {
          setDashboardNotice(
            "Unable to automatically start a guest session. Use Login or Register in the top-right corner to continue.",
          );
        }
      }
    }

    void startInviteGuestSession();

    return () => {
      cancelled = true;
    };
  }, [profileSessionContext, routeState.inviteCode, routeState.kind]);

  useEffect(() => {
    if (
      routeState.kind !== 'match' ||
      routeState.matchMode !== 'private' ||
      typeof routeState.matchId !== 'string' ||
      typeof routeState.participantId !== 'string' ||
      !profileSessionContext
    ) {
      setSupportLobbyState(null);
      return;
    }

    let cancelled = false;

    async function loadSupportLobby() {
      const result = await getPrivateLobbyState({
        lobbyId: routeState.matchId as string,
        participantId: routeState.participantId as string,
        sessionContext: profileSessionContext
      });

      if (cancelled) {
        return;
      }

      if (result.kind === 'error') {
        setSupportLobbyState(null);
        return;
      }

      setSupportLobbyState(result.lobby);
    }

    void loadSupportLobby();

    return () => {
      cancelled = true;
    };
  }, [
    profileSessionContext,
    routeState.kind,
    routeState.matchId,
    routeState.matchMode,
    routeState.participantId
  ]);

  function handleOpenPublicLobbyForGuest() {
    setDashboardNotice(null);
    openGuestRoute({
      mode: "ranked",
      redirectTo: "/lobbies/public",
    });
  }

  function handleOpenPublicLobbyAsRegistered() {
    setDashboardNotice(null);
    if (isRegisteredSession) {
      navigateTo("/lobbies/public");
      return;
    }

    openLoginRoute({
      message: "Log in to join the public lobby as a registered player.",
      redirectTo: "/lobbies/public",
    });
  }

  function handleOpenRankedQueue() {
    setDashboardNotice(null);
    if (isRegisteredSession) {
      navigateTo("/matchmaking/ranked");
      return;
    }

    setDashboardNotice(
      'Ranked matchmaking, full rating tracking, and competitive visibility require a registered account. Please log in to continue.'
    );
    openLoginRoute({
      message: "Log in to enter ranked matchmaking.",
      redirectTo: "/matchmaking/ranked",
    });
  }

  useEffect(() => {
    if (
      profileSessionContext?.playerType === 'guest_user' &&
      (routeState.kind === 'leaderboard' || routeState.kind === 'profile')
    ) {
      setDashboardNotice(
        'You are viewing this page as a guest. Competitive rank history, persistent ELO tracking, and ranked progression are only available after creating and logging into a registered account.'
      );
    }
  }, [profileSessionContext?.playerType, routeState.kind]);

  function handleOpenPracticeAsGuest() {
    setDashboardNotice(null);
    openGuestRoute({
      mode: "practice",
      redirectTo: "/practice/single-player",
    });
  }

  function handleOpenPracticeAsRegistered() {
    setDashboardNotice(null);
    if (isRegisteredSession) {
      navigateTo("/practice/single-player");
      return;
    }

    openLoginRoute({
      message: "Log in to start single-player practice.",
      redirectTo: "/practice/single-player",
    });
  }

  function handlePrivateGuestFlow() {
    const sanitizedInviteCode = privateCodeInput.trim();
    const redirectTo = sanitizedInviteCode
      ? `/lobbies/join/${encodeURIComponent(sanitizedInviteCode)}`
      : "/";

    setDashboardNotice(null);
    openGuestRoute({
      mode: "private_lobby",
      redirectTo,
    });
  }

  function handleCreatePrivateLobby() {
    setDashboardNotice(null);
    // setResumedPrivateLobby(null);
    if (isRegisteredSession) {
      navigateTo("/lobbies/private");
      return;
    }

    openLoginRoute({
      message: "Log in to create a private lobby.",
      redirectTo: "/lobbies/private",
    });
  }

  function handleJoinPrivateByCode() {
    const sanitizedInviteCode = privateCodeInput.trim();

    if (!sanitizedInviteCode) {
      setDashboardNotice("Enter a private lobby code before joining.");
      return;
    }

    setDashboardNotice(null);
    navigateToInvite(sanitizedInviteCode);
  }

  function renderHomePage() {
    return (
      <section
        className="panel-card dashboard-shell"
        data-testid="home-dashboard"
      >
        <header className="dashboard-header">
          <p className="eyebrow">Dashboard</p>
          <h1>NHL Connections</h1>
          <p>
            Choose public, private, or solo practice play. Everything else now
            lives on dedicated pages.
          </p>
        </header>

        <div className="dashboard-grid">
          <article className="dashboard-card" data-testid="public-lobby-card">
            <h2>Public Lobby</h2>
            <p>Join open matchmaking as a guest or registered player.</p>
            <div className="dashboard-actions">
              <button onClick={handleOpenPublicLobbyForGuest} type="button">
                Play as Guest
              </button>
              <button onClick={handleOpenPublicLobbyAsRegistered} type="button">
                {isRegisteredSession ? "Play" : "Login"}
              </button>
            </div>
          </article>

          <article className="dashboard-card" data-testid="private-lobby-card">
            <h2>Private Lobby</h2>
            <p>
              Registered players can create private lobbies. Guests and
              registered players can join by code.
            </p>
            <div className="dashboard-actions">
              <button onClick={handlePrivateGuestFlow} type="button">
                Play as Guest
              </button>
              <button onClick={handleCreatePrivateLobby} type="button">
                {isRegisteredSession ? "Play" : "Login"}
              </button>
            </div>
            <form
              className="dashboard-code-form"
              onSubmit={(event) => {
                event.preventDefault();
                handleJoinPrivateByCode();
              }}
            >
              <label htmlFor="private-lobby-code">Join with private code</label>
              <div className="dashboard-code-row">
                <input
                  id="private-lobby-code"
                  onChange={(event) => {
                    setPrivateCodeInput(event.target.value);
                  }}
                  placeholder="Enter private code"
                  value={privateCodeInput}
                />
                <button type="submit">Join</button>
              </div>
            </form>
          </article>

          <article className="dashboard-card" data-testid="practice-card">
            <h2>Single-Player Practice</h2>
            <p>
              Start a random NHL teammate puzzle, build the chain step by step,
              and compare your result against the known shortest path after
              completion.
            </p>
            <div className="dashboard-actions">
              <button onClick={handleOpenPracticeAsGuest} type="button">
                Play as Guest
              </button>
              <button onClick={handleOpenPracticeAsRegistered} type="button">
                {isRegisteredSession ? "Play" : "Login"}
              </button>
            </div>
          </article>
        </div>
      </section>
    );
  }

  function renderPageToolbar() {
    return (
      <div className="page-toolbar">
        <button
          className="home-link-button"
          onClick={navigateHome}
          type="button"
        >
          Back to Home
        </button>
      </div>
    );
  }

  function renderRouteContent() {
    switch (routeState.kind) {
      case "match": {
        const matchSessionContext =
          routeState.participantId && profileSessionContext
            ? toMatchSessionContext(
                profileSessionContext,
                routeState.participantId,
              )
            : null;
        const isPrivateMatch = routeState.matchMode === "private";
        const pageTitle = isPrivateMatch
          ? "Active Private Match"
          : "Active Public Match";
        const matchStatus = routeState.matchStatus ?? "active";
        const matchId = routeState.matchId ?? "Unavailable";
        const turnId = routeState.turnId ?? "turn-1";

        return (
          <section
            className="panel-card page-shell"
            data-testid="match-page-shell"
          >
            {renderPageToolbar()}
            <section className="private-lobby-card" aria-label={pageTitle}>
              <p className="eyebrow">Gameplay</p>
              <h1>{pageTitle}</h1>
              <p>
                Match ID: <strong>{matchId}</strong>
              </p>
              <p>Status: {matchStatus}</p>
              <p>Participant: You</p>
              <p>Turn token: {turnId}</p>
              {matchStatus === "forming" ? (
                <PrematchPowerupLoadoutPage
                  matchId={routeState.matchId ?? ""}
                  sessionContext={matchSessionContext}
                />
              ) : (
                <div
                  className="match-gameplay-layout"
                  data-testid="match-gameplay-layout"
                >
                  <TurnSubmissionPanel
                    enableTimeoutEndgameFeedback
                    initialCurrentPlayerId={
                      routeState.currentPlayerId ?? undefined
                    }
                    initialTurnId={turnId}
                    lobbyIdForRematchAndChat={routeState.matchId ?? undefined}
                    matchId={routeState.matchId ?? ""}
                    onLeaveAfterMatchEnd={() => {
                      if (isPrivateMatch) {
                        void handleLeavePrivateMatchAfterTimeout();
                        return;
                      }

                      navigateHome();
                    }}
                    onRequestRematch={
                      isPrivateMatch
                        ? () => {
                            void handleRequestPrivateMatchRematch();
                          }
                        : undefined
                    }
                    profileSessionContext={profileSessionContext}
                    sessionContext={matchSessionContext ?? undefined}
                  />
                  <MatchPage
                    displayMode="participant_panel_only"
                    matchId={routeState.matchId ?? ""}
                    participantSessionContext={matchSessionContext}
                    sessionContext={profileSessionContext}
                  />
                  {isPrivateMatch && profileSessionContext?.playerType === 'registered_user' ? (
                    <LobbyPage
                      initialLobby={supportLobbyState}
                      onStatusNotice={(message) => {
                        setDashboardNotice(message);
                      }}
                      supportOnlyMode
                      sessionContext={profileSessionContext}
                    />
                  ) : null}
                </div>
              )}
            </section>
          </section>
        );
      }
      case "login": {
        const redirectTarget = sanitizeRedirectTarget(routeState.redirectTo);

        return (
          <section
            className="panel-card page-shell"
            data-testid="login-page-shell"
          >
            {renderPageToolbar()}
            <LoginPage
              onStatusNotice={(message) => {
                setDashboardNotice(message);
              }}
              onSessionActivated={(session) => {
                startTransition(() => {
                  setDashboardNotice(null);
                  setProfileSessionContext({
                    accountId: session.accountId,
                    playerType: "registered_user",
                    sessionId: session.sessionId,
                  });
                  setRegisteredGreetingName(session.username);
                });
                persistRememberMeTokenToStorage(
                  session.rememberMeToken ?? null,
                );
                navigateTo(redirectTarget, {
                  replace: true,
                });
              }}
              onSessionCleared={clearRegisteredSession}
            />
          </section>
        );
      }
      case "register": {
        const redirectTarget = sanitizeRedirectTarget(routeState.redirectTo);

        return (
          <section
            className="panel-card page-shell"
            data-testid="register-page-shell"
          >
            {renderPageToolbar()}
            <RegisterPage
              onRegistered={() => {
                setDashboardNotice("Registration complete.");
                navigateTo(redirectTarget, {
                  replace: true,
                });
              }}
            />
          </section>
        );
      }
      case "guest": {
        const redirectTarget = sanitizeRedirectTarget(routeState.redirectTo);

        return (
          <section
            className="panel-card page-shell"
            data-testid="guest-page-shell"
          >
            {renderPageToolbar()}
            <GuestEntryPage
              initialMode={routeState.guestMode}
              onGameStartFailed={(message) => {
                setDashboardNotice(`${message} Returning to the main menu.`);
                navigateHome();
              }}
              onSessionActivated={(session) => {
                startTransition(() => {
                  setDashboardNotice(null);
                  setProfileSessionContext(session);
                  setRegisteredGreetingName(null);
                });
                navigateTo(redirectTarget, {
                  replace: true,
                });
              }}
              onSessionCleared={clearGuestSession}
            />
          </section>
        );
      }
      case "public_lobby":
        return (
          <section
            className="panel-card page-shell"
            data-testid="public-lobby-page-shell"
          >
            {renderPageToolbar()}
            <MatchmakingPage
              onJoinMatch={handleJoinPublicMatch}
              onOpenRankedQueue={handleOpenRankedQueue}
              sessionContext={profileSessionContext}
            />
          </section>
        );
      case "private_lobby":
        return (
          <section
            className="panel-card page-shell"
            data-testid="private-lobby-page-shell"
          >
            {renderPageToolbar()}
            <LobbyPage
              initialLobby={resumedPrivateLobby}
              joinMatchMessage={privateMatchJoinMessage}
              loadInviteFriends={getLobbyInviteFriends}
              onStatusNotice={(message) => {
                setDashboardNotice(message);
              }}
              onJoinMatch={handleJoinPrivateMatch}
              supportOnlyMode={false}
              sendInvites={createLobbyInvites}
              sessionContext={profileSessionContext}
            />
          </section>
        );
      case "private_invite":
        return (
          <section
            className="panel-card page-shell"
            data-testid="private-invite-page-shell"
          >
            {renderPageToolbar()}
            <PrivateLobbyInvitePage
              inviteCode={routeState.inviteCode ?? ""}
              isJoiningMatch={isJoiningPrivateMatch}
              joinMatchMessage={privateMatchJoinMessage}
              onJoinMatch={handleJoinPrivateMatch}
              sessionContext={profileSessionContext}
            />
          </section>
        );
      case "leaderboard":
        return (
          <section
            className="panel-card page-shell"
            data-testid="leaderboard-page-shell"
          >
            {renderPageToolbar()}
            <CompetitiveLeaderboardPage
              sessionContext={profileSessionContext}
            />
          </section>
        );
      case "practice":
        return (
          <section
            className="panel-card page-shell"
            data-testid="practice-page-shell"
          >
            {renderPageToolbar()}
            <SinglePlayerPracticePage
              initialPracticeAttemptId={routeState.practiceAttemptId ?? null}
              onActiveExit={() => {
                setDashboardNotice(
                  "Practice attempt ended. Return whenever you want another challenge.",
                );
                navigateHome();
              }}
              onContinueAsGuest={handleOpenPracticeAsGuest}
              onContinueAsRegistered={handleOpenPracticeAsRegistered}
              onPracticeAttemptChange={(practiceAttemptId) => {
                navigateTo(buildPracticeRoutePath(practiceAttemptId), {
                  replace: true,
                });
              }}
              sessionContext={profileSessionContext}
            />
          </section>
        );
      case "profile":
        return (
          <section
            className="panel-card page-shell"
            data-testid="profile-page-shell"
          >
            {renderPageToolbar()}
            <ProfilePage sessionContext={profileSessionContext} />
          </section>
        );
      case "ranked_queue":
        return (
          <section
            className="panel-card page-shell"
            data-testid="ranked-queue-page-shell"
          >
            {renderPageToolbar()}
            <RankedQueuePage
              onLeaveQueue={() => {
                setDashboardNotice("Left ranked queue.");
                navigateHome();
              }}
              onMatchReady={handleRankedMatchReady}
              sessionContext={profileSessionContext}
            />
          </section>
        );
      case "friends":
        return (
          <section
            className="panel-card page-shell"
            data-testid="friends-page-shell"
          >
            {renderPageToolbar()}
            <FriendsPanel
              acceptLobbyInvite={acceptLobbyInvite}
              acceptSpectateInvite={acceptSpectateInvite}
              loadLobbyInvites={getReceivedLobbyInvites}
              loadSpectateInvites={getReceivedSpectateInvites}
              onLobbyInviteOpened={navigateToInvite}
              onStatusNotice={(message) => {
                setDashboardNotice(message);
              }}
              sessionContext={profileSessionContext}
            />
          </section>
        );
      case "chats":
        return (
          <section
            className="panel-card page-shell"
            data-testid="chats-page-shell"
          >
            {renderPageToolbar()}
            <FriendsDirectMessagesPage
              initialFriendId={routeState.friendId}
              onStatusNotice={(message) => {
                setDashboardNotice(message);
              }}
              onThreadOpened={(friendId) => {
                dismissDirectMessageNotificationsForFriend(friendId);
              }}
              sessionContext={profileSessionContext}
            />
          </section>
        );
      case "home":
      default:
        return renderHomePage();
    }
  }

  return (
    <main className="app-shell app-shell--routed">
      <NotificationToasts
        items={toastNotifications}
        onAction={handleNotificationAction}
        onDismiss={handleToastDismiss}
      />
      <div className="auth-corner" aria-label="Authentication controls">
        {isRegisteredSession ? (
          <div className="auth-controls auth-controls--logged-in">
            <span className="auth-greeting">
              Hello {registeredGreetingName ?? "player"}
            </span>
            <button
              className="auth-button auth-button--logout"
              disabled={isLoggingOut}
              onClick={() => {
                void handleRegisteredLogout();
              }}
              type="button"
            >
              {isLoggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        ) : (
          <div className="auth-controls">
            <button
              className="auth-button"
              onClick={() => {
                const currentPath = readCurrentPathWithSearch();
                openLoginRoute({
                  redirectTo: currentPath === "/login" ? "/" : currentPath,
                });
              }}
              type="button"
            >
              Login
            </button>
            <button
              className="auth-button"
              onClick={() => {
                const currentPath = readCurrentPathWithSearch();
                openRegisterRoute({
                  redirectTo: currentPath === "/register" ? "/" : currentPath,
                });
              }}
              type="button"
            >
              Register
            </button>
          </div>
        )}
      </div>

      <nav aria-label="Quick pages" className="corner-tab-nav">
        <NotificationsTray
          isOpen={notificationsOpen}
          items={visibleNotifications}
          onAction={handleNotificationAction}
          onDismiss={handleNotificationDismiss}
          onToggle={() => {
            setNotificationsOpen((currentValue) => !currentValue);
          }}
        />
        <button
          className={`corner-tab${navTabState.profile ? " corner-tab--active" : ""}`}
          onClick={() => {
            navigateTo("/profile");
          }}
          type="button"
        >
          Profile
        </button>
        <button
          className={`corner-tab${navTabState.leaderboard ? " corner-tab--active" : ""}`}
          onClick={() => {
            navigateTo("/leaderboards/competitive");
          }}
          type="button"
        >
          Leaderboard
        </button>
        <button
          className={`corner-tab${navTabState.friends ? " corner-tab--active" : ""}`}
          onClick={() => {
            navigateTo("/friends");
          }}
          type="button"
        >
          Friends
        </button>
        <button
          className={`corner-tab${navTabState.chats ? " corner-tab--active" : ""}`}
          onClick={() => {
            navigateTo("/chats");
          }}
          type="button"
        >
          Chats
        </button>
      </nav>

      {currentNoticeMessage ? (
        <p className="app-notice">{currentNoticeMessage}</p>
      ) : null}

      {shouldUseMatchPrimaryStage ? (
        <section
          className="panel-card match-shell match-shell--performance match-shell--primary"
          data-testid="active-private-match-shell"
        >
          <section
            className="private-lobby-card"
            aria-label="Active private match"
          >
            <p className="eyebrow">Gameplay</p>
            <h2>Active Private Match</h2>
            <p>
              Match ID: <strong>{activePrivateMatch!.matchId}</strong>
            </p>
            <p>Status: {activePrivateMatch!.matchStatus}</p>
            <p>Participant slot: {activePrivateMatch!.playerSlotId}</p>
            <p>Turn token: {activePrivateMatch!.turnId ?? "turn-1"}</p>
            {activePrivateMatch!.matchStatus === "active" ? (
              <>
                <TurnSubmissionPanel
                  enableTimeoutEndgameFeedback
                  initialCurrentPlayerId={
                    activePrivateMatch!.currentPlayerId ?? undefined
                  }
                  initialTurnId={activePrivateMatch!.turnId ?? "turn-1"}
                  lobbyIdForRematchAndChat={activePrivateMatch!.matchId}
                  matchId={activePrivateMatch!.matchId}
                  onLeaveAfterMatchEnd={() => {
                    void handleLeavePrivateMatchAfterTimeout();
                  }}
                  onRequestRematch={() => {
                    void handleRequestPrivateMatchRematch();
                  }}
                  profileSessionContext={profileSessionContext}
                  sessionContext={activeMatchSessionContext!}
                />
                <MatchPage
                  displayMode="participant_panel_only"
                  matchId={activePrivateMatch!.matchId}
                  participantSessionContext={activeMatchSessionContext!}
                />
              </>
            ) : (
              <>
                <p role="status">
                  This match is currently {activePrivateMatch!.matchStatus}.
                  Turn submissions will unlock once the match becomes active.
                </p>
                <PrematchPowerupLoadoutPage
                  matchId={activePrivateMatch!.matchId}
                  sessionContext={activeMatchSessionContext!}
                />
              </>
            )}
          </section>
        </section>
      ) : null}

      {shouldUsePublicMatchPrimaryStage ? (
        <section
          className="panel-card match-shell match-shell--performance match-shell--primary"
          data-testid="active-public-match-shell"
        >
          <section
            className="private-lobby-card"
            aria-label="Active public match"
          >
            <p className="eyebrow">Gameplay</p>
            <h2>Active Public Match</h2>
            <p>
              Match ID: <strong>{activePublicMatch!.matchId}</strong>
            </p>
            <p>Status: active</p>
            <p>Participant slot: {activePublicMatch!.participantId}</p>
            <p>Turn token: {activePublicMatch!.turnId}</p>
            <>
              <TurnSubmissionPanel
                enableTimeoutEndgameFeedback
                initialTurnId={activePublicMatch!.turnId}
                matchId={activePublicMatch!.matchId}
                onLeaveAfterMatchEnd={() => {
                  setActivePublicMatch(null);
                  navigateHome();
                }}
                profileSessionContext={profileSessionContext}
                sessionContext={activePublicMatchSessionContext!}
              />
              <MatchPage
                displayMode="participant_panel_only"
                matchId={activePublicMatch!.matchId}
                participantSessionContext={activePublicMatchSessionContext!}
              />
            </>
          </section>
        </section>
      ) : null}
      {hasResumedTerminalMatch ? (
        <ResumedMatchTerminalPanel
          matchId={resumedMatch!.matchId}
          matchMode={resumedMatch!.matchMode}
          onLeave={() => {
            void handleLeaveResumedMatch();
          }}
          onRequestRematch={
            resumedMatch!.matchMode === "private_lobby"
              ? () => {
                  void handleRequestResumedPrivateMatchRematch();
                }
              : undefined
          }
          participantId={resumedMatch!.participantId}
          profileSessionContext={profileSessionContext}
          sessionContext={resumedMatchSessionContext!}
        />
      ) : null}

      {resumedMatch &&
      resumedMatchSessionContext &&
      resumedMatch.matchStatus !== "completed" ? (
        <section
          className="panel-card match-shell match-shell--performance"
          data-testid={
            hasResumedPrivateMatch
              ? "resumed-private-match-shell"
              : "resumed-public-match-shell"
          }
        >
          <section
            className="private-lobby-card"
            aria-label={
              hasResumedPrivateMatch
                ? "Resumed private match"
                : "Resumed public match"
            }
          >
            <p className="eyebrow">Gameplay</p>
            <h2>
              {hasResumedPrivateMatch
                ? "Resumed Private Match"
                : "Resumed Match"}
            </h2>
            <p>
              Match ID: <strong>{resumedMatch.matchId}</strong>
            </p>
            <p>Status: {resumedMatch.matchStatus}</p>
            <p>Participant slot: {resumedMatch.participantId}</p>
            <p>Turn token: {resumedMatch.turnId ?? "turn-1"}</p>
            {resumedMatch.matchStatus === "active" ? (
              <>
                <TurnSubmissionPanel
                  enableTimeoutEndgameFeedback
                  initialCurrentPlayerId={
                    resumedMatch.currentPlayerId ?? undefined
                  }
                  initialTurnId={resumedMatch.turnId ?? "turn-1"}
                  lobbyIdForRematchAndChat={
                    resumedMatch.matchMode === "private_lobby"
                      ? resumedMatch.matchId
                      : null
                  }
                  matchId={resumedMatch.matchId}
                  onLeaveAfterMatchEnd={() => {
                    void handleLeaveResumedMatch();
                  }}
                  onRequestRematch={
                    resumedMatch.matchMode === "private_lobby"
                      ? () => handleRequestResumedPrivateMatchRematch()
                      : undefined
                  }
                  profileSessionContext={profileSessionContext}
                  sessionContext={resumedMatchSessionContext}
                />
                <MatchPage
                  displayMode="participant_panel_only"
                  matchId={resumedMatch.matchId}
                  participantSessionContext={resumedMatchSessionContext}
                />
              </>
            ) : (
              <>
                <p role="status">
                  This match is currently {resumedMatch.matchStatus}. Live
                  submissions remain unavailable until the match resumes.
                </p>
                {hasResumedPrivateMatch ? (
                  <PrematchPowerupLoadoutPage
                    matchId={resumedMatch.matchId}
                    sessionContext={resumedMatchSessionContext}
                  />
                ) : null}
              </>
            )}
          </section>
        </section>
      ) : null}

      {renderRouteContent()}

    </main>
  );
}
