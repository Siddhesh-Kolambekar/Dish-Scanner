import { useRef, useState } from "react";

import { useNotification } from "../../../context/notification-context";
import getErrorMessage from "../../../lib/get-error-message";
import { searchUsers as searchUsersRequest } from "../dish.service";

/**
 * Server-side user search for the share dropdown. Stale responses are
 * ignored so a slow earlier request can't overwrite a newer one.
 *
 * @returns {{
 *   userOptions: {value: string, label: string, sublabel?: string}[],
 *   usersLoading: boolean,
 *   searchUsers: (query: string) => Promise<void>
 * }}
 */
export default function useUserSearch() {
  const notify = useNotification();
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const searchSeq = useRef(0);

  const searchUsers = async (query) => {
    const seq = ++searchSeq.current;

    if (!query) {
      setUsers([]);
      setUsersLoading(false);
      return;
    }

    setUsersLoading(true);

    try {
      const data = await searchUsersRequest(query);

      if (seq !== searchSeq.current) return;

      setUsers(Array.isArray(data) ? data : data?.users || []);
    } catch (error) {
      if (seq !== searchSeq.current) return;

      setUsers([]);
      notify.error(getErrorMessage(error, "Could not search users"));
    } finally {
      if (seq === searchSeq.current) setUsersLoading(false);
    }
  };

  const userOptions = users.map((user) => ({
    value: user.id ?? user._id,
    label: user.name || user.email,
    sublabel: user.name ? user.email : undefined,
  }));

  return { userOptions, usersLoading, searchUsers };
}
