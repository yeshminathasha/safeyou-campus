import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import SOSDashboardScreen from '../screens/dashboard/SOSDashboardScreen';
import WalkWithMeScreen from '../screens/tracking/WalkWithMeScreen';
import ReportIncidentScreen from '../screens/reporting/ReportIncidentScreen';
import MyReportsScreen from '../screens/reporting/MyReportsScreen';
import CampusHeatmapScreen from '../screens/map/CampusHeatmapScreen';
import MyAccountScreen from '../screens/settings/MyAccountScreen';
import PrivacySecurityScreen from '../screens/settings/PrivacySecurityScreen';
import TrustedContactsScreen from '../screens/settings/TrustedContactsScreen';
import { colors } from '../theme/colors';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const homeStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Dashboard" component={SOSDashboardScreen} />
    <Stack.Screen name="TrustedContacts" component={TrustedContactsScreen} />
  </Stack.Navigator>
);

const reportStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="ReportIncident" component={ReportIncidentScreen} />
    <Stack.Screen name="MyReports" component={MyReportsScreen} />
  </Stack.Navigator>
);

const settingsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="MyAccount" component={MyAccountScreen} />
    <Stack.Screen name="PrivacySecurity" component={PrivacySecurityScreen} />
    <Stack.Screen name="TrustedContacts" component={TrustedContactsScreen} />
  </Stack.Navigator>
);

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.mint,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarLabelStyle: { fontWeight: '600', fontSize: 11 },
      }}
    >
      <Tab.Screen name="Home" children={homeStack}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'grid' : 'grid-outline'} size={size} color={color} />,
        }} />
      <Tab.Screen name="Tracking" component={WalkWithMeScreen}
        options={{ tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'navigate' : 'navigate-outline'} size={size} color={color} /> }} />
      <Tab.Screen name="Report" children={reportStack}
        options={{
          title: 'Report',
          tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'alert-circle' : 'alert-circle-outline'} size={size} color={color} />,
        }} />
      <Tab.Screen name="Map" component={CampusHeatmapScreen}
        options={{ tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'map' : 'map-outline'} size={size} color={color} /> }} />
      <Tab.Screen name="Settings" children={settingsStack}
        options={{
          tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'settings' : 'settings-outline'} size={size} color={color} />,
        }} />
    </Tab.Navigator>
  );
}