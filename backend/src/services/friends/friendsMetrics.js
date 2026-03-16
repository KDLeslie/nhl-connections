/* Purpose: Collect simple in-process counters for UC-21 friends list and request activity. */

/**
 * Create the friends metrics collector.
 */
export function createFriendsMetrics() {
  const counters = new Map();

  function increment(metricName) {
    counters.set(metricName, (counters.get(metricName) ?? 0) + 1);
  }

  return {
    recordFriendsListViewed() {
      increment('friends_list_viewed');
    },
    recordFriendRemoved() {
      increment('friend_removed');
    },
    recordRequestAccepted() {
      increment('friend_request_accepted');
    },
    recordRequestCreated() {
      increment('friend_request_created');
    },
    recordRequestDeclined() {
      increment('friend_request_declined');
    },
    recordRequestExpired(count = 1) {
      counters.set(
        'friend_request_expired',
        (counters.get('friend_request_expired') ?? 0) + count
      );
    },
    reset() {
      counters.clear();
    },
    snapshot() {
      return Object.fromEntries([...counters.entries()].sort(([left], [right]) => left.localeCompare(right)));
    }
  };
}

