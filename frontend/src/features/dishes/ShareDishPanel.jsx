import { useState } from "react";

import MultiSelectDropdown from "../../components/ui/MultiSelectDropdown";
import { useNotification } from "../../context/notification-context";
import getErrorMessage from "../../lib/get-error-message";
import { shareDish, unshareDish } from "./dish.service";
import useUserSearch from "./hooks/use-user-search";

const MODES = {
  share: {
    placeholder: "Share with users...",
    idleLabel: "Share",
    busyLabel: "Sharing...",
    defaultMessage: "Sharing updated",
  },
  unshare: {
    placeholder: "Unshare with users...",
    idleLabel: "Unshare",
    busyLabel: "Unsharing...",
    defaultMessage: "Unsharing updated",
  },
};

// `sharedWith` holds user objects ({ id, name, email }) as returned by
// /shared-by-me, or plain user IDs.
const toUserId = (user) => (typeof user === "object" ? user.id : user);

/**
 * Pick users and share a dish with them, or revoke their access.
 *
 * @param {{
 *   dish: { id: string, sharedWith?: Array<string | {id: string, name?: string, email?: string}> },
 *   canShare: boolean,
 *   onChange: (dishId: string) => void,
 * }} props `canShare` false switches the panel to "unshare" mode.
 */
function ShareDishPanel({ dish, canShare, onChange }) {
  const notify = useNotification();
  const { userOptions, usersLoading, searchUsers } = useUserSearch();
  const [isSharing, setIsSharing] = useState(false);

  const initialShared = Array.isArray(dish?.sharedWith) ? dish.sharedWith : [];
  const [sharedWith, setSharedWith] = useState(initialShared.map(toUserId));

  const knownOptions = initialShared
    .filter((user) => typeof user === "object")
    .map((user) => ({
      value: user.id,
      label: user.name || user.email,
      sublabel: user.name ? user.email : undefined,
    }));

  const mode = canShare ? MODES.share : MODES.unshare;

  const submit = async () => {
    setIsSharing(true);

    try {
      const send = canShare ? shareDish : unshareDish;
      const data = await send(dish.id, sharedWith);

      onChange(dish.id);
      notify.success(data?.message || mode.defaultMessage);
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div className="my-2">
      <MultiSelectDropdown
        options={userOptions}
        knownOptions={knownOptions}
        value={sharedWith}
        onChange={setSharedWith}
        onSearch={searchUsers}
        hint="Type an email or username to search"
        loading={usersLoading}
        placeholder={mode.placeholder}
        searchPlaceholder="Search users..."
        emptyText="No users found"
      />
      <button
        className="qr-btn qr-btn-generate disabled:opacity-60"
        onClick={submit}
        disabled={isSharing}
      >
        {isSharing ? mode.busyLabel : mode.idleLabel}
      </button>
    </div>
  );
}

export default ShareDishPanel;
