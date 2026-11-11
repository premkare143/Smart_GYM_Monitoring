import 'package:flutter/material.dart';
import '../screens/login_screen.dart';
import '../screens/dashboard_screen.dart';
import '../screens/member_profile_screen.dart';
import '../screens/health_information_screen.dart';
import '../screens/goals_info_screen.dart';
import '../screens/trainer_selection_screen.dart';
import '../screens/time_slot_screen.dart';
import '../screens/profile_review_screen.dart';
import '../screens/change_request_screen.dart';
import '../screens/recommendation_screen.dart';
import '../screens/change_password_screen.dart';
import 'constants.dart';

Route<dynamic> generateRoute(RouteSettings settings) {
  switch (settings.name) {
    case AppRoutes.login:
      return MaterialPageRoute(
        builder: (_) => const LoginScreen(),
        settings: settings,
      );
    case AppRoutes.dashboard:
      return MaterialPageRoute(
        builder: (_) => const DashboardScreen(),
        settings: settings,
      );
    case AppRoutes.personalInfo:
      return MaterialPageRoute(
        builder: (_) => const MemberProfileScreen(),
        settings: settings,
      );
    case AppRoutes.healthInfo:
      return MaterialPageRoute(
        builder: (_) => const HealthInformationScreen(),
        settings: settings,
      );
    case AppRoutes.goalsInfo:
      return MaterialPageRoute(
        builder: (_) => const GoalsInfoScreen(),
        settings: settings,
      );
    case AppRoutes.trainerSelection:
      return MaterialPageRoute(
        builder: (_) => const TrainerSelectionScreen(),
        settings: settings,
      );
    case AppRoutes.timeSlot:
      String tId = '';
      if (settings.arguments is String) {
        tId = settings.arguments as String;
      } else if (settings.arguments is Map) {
        final m = settings.arguments as Map<String, dynamic>;
        tId = m['_selectedTrainerId'] as String? ?? '';
      }
      return MaterialPageRoute(
        builder: (_) => TimeSlotScreen(trainerId: tId),
        settings: settings,
      );
    case AppRoutes.profileReview:
      return MaterialPageRoute(
        builder: (_) => const ProfileReviewScreen(),
        settings: settings,
      );
    case AppRoutes.changeRequest:
      return MaterialPageRoute(
        builder: (_) => const ChangeRequestScreen(),
        settings: settings,
      );
    case AppRoutes.recommendations:
      return MaterialPageRoute(
        builder: (_) => const RecommendationScreen(),
        settings: settings,
      );
    case AppRoutes.changePassword:
      return MaterialPageRoute(
        builder: (_) => const ChangePasswordScreen(),
        settings: settings,
      );
    default:
      return MaterialPageRoute(
        builder: (_) => Scaffold(
          body: Center(child: Text('Unknown route: ${settings.name}')),
        ),
        settings: settings,
      );
  }
}
