import { requireOptionalNativeModule } from "expo";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

/**
 * Push pranešimai (expo-notifications). Modulis įkeliamas dinamiškai, kad
 * programėlė veiktų ir ten, kur jo nėra: naršyklėje, Expo Go (Android) ir
 * senesniame development build'e — ten pranešimai tiesiog neveikia.
 */

type NotificationsModule = typeof import("expo-notifications");

let modulePromise: Promise<NotificationsModule | null> | null = null;
let currentToken: string | null = null;

/**
 * Visi natyvūs moduliai, kuriuos įkelia expo-notifications ir expo-device
 * (node_modules/expo-notifications/build/*.native.js). Trūkstant bent vieno,
 * import'as parodytų raudoną klaidos ekraną, net jei klaida pagaunama.
 */
const REQUIRED_NATIVE_MODULES = [
  "ExpoDevice",
  "ExpoPushTokenManager",
  "ExpoNotificationPermissionsModule",
  "ExpoNotificationsEmitter",
  "ExpoNotificationsHandlerModule",
  "ExpoNotificationPresenter",
  "ExpoNotificationScheduler",
  "ExpoNotificationCategoriesModule",
  "ExpoBackgroundNotificationTasksModule",
  "ExpoBadgeModule",
  "NotificationsServerRegistrationModule",
  ...(Platform.OS === "android"
    ? [
        "ExpoNotificationChannelManager",
        "ExpoNotificationChannelGroupManager",
        "ExpoTopicSubscriptionModule",
      ]
    : []),
];

/**
 * Pranešimai veikia tik development / production build'e su šiais
 * moduliais. Expo Go push pranešimų nepalaiko — ten praleidžiama.
 */
const canUseNotifications = () =>
  Platform.OS !== "web" &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
  REQUIRED_NATIVE_MODULES.every(
    (name) => requireOptionalNativeModule(name) !== null,
  );

function loadNotifications(): Promise<NotificationsModule | null> {
  if (!canUseNotifications()) return Promise.resolve(null);
  modulePromise ??= import("expo-notifications")
    .then((Notifications) => {
      // Kaip rodyti pranešimą, kai programėlė atidaryta
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      return Notifications;
    })
    .catch(() => null);
  return modulePromise;
}

/**
 * Paprašo leidimo ir užregistruoja įrenginį prisijungusiam darbuotojui.
 * Nepavykus (nėra leidimo, emuliatorius, nėra FCM) — tyliai nieko nedaro.
 */
export async function registerForPushNotifications(): Promise<void> {
  try {
    const Notifications = await loadNotifications();
    if (!Notifications) return;
    const Device = await import("expo-device");
    if (!Device.isDevice) return;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Komandiruotės",
        importance: Notifications.AndroidImportance.MAX,
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    const status =
      existing === "granted"
        ? existing
        : (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return;

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId }))
      .data;

    await supabase.rpc("register_push_token", {
      p_token: token,
      p_platform: Platform.OS,
    });
    currentToken = token;
  } catch {
    // Pranešimai nebūtini programėlės veikimui
  }
}

/** Atsijungiant: šis įrenginys nebegauna darbuotojo pranešimų. */
export async function unregisterPushNotifications(): Promise<void> {
  if (!currentToken) return;
  await supabase.rpc("unregister_push_token", { p_token: currentToken }).then(
    () => undefined,
    () => undefined,
  );
  currentToken = null;
}

/**
 * Paspaudus pranešimą — callback su komandiruotės id (taip pat, jei
 * programėlė buvo paleista paspaudus pranešimą). Grąžina atsisakymo funkciją.
 */
export function onNotificationTap(
  callback: (tripId: string) => void,
): () => void {
  let unsubscribe = () => {};
  let cancelled = false;

  loadNotifications().then(async (Notifications) => {
    if (!Notifications || cancelled) return;
    const handle = (data: unknown) => {
      const tripId = (data as { tripId?: unknown } | undefined)?.tripId;
      if (typeof tripId === "string") callback(tripId);
    };

    const last = await Notifications.getLastNotificationResponseAsync();
    if (last && !cancelled) {
      handle(last.notification.request.content.data);
      // Kad tas pats paspaudimas nebūtų apdorotas po kito prisijungimo
      Notifications.clearLastNotificationResponse();
    }

    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => handle(response.notification.request.content.data),
    );
    unsubscribe = () => subscription.remove();
    if (cancelled) unsubscribe();
  });

  return () => {
    cancelled = true;
    unsubscribe();
  };
}
