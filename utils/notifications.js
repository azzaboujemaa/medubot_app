import * as Notifications from 'expo-notifications';
import { doc, updateDoc } from 'firebase/firestore';
import { firestore, auth } from '../firebaseConfig';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge:  true,
  }),
});

export async function registerForPushNotifications() {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return null;

  const token = (await Notifications.getExpoPushTokenAsync()).data;

  const user = auth.currentUser;
  if (user && token) {
    await updateDoc(doc(firestore, 'users', user.uid), {
      expoPushToken: token,
    });
  }

  return token;
}

export function setupNotificationListeners(navigation) {
  const sub1 = Notifications.addNotificationReceivedListener(n => {
    console.log('Notification reçue:', n);
  });

  const sub2 = Notifications.addNotificationResponseReceivedListener(r => {
    if (r.notification.request.content.data?.screen === 'Chat') {
      navigation?.navigate('Chat');
    }
  });

  return () => { sub1.remove(); sub2.remove(); };
}