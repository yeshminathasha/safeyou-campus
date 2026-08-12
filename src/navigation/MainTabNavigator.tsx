import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import SOSDashboardScreen from '../screens/dashboard/SOSDashboardScreen';
import WalkWithMeScreen from '../screens/tracking/WalkWithMeScreen';
import ReportIncidentScreen from '../screens/reporting/ReportIncidentScreen';
import CampusHeatmapScreen from '../screens/map/CampusHeatmapScreen';

const Tab = createBottomTabNavigator();

export default function MainTabNavigator() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Dashboard" component={SOSDashboardScreen}
        options={{ tabBarIcon: ({ color, size }) => <Ionicons name="grid" size={size} color={color} /> }} />
      <Tab.Screen name="Tracking" component={WalkWithMeScreen}
        options={{ tabBarIcon: ({ color, size }) => <Ionicons name="navigate" size={size} color={color} /> }} />
      <Tab.Screen name="Reporting" component={ReportIncidentScreen}
        options={{ tabBarIcon: ({ color, size }) => <Ionicons name="alert-circle" size={size} color={color} /> }} />
      <Tab.Screen name="Map" component={CampusHeatmapScreen}
        options={{ tabBarIcon: ({ color, size }) => <Ionicons name="map" size={size} color={color} /> }} />
    </Tab.Navigator>
  );
}