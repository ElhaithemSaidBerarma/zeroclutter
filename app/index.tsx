import Constants from 'expo-constants';
import { Text, View } from 'react-native';

// Placeholder until the navigation shell (task 0.5). Text moves to i18n in task 0.3.
export default function Index() {
  return (
    <View className="flex-1 items-center justify-center">
      <Text className="text-2xl">{Constants.expoConfig?.name}</Text>
    </View>
  );
}
