import { useCallback, useEffect, useState } from "react";

import { useNotification } from "../../../context/notification-context";
import getErrorMessage from "../../../lib/get-error-message";
import { getAuthToken } from "../../../lib/storage";
import {
  fetchDishesSharedByMe,
  fetchDishesSharedWithMe,
  fetchPrivateDishes,
  fetchPublicDishes,
} from "../dish.service";
import { DISH_TABS } from "../dish-tabs";

const asList = (dishes) => (Array.isArray(dishes) ? dishes : []);

/**
 * Loads the dishes for the active tab whenever the tab changes.
 *
 * @param {string} activeTab One of DISH_TABS.
 * @returns {{
 *   publicDishes: object[], privateDishes: object[],
 *   sharedByMe: object[], sharedWithMe: object[],
 *   isLoading: boolean, refresh: () => Promise<void>
 * }}
 */
export default function useDishLists(activeTab) {
  const notify = useNotification();
  const authToken = getAuthToken();

  const [publicDishes, setPublicDishes] = useState([]);
  const [privateDishes, setPrivateDishes] = useState([]);
  const [sharedByMe, setSharedByMe] = useState([]);
  const [sharedWithMe, setSharedWithMe] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(
    async (tab) => {
      try {
        setIsLoading(true);

        if (tab === DISH_TABS.PUBLIC) {
          setPublicDishes(asList(await fetchPublicDishes()));
        } else if (tab === DISH_TABS.PRIVATE && authToken) {
          setPrivateDishes(asList(await fetchPrivateDishes()));
        } else if (tab === DISH_TABS.SHARED && authToken) {
          setSharedByMe(asList(await fetchDishesSharedByMe()));
          setSharedWithMe(asList(await fetchDishesSharedWithMe()));
        }
      } catch (error) {
        notify.error(getErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    },
    [authToken, notify],
  );

  useEffect(() => {
    load(activeTab);
  }, [load, activeTab]);

  const refresh = useCallback(() => load(activeTab), [load, activeTab]);

  return {
    publicDishes,
    privateDishes,
    sharedByMe,
    sharedWithMe,
    isLoading,
    refresh,
  };
}
