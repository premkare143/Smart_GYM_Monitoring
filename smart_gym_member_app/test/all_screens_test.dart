import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:smart_gym_member_app/providers/auth_provider.dart';
import 'package:smart_gym_member_app/providers/member_provider.dart';
import 'package:smart_gym_member_app/screens/login_screen.dart';
import 'package:smart_gym_member_app/screens/dashboard_screen.dart';
import 'package:smart_gym_member_app/screens/member_profile_screen.dart';
import 'package:smart_gym_member_app/screens/health_information_screen.dart';
import 'package:smart_gym_member_app/screens/goals_info_screen.dart';
import 'package:smart_gym_member_app/screens/trainer_selection_screen.dart';
import 'package:smart_gym_member_app/screens/time_slot_screen.dart';
import 'package:smart_gym_member_app/screens/profile_review_screen.dart';
import 'package:smart_gym_member_app/screens/recommendation_screen.dart';
import 'package:smart_gym_member_app/screens/workout_plan_screen.dart';
import 'package:smart_gym_member_app/screens/diet_plan_screen.dart';
import 'package:smart_gym_member_app/screens/change_request_screen.dart';
import 'package:smart_gym_member_app/screens/change_password_screen.dart';

Widget wrapWithProviders(Widget child, {AuthProvider? auth, MemberProvider? mp}) {
  return MultiProvider(
    providers: [
      ChangeNotifierProvider<AuthProvider>.value(value: auth ?? AuthProvider()),
      ChangeNotifierProvider<MemberProvider>.value(value: mp ?? MemberProvider()),
    ],
    child: MaterialApp(home: child),
  );
}

void main() {
  testWidgets('Test LoginScreen', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const LoginScreen()));
    await tester.pump();
    expect(find.byType(LoginScreen), findsOneWidget);
  });

  testWidgets('Test ChangePasswordScreen', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const ChangePasswordScreen()));
    await tester.pump();
    expect(find.byType(ChangePasswordScreen), findsOneWidget);
  });

  testWidgets('Test ChangeRequestScreen', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const ChangeRequestScreen()));
    await tester.pump();
    expect(find.byType(ChangeRequestScreen), findsOneWidget);
  });

  testWidgets('Test MemberProfileScreen empty', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const MemberProfileScreen()));
    await tester.pump();
    expect(find.byType(MemberProfileScreen), findsOneWidget);
  });

  testWidgets('Test HealthInformationScreen empty', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const HealthInformationScreen()));
    await tester.pump();
    expect(find.byType(HealthInformationScreen), findsOneWidget);
  });

  testWidgets('Test GoalsInfoScreen empty', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const GoalsInfoScreen()));
    await tester.pump();
    expect(find.byType(GoalsInfoScreen), findsOneWidget);
  });

  testWidgets('Test TrainerSelectionScreen empty', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const TrainerSelectionScreen()));
    await tester.pump();
    expect(find.byType(TrainerSelectionScreen), findsOneWidget);
  });

  testWidgets('Test TimeSlotScreen empty', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const TimeSlotScreen(trainerId: '123')));
    await tester.pump();
    expect(find.byType(TimeSlotScreen), findsOneWidget);
  });

  testWidgets('Test ProfileReviewScreen empty', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const ProfileReviewScreen()));
    await tester.pump();
    expect(find.byType(ProfileReviewScreen), findsOneWidget);
  });

  testWidgets('Test RecommendationScreen empty', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const RecommendationScreen()));
    await tester.pump();
    expect(find.byType(RecommendationScreen), findsOneWidget);
  });

  testWidgets('Test WorkoutPlanScreen empty', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const WorkoutPlanScreen()));
    await tester.pump();
    expect(find.byType(WorkoutPlanScreen), findsOneWidget);
  });

  testWidgets('Test DietPlanScreen empty', (tester) async {
    await tester.pumpWidget(wrapWithProviders(const DietPlanScreen()));
    await tester.pump();
    expect(find.byType(DietPlanScreen), findsOneWidget);
  });
}

