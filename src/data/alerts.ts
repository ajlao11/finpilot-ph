import { Platform } from "react-native";
import type { Occurrence } from "../domain/calendar";

export async function clearAlerts() {
  if (Platform.OS === "web") return;
  const notifications = await import("expo-notifications");
  await notifications.cancelAllScheduledNotificationsAsync();
}

export async function scheduleAlerts(rows: Occurrence[], days: number) {
  const notifications = await import("expo-notifications");
  if (Platform.OS === "android")
    await notifications.setNotificationChannelAsync("calendar", {
      name:"Calendar", importance:notifications.AndroidImportance.DEFAULT
    });
  if (!(await notifications.requestPermissionsAsync()).granted) return "Notifications permission is off.";
  await clearAlerts();
  const dates = new Set(rows.filter(e=>e.status!=="paid")
    .map(e=>Date.parse(e.date+"T09:00:00+08:00")-days*86400000).filter(time=>time>Date.now()));
  for (const time of dates) {
    await notifications.scheduleNotificationAsync({
      content:{title:"FinPilot PH",body:"Review your calendar."},
      trigger:{type:notifications.SchedulableTriggerInputTypes.DATE,date:new Date(time),channelId:"calendar"}
    });
  }
  return dates.size+" alert days scheduled on this device.";
}
