import Constants from 'expo-constants';
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

// Placeholder until the navigation shell (task 0.5). Text moves to i18n in task 0.3.
export default function Index() {
  return (
    <View className="flex-1 items-center justify-center gap-gutter-xl bg-background">
      <Text className="font-display text-display-lg-mobile text-on-background">
        {Constants.expoConfig?.name}
      </Text>
      <Link href="/dev/theme" asChild>
        <Pressable className="min-h-[48px] items-center justify-center rounded-full bg-primary px-gutter-xl">
          <Text className="font-label text-label-lg text-on-primary">Theme test screen</Text>
        </Pressable>
      </Link>
    </View>
  );
}
